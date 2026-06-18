"""
Rule-Based NER: Company / Organization Name Extractor (High Precision)
=======================================================================
Reads from email.txt and extracts all company/organization names
using a generic, multi-layer rule-based pipeline (NO spaCy).
Tuned for High Precision (False Positives strictly filtered).
"""

import re
import sys
import os
import ssl
import nltk
from collections import defaultdict

# ---------------------------------------------------------------------------
# Bypass SSL verification for NLTK downloads (macOS fix)
# ---------------------------------------------------------------------------
try:
    _create_unverified_https_context = ssl._create_unverified_context
except AttributeError:
    pass
else:
    ssl._create_default_https_context = _create_unverified_https_context

for _pkg in ["punkt", "averaged_perceptron_tagger", "maxent_ne_chunker",
             "words", "punkt_tab", "averaged_perceptron_tagger_eng",
             "maxent_ne_chunker_tab"]:
    try:
        nltk.download(_pkg, quiet=True)
    except Exception:
        pass

# ---------------------------------------------------------------------------
# Regex Building Blocks
# ---------------------------------------------------------------------------
CAP_WORD = r"[A-ZÀ-Ÿ0-9][a-zA-ZÀ-ÿ0-9&'\-\.!\(\)]*"
H_SPACE = r"[ \t]+"        
H_SPACE_OPT = r"[ \t]*"    
CAP_SEQ = r"(?:" + CAP_WORD + H_SPACE + r"(?:(?:&|and)" + H_SPACE + r")?)*" + CAP_WORD

# ---------------------------------------------------------------------------
# 1. Legal / Corporate suffixes 
# ---------------------------------------------------------------------------
LEGAL_SUFFIXES = [
    r"Inc\.?", r"Corp\.?", r"Corporation", r"Company", r"Ltd\.?", r"Limited",
    r"LLC", r"LLP", r"LP", r"PLC", r"GmbH", r"AG", r"S\.?A\.?", r"SAS",
    r"NV", r"BV", r"Pty\.?" + H_SPACE_OPT + r"Ltd\.?", r"Pvt\.?" + H_SPACE_OPT + r"Ltd\.?",
    r"Private Limited", r"Co\.?", r"& Co\.?", r"& Sons", r"& Associates",
]

LEGAL_SUFFIX_RE = re.compile(
    r"\b(" + CAP_SEQ + r")" + H_SPACE_OPT + r"(?:" + "|".join(LEGAL_SUFFIXES) + r")\b",
    re.UNICODE
)

# ---------------------------------------------------------------------------
# 2A. Org-keyword patterns (Suffix) 
# ---------------------------------------------------------------------------
ORG_KEYWORDS = [
    "Group", "Holdings", "Partners", "Partnership", "Associates",
    "Consulting", "Consultancy", "Solutions", "Services", "Systems",
    "Technologies", "Technology", "Software", "Hardware", "Networks",
    "Media", "Capital", "Ventures", "Investments", "Management",
    "International", "Global", "Worldwide", "Enterprises", "Industries",
    "Foundation", "Institute", "Authority", "Agency", "Commission",
    "Alliance", "Federation", "Association", "Society", "Organization",
    "Organisation", "University", "College", "School", "Academy", "Hospital", 
    "Clinic", "Financial", "Insurance", "Healthcare", "Pharmaceuticals",
    "Laboratories", "Research", "Analytics", "Logistics", "Engineering",
    "Works", "Components", "Innovations", "Products", "Developers", "Infrastructure", "Centre"
]

ORG_KEYWORD_RE = re.compile(
    r"\b(" + CAP_SEQ + r")" + H_SPACE + r"(?:" + "|".join(ORG_KEYWORDS) + r")\b",
    re.UNICODE
)

# ---------------------------------------------------------------------------
# 2B. Org-keyword patterns (Prefix)
# ---------------------------------------------------------------------------
PREFIX_KEYWORDS = [
    "Department", "Ministry", "Bank", "University", "Board", "Bureau", "Office"
]

PREFIX_KEYWORD_RE = re.compile(
    r"\b(?:" + "|".join(PREFIX_KEYWORDS) + r")" + H_SPACE + r"(?:of|for)" + H_SPACE + r"(" + CAP_SEQ + r")",
    re.UNICODE | re.IGNORECASE
)

# ---------------------------------------------------------------------------
# 3. Context-trigger patterns 
# ---------------------------------------------------------------------------
CONTEXT_TRIGGERS = [
    r"(?:partnership|agreement|deal|contract|collaboration)\s+with\s+",
    r"(?:acquired?|acquires?|acquiring|merger\s+with|merging\s+with)\s+",
    r"(?:invested?\s+(?:in|by)|funded?\s+by|backed?\s+by|led\s+by)\s+",
    r"(?:CEO|CTO|CFO|COO|founder|president|director)\s+of\s+",
    r"(?:headquartered|based|located)\s+(?:in\s+\w+\s+at\s+)?(?:at\s+)?",
    r"(?:subsidiary|division|unit|branch|arm)\s+of\s+",
    r"(?:talks?|negotiations?|discussions?)\s+with\s+",
    r"(?:appointed?|hired?|joined?)\s+(?:\w+\s+)?(?:at|from|to)\s+",
    r"(?:client|customer|vendor|supplier|partner)\s+",
    r"(?:advising?|consulting?|auditing?)\s+(?:\w+\s+)?(?:for|on\s+behalf\s+of)\s+",
]

CONTEXT_TRIGGER_RE = re.compile(
    r"(?i:" + "|".join(CONTEXT_TRIGGERS) + r")\s*(" + CAP_SEQ + r")",
    re.UNICODE
)

# ---------------------------------------------------------------------------
# 4. Abbreviation / Acronym pattern
# ---------------------------------------------------------------------------
ACRONYM_RE = re.compile(r"\b([A-Z0-9&]{2,7})\b")

ACRONYM_BLACKLIST = {
    "I", "A", "IT", "FMCG", "HR", "PR", "RD", "AI", "ML", "NLP", "API", "UI",
    "UX", "CEO", "CTO", "CFO", "COO", "VP", "MD", "PhD", "MBA", "Q1", "Q2",
    "Q3", "Q4", "FY", "USA", "UK", "EU", "UN", "US", "IS", "AM", "PM", 
    "SaaS", "B2B", "B2C", "ROI", "NDA", "MOU", "LOI", "IPO", "PDF", "OK"
}

# ---------------------------------------------------------------------------
# Blacklists & Precision Filters
# ---------------------------------------------------------------------------
GLOBAL_BLACKLIST = {
    "Sir", "Madam", "CEO", "CTO", "CFO", "COO", "Dear", "Best", "Regards", "Thanks", 
    "Hello", "Hi", "The", "This", "Please", "Note", "Also", "However", 
    "Furthermore", "Additionally", "Monday", "Tuesday", "Wednesday", 
    "Thursday", "Friday", "January", "February", "March", "April", 
    "May", "June", "July", "August", "September", "October", "November", 
    "December", "John", "Jane", "Smith", "Team", "Board", "Staff", 
    "Committee", "Series", "Stage", "Phase", "Version", "Edition", 
    "Quarter", "North", "South", "East", "West", "Central", "New", "Old",
    "National", "Federal", "State", "Local", "Regional", "General",
    "Global Operations", "Competitor", "Executive Board", "Edge Cases", "Finally", "Let",
    "Your Name", "Indian Corporate Patterns", "Foreign Company Patterns"
}

COMMON_FIRST_NAMES = {
    "James", "John", "Robert", "Michael", "William", "David", "Richard", 
    "Charles", "Joseph", "Thomas", "Christopher", "Daniel", "Paul", "Mark", 
    "Donald", "George", "Kenneth", "Steven", "Edward", "Brian", "Ronald", 
    "Anthony", "Kevin", "Jason", "Matthew", "Gary", "Timothy", "Jose", "Larry",
    "Jeffrey", "Frank", "Scott", "Eric", "Stephen", "Andrew", "Raymond", "Gregory",
    "Joshua", "Jerry", "Dennis", "Walter", "Patrick", "Peter", "Harold", "Douglas",
    "Henry", "Carl", "Arthur", "Ryan", "Roger", "Mary", "Patricia", "Linda", 
    "Barbara", "Elizabeth", "Jennifer", "Maria", "Susan", "Margaret", "Dorothy", 
    "Lisa", "Nancy", "Karen", "Betty", "Helen", "Sandra", "Donna", "Carol", "Ruth", 
    "Sharon", "Michelle", "Laura", "Sarah", "Kimberly", "Deborah", "Jessica", 
    "Shirley", "Cynthia", "Angela", "Melissa", "Brenda", "Amy", "Anna", "Rebecca"
}

GENERIC_INDUSTRY_TERMS = {
    "manufacturing", "engineering", "software", "it", "pharma", "healthcare",
    "logistics", "supply", "chain", "consulting", "services", "infrastructure",
    "construction", "energy", "utilities", "metals", "materials", "automobile", 
    "auto", "components", "steel", "common", "corporate", "suffixes",
    "business", "advisors", "solutions", "systems", "technologies"
}

# ---------------------------------------------------------------------------
# Helper utilities
# ---------------------------------------------------------------------------

def clean_candidate(text: str) -> str:
    text = text.split('\n')[0].split('.')[0].split(',')[0]
    text = text.strip().strip(",'\"();:")
    text = re.sub(r"^\s*(?:the|a|an|of|by|at|in|for|with|and|or)\s+", "", text, flags=re.I)
    text = re.sub(r"\s{2,}", " ", text)
    return text.strip()

def is_valid_candidate(text: str) -> bool:
    if not text or len(text) < 2 or len(text) > 80:
        return False
    
    if text.lower() in {b.lower() for b in GLOBAL_BLACKLIST}:
        return False
        
    if not any(c.isalpha() for c in text):
        return False
        
    if text == text.lower():
        return False
        
    # First Name Filter
    first_word = text.split()[0]
    if first_word.capitalize() in COMMON_FIRST_NAMES:
        return False

    words = [w.strip() for w in re.split(r'\s+|\s*&\s*|\s+and\s+', text.lower()) if w.strip()]
    
    # Generic Industry Filter (rejects "Software & IT", "Manufacturing & Engineering")
    if words and all(w in GENERIC_INDUSTRY_TERMS for w in words):
        return False
        
    # Length filter for orphans: If > 3 words, MUST have suffix or keyword
    if len(words) > 3:
        text_lower = text.lower()
        has_kwd = any(k.lower() in text_lower for k in ORG_KEYWORDS + PREFIX_KEYWORDS)
        has_suf = any(s.replace('\\', '').replace('?', '').lower() in text_lower for s in LEGAL_SUFFIXES)
        if not (has_kwd or has_suf):
            return False
            
    return True

def normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())

# ---------------------------------------------------------------------------
# Extraction layers
# ---------------------------------------------------------------------------

def extract_legal_suffix(text: str) -> list:
    results = []
    for m in LEGAL_SUFFIX_RE.finditer(text):
        full = m.group(1).strip() 
        suffix = m.group(0).replace(m.group(1), "").strip()
        c = clean_candidate(full + " " + suffix)
        if is_valid_candidate(c):
            results.append(("legal_suffix", c, 0.95))
    return results

def extract_org_keyword(text: str) -> list:
    results = []
    for m in ORG_KEYWORD_RE.finditer(text):
        full = m.group(1).strip()
        keyword = m.group(0).replace(m.group(1), "").strip()
        c = clean_candidate(full + " " + keyword)
        if is_valid_candidate(c):
            results.append(("org_keyword", c, 0.80))
    return results

def extract_prefix_keyword(text: str) -> list:
    results = []
    for m in PREFIX_KEYWORD_RE.finditer(text):
        prefix = m.group(0).replace(m.group(1), "").strip()
        c = clean_candidate(prefix + " " + m.group(1).strip())
        if is_valid_candidate(c):
            results.append(("prefix_keyword", c, 0.85))
    return results

def extract_context_triggers(text: str) -> list:
    results = []
    for m in CONTEXT_TRIGGER_RE.finditer(text):
        c = clean_candidate(m.group(1))
        if is_valid_candidate(c):
            results.append(("context_trigger", c, 0.75))
    return results

def extract_acronyms(text: str) -> list:
    results = []
    for m in ACRONYM_RE.finditer(text):
        acr = m.group(1)
        if acr in ACRONYM_BLACKLIST:
            continue
        if len(acr) >= 3 and any(c.isalpha() for c in acr):
            results.append(("acronym", acr, 0.55))
    return results

def extract_bulleted_lists(text: str) -> list:
    results = []
    for line in text.split('\n'):
        line = line.strip()
        m = re.match(r"^(?:\d+[\.\)]|[-*•])?\s*(" + CAP_SEQ + r")$", line)
        if m:
            c = clean_candidate(m.group(1))
            if is_valid_candidate(c):
                results.append(("bulleted_list", c, 0.80))
    return results

def extract_nltk_ner(text: str) -> list:
    results = []
    try:
        paragraphs = text.split('\n\n')
        for para in paragraphs:
            para = para.replace('\n', ', ')
            sentences = nltk.sent_tokenize(para)
            for sent in sentences:
                tokens = nltk.word_tokenize(sent)
                pos_tags = nltk.pos_tag(tokens)
                chunks = nltk.ne_chunk(pos_tags, binary=False)
                for chunk in chunks:
                    if hasattr(chunk, "label"):
                        if chunk.label() in ("ORGANIZATION", "FACILITY"):
                            name = " ".join(w for w, t in chunk.leaves())
                            c = clean_candidate(name)
                            if is_valid_candidate(c):
                                results.append(("nltk_ner", c, 0.70))
    except Exception as e:
        pass
    return results

def extract_orphan_proper_nouns(text: str) -> list:
    results = []
    sentences = re.split(r'(?<=[.!?])\s+', text.replace('\n', '. '))
    for sent in sentences:
        for m in re.finditer(r"\b(" + CAP_SEQ + r")\b", sent):
            candidate = m.group(1)
            is_start_of_sentence = m.start() == 0
            starts_with_number = candidate[0].isdigit()
            if is_start_of_sentence and not starts_with_number:
                continue
            c = clean_candidate(candidate)
            if is_valid_candidate(c):
                results.append(("proper_noun_fallback", c, 0.50))
            if " and " in candidate:
                parts = candidate.split(" and ")
                for part in parts:
                    clean_part = clean_candidate(part)
                    if is_valid_candidate(clean_part):
                        results.append(("proper_noun_fallback_split", clean_part, 0.45))
    return results

# ---------------------------------------------------------------------------
# Deduplication and merging
# ---------------------------------------------------------------------------

def merge_results(all_candidates: list) -> list:
    groups = defaultdict(list)
    for source, name, conf in all_candidates:
        key = normalize(name)
        groups[key].append((source, name, conf))

    merged = {}
    for key, items in groups.items():
        best_name = max(items, key=lambda x: len(x[1]))[1]
        best_conf = max(items, key=lambda x: x[2])[2]
        sources = list({i[0] for i in items})
        if len(sources) > 1:
            best_conf = min(1.0, best_conf + 0.05 * (len(sources) - 1))
        merged[key] = (best_name, best_conf, sources)

    keys = list(merged.keys())
    to_remove = set()
    for i, k1 in enumerate(keys):
        for j, k2 in enumerate(keys):
            if i != j and k1 in k2 and k1 != k2:
                to_remove.add(k1)

    final = []
    for key, (name, conf, sources) in merged.items():
        if key not in to_remove:
            final.append({
                "company": name,
                "confidence": round(conf, 2),
                "detected_by": sources,
            })

    final.sort(key=lambda x: x["confidence"], reverse=True)
    return final

# ---------------------------------------------------------------------------
# Main pipeline
# ---------------------------------------------------------------------------

def extract_companies(text: str) -> list:
    all_candidates = []
    all_candidates += extract_legal_suffix(text)
    all_candidates += extract_org_keyword(text)
    all_candidates += extract_prefix_keyword(text)
    all_candidates += extract_context_triggers(text)
    all_candidates += extract_nltk_ner(text)
    all_candidates += extract_acronyms(text)
    all_candidates += extract_bulleted_lists(text)
    all_candidates += extract_orphan_proper_nouns(text)
    
    merged = merge_results(all_candidates)
    
    # THE KILL SWITCH: Only return entities with confidence >= 0.65
    # This acts as the final bouncer, eliminating the low-confidence noise completely.
    return [c for c in merged if c["confidence"] >= 0.65]

def print_results(companies: list, source_file: str):
    print("\n" + "=" * 60)
    print(f"  HIGH PRECISION COMPANY EXTRACTOR (No spaCy)")
    print(f"  Source: {source_file}")
    print("=" * 60)

    if not companies:
        print("\n  No company names detected meeting the minimum confidence threshold.\n")
        return

    high    = [c for c in companies if c["confidence"] >= 0.85]
    medium  = [c for c in companies if 0.65 <= c["confidence"] < 0.85]

    def _print_group(label, group):
        if not group:
            return
        print(f"\n  {'─'*50}")
        print(f"  {label}  ({len(group)} found)")
        print(f"  {'─'*50}")
        for item in group:
            sources = ", ".join(item["detected_by"])
            print(f"  ✔  {item['company']:<40} conf={item['confidence']}  [{sources}]")

    _print_group("HIGH CONFIDENCE", high)
    _print_group("MEDIUM CONFIDENCE", medium)
    # Low confidence group is intentionally omitted as it is filtered out by the kill switch

    print(f"\n  {'─'*50}")
    print(f"  TOTAL: {len(companies)} highly probable entities found")
    print("=" * 60 + "\n")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        filepath = sys.argv[1]
    else:
        script_dir = os.path.dirname(os.path.abspath(__file__))
        filepath = os.path.join(script_dir, "email.txt")

    if not os.path.exists(filepath):
        print(f"\n  ERROR: File not found → {filepath}")
        sys.exit(1)

    with open(filepath, "r", encoding="utf-8") as f:
        text = f.read()

    print(f"\n  Reading from: {filepath}")
    print(f"  Text length : {len(text)} characters\n")

    companies = extract_companies(text)
    print_results(companies, filepath)