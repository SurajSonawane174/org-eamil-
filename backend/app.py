from fastapi import FastAPI, File, UploadFile, Form, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import re
import sqlite3
import json
import bcrypt
import spacy
from email import policy
from email.parser import BytesParser
from typing import Optional

try:
    import extract_msg
except ImportError:
    extract_msg = None

app = FastAPI(title="Secure Extraction Backend with Auth & Hybrid AI")

# ==========================================
# 0. CORS Configuration
# ==========================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=False, 
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_FILE = "extraction_history.db"

# ==========================================
# 1. Database Initialization
# ==========================================
def init_db():
    with sqlite3.connect(DB_FILE) as conn:
        cursor = conn.cursor()
        
        # === DATABASE RESET TRIGGERS ===
        # This will wipe the old history table to make room for the new columns (subject, user, source).
        # Note: You can delete this DROP line after you run the server once!
        cursor.execute("DROP TABLE IF EXISTS history")
        
        # Updated History Table (Now with Subject, User Email, and Source)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                subject TEXT,
                user_email TEXT,
                source TEXT,
                sender TEXT,
                receiver TEXT,
                signature TEXT,
                orgs TEXT,
                tickers TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Users Table (Kept safe, your newly created accounts will not be deleted)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                lob TEXT NOT NULL,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()

init_db()

# ==========================================
# 2. Hybrid AI Engine Setup (spaCy + Ruler)
# ==========================================
print("Loading Hybrid NLP Engine...")
try:
    nlp = spacy.load("en_core_web_trf")
    print("[INFO] Loaded Transformer Model (en_core_web_trf)")
except OSError:
    try:
        nlp = spacy.load("en_core_web_sm")
        print("[INFO] Loaded Small Model (en_core_web_sm) as fallback.")
    except OSError:
        print("[ERROR] No spaCy models found. Run: python3 -m spacy download en_core_web_sm")
        nlp = None

if nlp and "entity_ruler" not in nlp.pipe_names:
    ruler = nlp.add_pipe("entity_ruler", before="ner")
    
    exact_patterns = [
        # Included Orgs
        {"label": "ORG", "pattern": "Stark Industries"},
        {"label": "ORG", "pattern": "Acme Corp"},
        {"label": "ORG", "pattern": "Google Workspace"},
        {"label": "ORG", "pattern": "Amazon Web Services"},
        {"label": "ORG", "pattern": "HDFC Bank"},
        {"label": "ORG", "pattern": "ICICI Bank"},
        {"label": "ORG", "pattern": "Razorpay"},
        {"label": "ORG", "pattern": "Oracle"},
        {"label": "ORG", "pattern": "Supabase"},
        {"label": "ORG", "pattern": "Wells Fargo"},
        {"label": "ORG", "pattern": "JPMorgan Chase"},

        # Excluded Tech Stack / Products / Exchanges
        {"label": "PRODUCT", "pattern": "Moodle"},
        {"label": "PRODUCT", "pattern": "Node.js"},
        {"label": "PRODUCT", "pattern": "React"},
        {"label": "PRODUCT", "pattern": "NASDAQ"},
        {"label": "PRODUCT", "pattern": "NYSE"}
    ]
    ruler.add_patterns(exact_patterns)

KNOWN_TICKERS = {"WFC", "JPM", "GS", "MS", "C", "BAC", "MSFT", "AAPL", "GOOGL", "AMZN"}

# ==========================================
# 3. Authentication Logic
# ==========================================
class UserRegister(BaseModel):
    name: str = Field(..., min_length=2)
    role: str
    lob: str
    username: str 
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    username: str
    password: str

def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

@app.post("/register")
async def register_user(credentials: UserRegister):
    try:
        with sqlite3.connect(DB_FILE) as conn:
            conn.cursor().execute(
                "INSERT INTO users (name, role, lob, username, password_hash) VALUES (?, ?, ?, ?, ?)", 
                (credentials.name, credentials.role, credentials.lob, credentials.username.lower(), get_password_hash(credentials.password))
            )
            conn.commit()
        return {"message": "User registered successfully"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Email already exists.")

@app.post("/login")
async def login_user(credentials: UserLogin):
    with sqlite3.connect(DB_FILE) as conn:
        conn.row_factory = sqlite3.Row
        user = conn.cursor().execute("SELECT * FROM users WHERE username = ?", (credentials.username.lower(),)).fetchone()

    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
        
    return {
        "message": "Login successful", 
        "user": {
            "name": user["name"], 
            "username": user["username"], 
            "role": user["role"], 
            "lob": user["lob"]
        }
    }

# ==========================================
# 4. Core Extraction Logic
# ==========================================
def extract_metadata_and_signature(email_text: str):
    sender, receiver, signature = "Unknown", "Unknown", "Not Found"
    
    from_match = re.search(r'(?:From|Sender)\s*:\s*(.+)', email_text, re.IGNORECASE)
    if from_match: sender = from_match.group(1).strip()
    else:
        emails = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', email_text)
        if emails: sender = emails[0]
        
    to_match = re.search(r'To\s*:\s*(.+)', email_text, re.IGNORECASE)
    if to_match: receiver = to_match.group(1).strip()
    
    sig_match = re.search(r'(?:Regards|Sincerely|Thanks|Best),?\s*\n(.*)', email_text, re.IGNORECASE | re.DOTALL)
    if sig_match: signature = sig_match.group(1).strip()
    
    return sender, receiver, signature

def extract_entities(email_text: str):

    print("\n========== EXTRACTION STARTED ==========")

    extracted_orgs = set()
    extracted_tickers = set()
    extraction_log = []

    clean_text = email_text.replace('\n', ' ')

    # ==========================================
    # 1. spaCy NLP Pipeline
    # ==========================================
    print("\n[spaCy NLP Pipeline Running]")

    if nlp:
        doc = nlp(clean_text)

        for ent in doc.ents:

            if ent.label_ == "ORG":

                org_name = ent.text.strip()

                print(f"[spaCy] ORG Extracted -> {org_name}")

                extracted_orgs.add(org_name)

                extraction_log.append({
                    "pillar": "spaCy NER",
                    "type": "ORG",
                    "value": org_name
                })

    # ==========================================
    # 2. Regex Corporate Extraction
    # ==========================================
    print("\n[Regex Corporate Extraction Running]")

    suffix_regex = r"\b([A-Z][\w&\-\. ]{2,60}?\b(?:Inc\.?|LLC|Corp(?:oration)?\.?|Ltd\.?|Company|Industries|Co\.?|Pvt\.?)\b)"

    for m in re.finditer(suffix_regex, clean_text):

        org = m.group(1).strip()

        print(f"[Regex] ORG Extracted -> {org}")

        extracted_orgs.add(org)

        extraction_log.append({
            "pillar": "Regex Engine",
            "type": "ORG",
            "value": org
        })

    # ==========================================
    # 3. Known Ticker Dictionary
    # ==========================================
    print("\n[Ticker Dictionary Running]")

    uppercase_text = clean_text.upper()

    for word in clean_text.split():

        cw = re.sub(r'[^A-Z]', '', word.upper())

        if cw in KNOWN_TICKERS:

            print(f"[Dictionary] Ticker Found -> {cw}")

            extracted_tickers.add(cw)

            extraction_log.append({
                "pillar": "Ticker Dictionary",
                "type": "TICKER",
                "value": cw
            })

    # ==========================================
    # 4. Exchange Regex
    # ==========================================
    print("\n[Exchange Regex Running]")

    ticker_pattern = r'(?:NYSE|NASDAQ|BSE|NSE)\s*:\s*([A-Z]{1,5})\b|\$([A-Z]{1,5})\b'

    for m in re.findall(ticker_pattern, uppercase_text):

        ticker = m[0] if m[0] else m[1]

        if ticker:

            print(f"[Exchange Regex] Ticker Extracted -> {ticker}")

            extracted_tickers.add(ticker)

            extraction_log.append({
                "pillar": "Exchange Regex",
                "type": "TICKER",
                "value": ticker
            })

    # ==========================================
    # Final Cleanup
    # ==========================================
    raw_orgs = {
        s.strip(",. \n\t").upper()
        for s in extracted_orgs
        if len(s) > 2
    }

    final_orgs = sorted(list(raw_orgs))
    final_tickers = sorted(list(extracted_tickers))

    print("\n========== FINAL RESULTS ==========")
    print(f"Organizations -> {final_orgs}")
    print(f"Tickers -> {final_tickers}")

    s, r, sig = extract_metadata_and_signature(email_text)

    print("========== EXTRACTION COMPLETED ==========\n")

    return {
        "sender": s,
        "receiver": r,
        "signature": sig,
        "orgs": final_orgs,
        "tickers": final_tickers,
        "extraction_log": extraction_log
    }
# ==========================================
# 5. API Endpoints
# ==========================================
@app.post("/extract")
async def process_email(
    file: Optional[UploadFile] = File(None), 
    text: Optional[str] = Form(None),
    user_email: Optional[str] = Form("Unknown User") 
):
    text_content = ""
    subject = "No Subject"
    source = "Manual Text Entry"
    
    if file:
        source = file.filename
        filename = file.filename.lower()
        file_bytes = await file.read() 
        
        if filename.endswith('.msg') and extract_msg:
            msg_data = extract_msg.Message(file_bytes)
            text_content = msg_data.body
            subject = msg_data.subject if msg_data.subject else "No Subject"
        elif filename.endswith('.eml'):
            msg_data = BytesParser(policy=policy.default).parsebytes(file_bytes)
            text_content = msg_data.get_body(preferencelist=('plain')).get_content()
            subject = msg_data.get('subject', 'No Subject')
        elif filename.endswith('.txt'):
            text_content = file_bytes.decode('utf-8', errors='ignore')
            
    elif text: 
        text_content = text
        
    if not text_content or not text_content.strip(): 
        raise HTTPException(status_code=400, detail="No readable text found in input.")

    results = extract_entities(text_content)
    
    with sqlite3.connect(DB_FILE) as conn:
        conn.cursor().execute(
            """INSERT INTO history 
            (subject, user_email, source, sender, receiver, signature, orgs, tickers) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)""", 
            (subject, user_email, source, results["sender"], results["receiver"], results["signature"], json.dumps(results["orgs"]), json.dumps(results["tickers"]))
        )
        conn.commit()
        
    results["subject"] = subject
    results["email"] = user_email
    results["source"] = source
    return results

@app.get("/history")
async def get_history():
    with sqlite3.connect(DB_FILE) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.cursor().execute("SELECT * FROM history ORDER BY timestamp DESC").fetchall()
        return [{
            "id": r["id"], 
            "subject": r["subject"],
            "email": r["user_email"],
            "source": r["source"],
            "sender": r["sender"], 
            "receiver": r["receiver"], 
            "signature": r["signature"],
            "orgs": json.loads(r["orgs"]), 
            "tickers": json.loads(r["tickers"]), 
            "timestamp": r["timestamp"]
        } for r in rows]

if __name__ == '__main__':
    import uvicorn
    print("🚀 API starting up...")
    uvicorn.run("app:app", host="127.0.0.1", port=5000, reload=True)