"""
NyayaMitra — SQLite Database Layer & Seed Data
Manages users (Advocate, Client, Police), sessions, cases, consultation requests,
encrypted vault documents, contracts, FIRs, BNSS notices, notifications, and audit logs.
"""
import hashlib
import json
import os
import secrets
import sqlite3
from datetime import datetime, timedelta

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nyayamitra.db")
CASE_STAGES = ["Consultation", "Drafting", "Filing", "Hearing", "Closed"]


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str, salt: str = None) -> str:
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, hex_hash = stored.split("$", 1)
        return hash_password(password, salt) == f"{salt}${hex_hash}"
    except ValueError:
        return False


def now_label() -> str:
    return datetime.now().strftime("Today, %I:%M %p")


def init_db():
    conn = get_conn()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            role TEXT NOT NULL CHECK(role IN ('lawyer', 'client', 'police')),
            name TEXT NOT NULL,
            identifier TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            bar_id TEXT DEFAULT '',
            station_code TEXT DEFAULT '',
            location TEXT DEFAULT '',
            badge TEXT NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE(role, identifier)
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            role TEXT NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS cases (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            station TEXT NOT NULL,
            court TEXT NOT NULL,
            section TEXT NOT NULL,
            fir_number TEXT NOT NULL,
            assigned_lawyer TEXT NOT NULL,
            next_hearing TEXT NOT NULL,
            current_step INTEGER NOT NULL DEFAULT 1,
            steps_json TEXT NOT NULL,
            notes TEXT NOT NULL,
            billing_type TEXT NOT NULL,
            total_fee INTEGER NOT NULL,
            milestones_json TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS consultation_requests (
            id TEXT PRIMARY KEY,
            client_name TEXT NOT NULL,
            city TEXT NOT NULL,
            language TEXT NOT NULL,
            category TEXT NOT NULL,
            call_type TEXT NOT NULL,
            slot TEXT NOT NULL,
            brief TEXT NOT NULL,
            submitted_at TEXT NOT NULL,
            status TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS documents (
            id TEXT PRIMARY KEY,
            case_id TEXT NOT NULL,
            name TEXT NOT NULL,
            tag TEXT NOT NULL,
            status TEXT NOT NULL,
            access TEXT NOT NULL DEFAULT 'Shared',
            uploaded_by TEXT NOT NULL,
            uploaded_at TEXT NOT NULL,
            size TEXT NOT NULL,
            legal_text TEXT NOT NULL,
            summary_json TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS contracts (
            id TEXT PRIMARY KEY,
            type TEXT NOT NULL,
            party_a TEXT NOT NULL,
            party_b TEXT NOT NULL,
            effective_date TEXT NOT NULL,
            term TEXT NOT NULL,
            jurisdiction TEXT NOT NULL,
            status TEXT NOT NULL,
            assigned_lawyer TEXT NOT NULL,
            content TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS police_firs (
            fir_no TEXT PRIMARY KEY,
            station TEXT NOT NULL,
            complainant TEXT NOT NULL,
            offense TEXT NOT NULL,
            io TEXT NOT NULL,
            advocate_linked TEXT NOT NULL,
            status TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notice_log (
            id TEXT PRIMARY KEY,
            recipient TEXT NOT NULL,
            fir_no TEXT NOT NULL,
            section TEXT NOT NULL,
            advocate TEXT NOT NULL,
            date_issued TEXT NOT NULL,
            status TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            desc TEXT NOT NULL,
            time TEXT NOT NULL,
            unread INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS audit_logs (
            id TEXT PRIMARY KEY,
            actor TEXT NOT NULL,
            action TEXT NOT NULL,
            time TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS noc_records (
            id TEXT PRIMARY KEY,
            owner_role TEXT NOT NULL CHECK(owner_role IN ('lawyer', 'client', 'police')),
            issuer_name TEXT NOT NULL,
            case_ref TEXT NOT NULL,
            noc_type TEXT NOT NULL,
            recipient_role TEXT NOT NULL,
            masked_id TEXT NOT NULL,
            zero_leak_pledge INTEGER NOT NULL DEFAULT 1,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS password_resets (
            id TEXT PRIMARY KEY,
            role TEXT NOT NULL,
            identifier TEXT NOT NULL,
            code TEXT NOT NULL,
            expires_at TEXT NOT NULL
        );
        """
    )

    # Seed only when users table is empty
    if cur.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
        _seed_data(cur)
    elif cur.execute("SELECT COUNT(*) FROM noc_records").fetchone()[0] == 0:
        seed_nocs = [
            ("NOC-101", "client", "Arjun Hegde", "NM-2026-409", "Zero-Leakage Data Consent NOC", "Advocate Only", "XXXX-XXXX-1223", 1, "Active • Zero-Leakage", "Today, 10:30 AM"),
            ("NOC-201", "lawyer", "Adv. Kavya Deshmukh", "NM-2026-409", "Client Confidentiality & Non-Disclosure NOC", "Client Only", "XXXX-XXXX-1234", 1, "Active • Zero-Leakage", "Today, 11:00 AM"),
            ("NOC-301", "police", "Inspector Rajeshwari K.", "KA-IND-0184/2026", "Case Transfer & Custody Non-Leakage NOC", "Court / Duty Counsel", "XXXX-XXXX-IND4", 1, "Active • Zero-Leakage", "Today, 11:20 AM"),
        ]
        cur.executemany("INSERT INTO noc_records VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", seed_nocs)

    conn.commit()
    conn.close()


def _seed_data(cur):
    created = datetime.now().isoformat(timespec="seconds")

    seed_users = [
        (
            "usr-lawyer-1",
            "lawyer",
            "Adv. Kavya Deshmukh",
            "kavya.deshmukh@barcouncil.in",
            hash_password("Advocate@123"),
            "KAR/1234/2022",
            "",
            "High Court of Karnataka",
            "Bar Council Verified",
            created,
        ),
        (
            "usr-client-1",
            "client",
            "Arjun Hegde",
            "+91 98450 11223",
            hash_password("Citizen@123"),
            "",
            "",
            "Bengaluru, Karnataka",
            "Verified Citizen",
            created,
        ),
        (
            "usr-police-1",
            "police",
            "Inspector Rajeshwari K.",
            "sho.indiranagar@ksp.gov.in",
            hash_password("Police@123"),
            "",
            "KA-BLR-IND-04",
            "Indiranagar PS, Bengaluru",
            "Station House Officer",
            created,
        ),
    ]
    cur.executemany(
        """INSERT INTO users
        (id, role, name, identifier, password_hash, bar_id, station_code, location, badge, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        seed_users,
    )

    seed_cases = [
        (
            "NM-2026-409",
            "Arjun Hegde — UPI Phishing & Debit Recovery",
            "Cybercrime",
            "CEN Crime Police Station, Indiranagar (Bengaluru)",
            "ACMM Court, Bengaluru",
            "BNS Sec. 318(4) / IT Act 66D",
            "FIR #0184/2026",
            "Adv. Venkatesh Reddy",
            "18 Dec 2026",
            3,
            json.dumps(CASE_STAGES),
            "Bank lien marked on ₹64,500. BSA Sec. 63 certificate filed before Magistrate.",
            "Fixed Fee",
            15000,
            json.dumps([
                {"id": "m1", "title": "Consultation & Triage", "amount": 1500, "status": "Paid"},
                {"id": "m2", "title": "Drafting Complaint & BSA Sec. 63", "amount": 4500, "status": "Paid"},
                {"id": "m3", "title": "Magistrate Filing & Bank Lien", "amount": 5000, "status": "Unlocked"},
                {"id": "m4", "title": "Final Hearing & Recovery", "amount": 4000, "status": "Locked"},
            ]),
        ),
        (
            "NM-2026-518",
            "SaaS Co-Founder IP Assignment & Seed NDA",
            "Startup Law",
            "NCLT / Commercial Bench, Bengaluru",
            "NCLT / Commercial Bench, Bengaluru",
            "Indian Contract Act Sec. 27",
            "MATTER #518/2026",
            "Adv. Meenakshi Iyer",
            "22 Dec 2026",
            2,
            json.dumps(CASE_STAGES),
            "Mutual NDA drafted; awaiting founder review on 1-year cliff vesting schedule.",
            "Fixed + Hourly",
            18000,
            json.dumps([
                {"id": "m1", "title": "15-Min Discovery + Strategy Call", "amount": 2500, "status": "Paid"},
                {"id": "m2", "title": "NDA & IP Assignment Drafting", "amount": 7500, "status": "Unlocked"},
                {"id": "m3", "title": "ROC / Stamp Duty Filing", "amount": 5000, "status": "Locked"},
                {"id": "m4", "title": "Closing & Sign-off", "amount": 3000, "status": "Locked"},
            ]),
        ),
        (
            "LC-403",
            "Rohan Mehta vs. Nidhi Mehta",
            "Family",
            "Family Court, Saket, New Delhi",
            "Family Court, Saket, New Delhi",
            "BNSS Sec. 144",
            "MATTER #403/2026",
            "Adv. Kavya Deshmukh",
            "24 Dec 2026",
            4,
            json.dumps(CASE_STAGES),
            "Draft joint consent terms for mediation session.",
            "Fixed Fee",
            12000,
            json.dumps([
                {"id": "m1", "title": "Mediation Intake", "amount": 2000, "status": "Paid"},
                {"id": "m2", "title": "Consent Terms Drafting", "amount": 5000, "status": "Paid"},
                {"id": "m3", "title": "Final Decree", "amount": 5000, "status": "Unlocked"},
            ]),
        ),
    ]
    cur.executemany(
        """INSERT INTO cases
        (id, title, category, station, court, section, fir_number, assigned_lawyer, next_hearing, current_step, steps_json, notes, billing_type, total_fee, milestones_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        seed_cases,
    )

    seed_requests = [
        ("req-101", "Suresh Kulkarni", "Bengaluru", "Kannada", "Property", "Full Consultation (45 min)", "12 Dec 2026 • 11:30 AM", "Neighbor encroached 4 feet of residential site boundary in JP Nagar; need urgent injunction notice.", "2 hours ago", "Pending"),
        ("req-102", "Lakshmi Narayana", "Hyderabad", "Telugu", "Criminal", "15-Min Discovery Call", "12 Dec 2026 • 03:00 PM", "Received BNSS Sec. 35(3) notice in a commercial dispute; seeking representation at Banjara Hills PS.", "5 hours ago", "Pending"),
        ("req-103", "Priya Verma", "Bengaluru", "English", "Startup Law", "Full Consultation (45 min)", "11 Dec 2026 • 04:00 PM", "Need review of Co-Founder Mutual NDA and IP Assignment before seed round.", "Yesterday", "Accepted"),
    ]
    cur.executemany(
        "INSERT INTO consultation_requests VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        seed_requests,
    )

    seed_docs = [
        (
            "doc-1", "NM-2026-409", "FIR_Copy_0184_2026.pdf", "Court Notice", "Verified", "Shared", "Advocate", "04 Dec 2026", "1.2 MB",
            "Whereas information has been laid before the Officer-in-Charge under Sec. 173 BNSS alleging commission of cognizable offence u/s 318(4) BNS r/w Sec. 66D IT Act against unknown accused persons...",
            json.dumps({
                "keyDates": ["04 Dec 2026 — FIR #0184/2026 officially registered at Indiranagar CEN PS.", "18 Dec 2026 — Next Magistrate review for bank account defreeze."],
                "obligations": ["Submit certified bank statement & UTR numbers to the IO within 7 days.", "Sign BSA Sec. 63 electronic evidence certificate."],
                "redFlags": ["Do NOT delete original SMS/WhatsApp phishing logs; tampering invalidates electronic evidence."],
            }),
        ),
        (
            "doc-2", "NM-2026-518", "Vendor_SaaS_Service_Agreement_v2.pdf", "Agreement", "Pending Review", "Shared", "Client", "08 Dec 2026", "890 KB",
            "Notwithstanding anything contained in Clause 9.2, the Receiving Party shall indemnify and hold harmless the Disclosing Party in perpetuity without cap...",
            json.dumps({
                "keyDates": ["15 Dec 2026 — Target execution date before investor due diligence.", "30-day notice period required for termination."],
                "obligations": ["Maintain strict confidentiality of source code and customer lists for 3 years.", "Deliver milestone source code within 10 business days."],
                "redFlags": ["Uncapped perpetual indemnity in Clause 9.2 exposes founders to unlimited personal liability.", "Foreign arbitration seat (Singapore) will make small disputes prohibitively expensive."],
            }),
        ),
        (
            "doc-3", "NM-2026-409", "Aadhaar_ID_Proof_Masked.png", "ID Proof", "Verified", "Shared", "Client", "03 Dec 2026", "420 KB",
            "Masked Aadhaar identity verification document submitted for Vakalatnama execution.",
            json.dumps({
                "keyDates": ["Verified on 03 Dec 2026 by Adv. Venkatesh Reddy."],
                "obligations": ["No further action needed."],
                "redFlags": ["None — properly masked for privacy compliance."],
            }),
        ),
    ]
    cur.executemany(
        "INSERT INTO documents VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        seed_docs,
    )

    cur.execute(
        "INSERT INTO contracts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            "CTR-201", "Mutual NDA", "Arjun Hegde (KisanAI Labs)", "Rohan Verma (Seed Advisor)",
            "15 Dec 2026", "2 Years", "Bengaluru, Karnataka", "Pending Lawyer Sign-Off", "Adv. Meenakshi Iyer",
            "MUTUAL NON-DISCLOSURE AGREEMENT (NDA)\nEffective Date: 15 Dec 2026 | Jurisdiction: Bengaluru, Karnataka\n\nBETWEEN: Arjun Hegde (KisanAI Labs) AND Rohan Verma (Seed Advisor)\n\n1. CONFIDENTIAL INFORMATION: Both parties agree to keep all technical, business, and financial disclosures strictly confidential for 2 Years.\n2. GOVERNING LAW: Laws of India; courts at Bengaluru.\n\n[DISCLAIMER: Requires Advocate Sign-Off before execution]",
        ),
    )

    seed_firs = [
        ("KA-IND-0184/2026", "Indiranagar PS, Bengaluru", "Arjun Hegde", "BNS Sec. 318(4) & IT Act 66D (UPI Fraud)", "PSI Rajeshwari K.", "Adv. Venkatesh Reddy (TS/1744/2017)", "FIR Registered"),
        ("TS-BH-0097/2026", "Banjara Hills PS, Hyderabad", "Kiran Kumar", "BNS Sec. 115(2) & 351 (Hurt & Criminal Intimidation)", "SI Srinivasulu M.", "Adv. Kavya Deshmukh (KAR/1234/2022)", "Preliminary Inquiry"),
        ("DL-SKT-0412/2026", "Saket PS, New Delhi", "Neha Malhotra", "BNS Sec. 303(2) (Theft of Vehicle)", "ASI Vikram Singh", "Legal Aid Assigned (DLSA)", "Chargesheet Filed"),
        ("KA-MYS-0221/2026", "Vijayanagar PS, Mysuru", "Deepak Gowda", "BNS Sec. 329(3) (House Trespass)", "PSI Manjunath B.", "Pending", "FIR Registered"),
    ]
    cur.executemany("INSERT INTO police_firs VALUES (?, ?, ?, ?, ?, ?, ?)", seed_firs)

    seed_notices = [
        ("NTC-881", "Mahesh R. (Accused)", "KA-IND-0184/2026", "BNSS Sec. 35(3)", "Adv. Kavya Deshmukh (KAR/1234/2022)", "09 Dec 2026", "Acknowledged"),
        ("NTC-882", "Ramesh Babu (Witness)", "TS-BH-0097/2026", "BNSS Sec. 179", "Self / No Counsel", "10 Dec 2026", "Served Digitally"),
    ]
    cur.executemany("INSERT INTO notice_log VALUES (?, ?, ?, ?, ?, ?, ?)", seed_notices)

    seed_notifs = [
        ("notif-1", "FIR #0184/2026 Verified in Vault", "Adv. Venkatesh Reddy verified your FIR copy.", "10 mins ago", 1),
        ("notif-2", "Upcoming Hearing Reminder", "Case NM-2026-409 listed for 18 Dec 2026 at ACMM Court.", "1 hour ago", 1),
    ]
    cur.executemany("INSERT INTO notifications VALUES (?, ?, ?, ?, ?)", seed_notifs)

    seed_audits = [
        ("aud-1", "System Backup Service", "Automated AES-256 encrypted snapshot completed", "Today, 11:30 AM"),
        ("aud-2", "Adv. Venkatesh Reddy (TS/1744/2017)", "Verified document FIR_Copy_0184_2026.pdf in Vault", "Today, 11:15 AM"),
        ("aud-3", "Arjun Hegde (Client)", "Uploaded Aadhaar_ID_Proof_Masked.png (Authenticated)", "Today, 10:42 AM"),
    ]
    cur.executemany("INSERT INTO audit_logs VALUES (?, ?, ?, ?)", seed_audits)

    seed_nocs = [
        ("NOC-101", "client", "Arjun Hegde", "NM-2026-409", "Zero-Leakage Data Consent NOC", "Advocate Only", "XXXX-XXXX-1223", 1, "Active • Zero-Leakage", "Today, 10:30 AM"),
        ("NOC-201", "lawyer", "Adv. Kavya Deshmukh", "NM-2026-409", "Client Confidentiality & Non-Disclosure NOC", "Client Only", "XXXX-XXXX-1234", 1, "Active • Zero-Leakage", "Today, 11:00 AM"),
        ("NOC-301", "police", "Inspector Rajeshwari K.", "KA-IND-0184/2026", "Case Transfer & Custody Non-Leakage NOC", "Court / Duty Counsel", "XXXX-XXXX-IND4", 1, "Active • Zero-Leakage", "Today, 11:20 AM"),
    ]
    cur.executemany("INSERT INTO noc_records VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", seed_nocs)


def row_to_user_dict(row) -> dict:
    return {
        "id": row["id"],
        "role": row["role"],
        "name": row["name"],
        "identifier": row["identifier"],
        "barId": row["bar_id"],
        "stationCode": row["station_code"],
        "location": row["location"],
        "badge": row["badge"],
    }


def create_session(user_id: str, role: str) -> str:
    token = secrets.token_urlsafe(32)
    now = datetime.now()
    expires = now + timedelta(days=7)
    conn = get_conn()
    conn.execute(
        "INSERT INTO sessions (token, user_id, role, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
        (token, user_id, role, now.isoformat(timespec="seconds"), expires.isoformat(timespec="seconds")),
    )
    conn.commit()
    conn.close()
    return token


def get_user_by_token(token: str):
    if not token:
        return None
    conn = get_conn()
    row = conn.execute(
        """SELECT u.* FROM sessions s
           JOIN users u ON u.id = s.user_id
           WHERE s.token = ?""",
        (token,),
    ).fetchone()
    conn.close()
    return row_to_user_dict(row) if row else None


def log_audit_db(conn, actor: str, action: str):
    conn.execute(
        "INSERT INTO audit_logs (id, actor, action, time) VALUES (?, ?, ?, ?)",
        (f"aud-{int(datetime.now().timestamp() * 1000)}", actor, action, now_label()),
    )


def push_notif_db(conn, title: str, desc: str):
    conn.execute(
        "INSERT INTO notifications (id, title, desc, time, unread) VALUES (?, ?, ?, ?, 1)",
        (f"notif-{int(datetime.now().timestamp() * 1000)}", title, desc, "Just now"),
    )


def get_bootstrap_data() -> dict:
    conn = get_conn()
    cases_rows = conn.execute("SELECT * FROM cases").fetchall()
    client_cases = []
    lawyer_cases = []
    for r in cases_rows:
        steps = json.loads(r["steps_json"])
        milestones = json.loads(r["milestones_json"])
        client_cases.append({
            "id": r["id"],
            "title": r["title"],
            "category": r["category"],
            "station": r["station"],
            "firNumber": r["fir_number"],
            "assignedLawyer": r["assigned_lawyer"],
            "nextHearing": r["next_hearing"],
            "currentStep": r["current_step"],
            "steps": steps,
            "notes": r["notes"],
            "billingType": r["billing_type"],
            "totalFee": r["total_fee"],
            "milestones": milestones,
        })
        lawyer_cases.append({
            "id": r["id"],
            "title": r["title"],
            "court": r["court"],
            "section": r["section"],
            "currentStep": r["current_step"],
            "steps": steps,
            "nextDate": r["next_hearing"],
            "notes": r["notes"],
        })

    requests = [dict(r) for r in conn.execute("SELECT * FROM consultation_requests ORDER BY rowid DESC").fetchall()]
    for r in requests:
        r["clientName"] = r.pop("client_name")
        r["callType"] = r.pop("call_type")
        r["submittedAt"] = r.pop("submitted_at")

    docs = []
    for r in conn.execute("SELECT * FROM documents ORDER BY rowid DESC").fetchall():
        docs.append({
            "id": r["id"],
            "caseId": r["case_id"],
            "name": r["name"],
            "tag": r["tag"],
            "status": r["status"],
            "access": r["access"],
            "uploadedBy": r["uploaded_by"],
            "uploadedAt": r["uploaded_at"],
            "size": r["size"],
            "legalText": r["legal_text"],
            "summaryBullets": json.loads(r["summary_json"]),
        })

    contracts = []
    for r in conn.execute("SELECT * FROM contracts ORDER BY rowid DESC").fetchall():
        contracts.append({
            "id": r["id"],
            "type": r["type"],
            "partyA": r["party_a"],
            "partyB": r["party_b"],
            "effectiveDate": r["effective_date"],
            "term": r["term"],
            "jurisdiction": r["jurisdiction"],
            "status": r["status"],
            "assignedLawyer": r["assigned_lawyer"],
            "content": r["content"],
        })

    firs = []
    for r in conn.execute("SELECT * FROM police_firs ORDER BY rowid DESC").fetchall():
        firs.append({
            "firNo": r["fir_no"],
            "station": r["station"],
            "complainant": r["complainant"],
            "offense": r["offense"],
            "io": r["io"],
            "advocateLinked": r["advocate_linked"],
            "status": r["status"],
        })

    notices = []
    for r in conn.execute("SELECT * FROM notice_log ORDER BY rowid DESC").fetchall():
        notices.append({
            "id": r["id"],
            "recipient": r["recipient"],
            "firNo": r["fir_no"],
            "section": r["section"],
            "advocate": r["advocate"],
            "dateIssued": r["date_issued"],
            "status": r["status"],
        })

    notifs = []
    for r in conn.execute("SELECT * FROM notifications ORDER BY rowid DESC").fetchall():
        notifs.append({
            "id": r["id"],
            "title": r["title"],
            "desc": r["desc"],
            "time": r["time"],
            "unread": bool(r["unread"]),
        })

    audits = [dict(r) for r in conn.execute("SELECT * FROM audit_logs ORDER BY rowid DESC LIMIT 50").fetchall()]
    conn.close()

    return {
        "clientCases": client_cases,
        "lawyerCases": lawyer_cases,
        "lawyerRequests": requests,
        "documents": docs,
        "generatedContracts": contracts,
        "policeFirs": firs,
        "noticeLog": notices,
        "notifications": notifs,
        "auditLogs": audits,
    }
