import os
import glob
import json
import re
import email
from email import policy
from datetime import datetime

try:
    import extract_msg
except ImportError:
    extract_msg = None

import spacy
from spacy.pipeline import EntityRuler

# ==========================================
# 1. HYBRID AI ENGINE SETUP
# ==========================================
print("Loading Hybrid NLP Engine...")
try:
    # Prefer the highly accurate transformer model
    nlp = spacy.load("en_core_web_trf")
    print("[INFO] Loaded Transformer Model (en_core_web_trf)")
except OSError:
    try:
        # Fallback to small model if transformer isn't installed
        nlp = spacy.load("en_core_web_sm")
        print("[INFO] Loaded Small Model (en_core_web_sm) as fallback.")
        print("[HINT] For maximum accuracy, run: python -m spacy download en_core_web_trf")
    except OSError:
        print("[ERROR] No SpaCy models found. Run: python -m spacy download en_core_web_sm")
        exit()

# Add the Deterministic "Ruler" BEFORE the AI makes any guesses
if "entity_ruler" not in nlp.pipe_names:
    ruler = nlp.add_pipe("entity_ruler", before="ner")
    
    # LAYER 1: Master Dictionary (Add your exact clients/vendors here)
# LAYER 1: Master Dictionary
    exact_patterns = [
        # --- KNOWN COMPANIES (Force the AI to INCLUDE these) ---
        {"label": "ORG", "pattern": "Stark Industries"},
        {"label": "ORG", "pattern": "Acme Corp"},
        {"label": "ORG", "pattern": "Google Workspace"},
        {"label": "ORG", "pattern": "Amazon Web Services"},
        {"label": "ORG", "pattern": "HDFC Bank"},
        {"label": "ORG", "pattern": "ICICI Bank"},
        {"label": "ORG", "pattern": "Razorpay"},
        {"label": "ORG", "pattern": "Oracle"},
        {"label": "ORG", "pattern": "Supabase"}, # Added Supabase here!

        # --- EXCLUSION LIST (Force the AI to IGNORE these by labeling them as products) ---
        {"label": "PRODUCT", "pattern": "Moodle"},
        {"label": "PRODUCT", "pattern": "Node.js"},
        {"label": "PRODUCT", "pattern": "React"}
    ]
    ruler.add_patterns(exact_patterns)

# ==========================================
# 2. DIRECTORY ARCHITECTURE
# ==========================================
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(BASE_DIR, "data", "1_raw_inbox")
ARCHIVE_DIR = os.path.join(BASE_DIR, "data", "2_archived")
OUTPUT_DIR = os.path.join(BASE_DIR, "data", "3_outputs")
JSON_DB_PATH = os.path.join(OUTPUT_DIR, "extracted_companies_db.json")

def setup_directories():
    for directory in [RAW_DIR, ARCHIVE_DIR, OUTPUT_DIR]:
        os.makedirs(directory, exist_ok=True)

def load_existing_json():
    if os.path.exists(JSON_DB_PATH):
        with open(JSON_DB_PATH, "r", encoding="utf-8") as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []
    return []

def save_to_json(data):
    with open(JSON_DB_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=4)

# ==========================================
# 3. DUAL-PARSER (Mac & Windows Safe)
# ==========================================
def read_email_content(file_path):
    subject = "No Subject"
    body = ""
    
    # Attempt 1: Read as Windows OLE2 .msg format
    if extract_msg:
        try:
            msg = extract_msg.openMsg(file_path)
            subject = msg.subject if msg.subject else "No Subject"
            body = msg.body if msg.body else ""
            msg.close()
            if body.strip():
                return subject, body
        except Exception:
            pass 

    # Attempt 2: Read as Mac / Standard MIME format (.eml)
    try:
        with open(file_path, 'rb') as f:
            eml_msg = email.message_from_binary_file(f, policy=policy.default)
            subject = eml_msg.get('subject', 'No Subject')
            
            if eml_msg.is_multipart():
                for part in eml_msg.walk():
                    if part.get_content_type() == 'text/plain':
                        body = part.get_content()
                        break
            else:
                body = eml_msg.get_content()
                
            if body.strip():
                return subject, body
    except Exception:
        pass

    # Fallback 3: Pure text reading for simple .txt tests
    if file_path.endswith('.txt'):
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                return "Text File Output", f.read()
        except Exception:
            pass

    return subject, body

# ==========================================
# 4. EXECUTION PIPELINE
# ==========================================
def run_extraction_pipeline():
    setup_directories()
    
    # Accept .msg, .eml, and .txt files seamlessly
    files = (glob.glob(os.path.join(RAW_DIR, "*.msg")) + 
             glob.glob(os.path.join(RAW_DIR, "*.eml")) + 
             glob.glob(os.path.join(RAW_DIR, "*.txt")))
    
    if not files:
        print("[STATUS] Queue empty. No new files in 1_raw_inbox.")
        return

    print(f"\n[START] Processing {len(files)} files with Hybrid Accuracy Engine...\n")
    database = load_existing_json()

    for file_path in files:
        file_name = os.path.basename(file_path)
        email_subject, email_body = read_email_content(file_path)
        
        if email_body:
            # 1. Run text through the AI Engine
            doc = nlp(email_body)
            extracted = set()

            # 2. Extract ORG entities from Model + Dictionary
            for ent in doc.ents:
                if ent.label_ == "ORG":
                    extracted.add(ent.text.strip())

            # 3. Layer 2 Fallback: Highly Precise Suffix Regex
            # Only catches capitalized words explicitly followed by corporate suffixes
            suffix_regex = r"\b([A-Z][\w&\-\. ]{2,60}?\b(?:Inc\.?|LLC|Corp(?:oration)?\.?|Ltd\.?|Company|Industries|Co\.?|Pvt\.?)\b)"
            for m in re.finditer(suffix_regex, email_body):
                extracted.add(m.group(1).strip())

            # 4. Normalize and Deduplicate (Remove stray punctuation)
            found_companies = sorted({s.strip(",. \n\t") for s in extracted if len(s) > 2})

            if found_companies:
                print(f"✅ {file_name} -> Found: {found_companies}")
                record = {
                    "source_file": file_name,
                    "processed_date": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                    "subject": email_subject,
                    "extracted_organizations": found_companies
                }
                database.append(record)
            else:
                print(f"❌ {file_name} -> No companies found.")
        else:
            print(f"⚠️ ERROR: {file_name} was totally empty. Could not read text.")
        
        # Secure Archive Move
        os.rename(file_path, os.path.join(ARCHIVE_DIR, file_name))

    save_to_json(database)
    print(f"\n[COMPLETE] Run finished. Data saved to {JSON_DB_PATH}")

if __name__ == "__main__":
    run_extraction_pipeline()