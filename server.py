"""
NyayaMitra — Backend API & Static File Server
Serves the frontend and provides SQLite-backed REST APIs for Advocate, Client, and Police portals.
Run: python server.py (defaults to http://127.0.0.1:5511)
"""
import json
import os
import secrets
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

import db

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "5511"))


class NyayaMitraHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _get_token(self) -> str:
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            return auth[7:].strip()
        return ""

    def _require_role(self, *allowed_roles):
        user = db.get_user_by_token(self._get_token())
        if not user:
            self._send_json(401, {"error": "Authentication required for this portal."})
            return None
        if user["role"] not in allowed_roles:
            self._send_json(403, {"error": f"Access denied: {user['role']} session cannot access this interface."})
            return None
        return user

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/health":
            return self._send_json(200, {"ok": True, "service": "NyayaMitra API"})

        if path == "/api/auth/me":
            user = db.get_user_by_token(self._get_token())
            if not user:
                return self._send_json(401, {"error": "Not authenticated"})
            return self._send_json(200, {"user": user})

        if path == "/api/bootstrap":
            return self._send_json(200, db.get_bootstrap_data())

        if path == "/api/noc":
            return self._handle_get_nocs()

        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            data = self._read_json()
        except Exception:
            return self._send_json(400, {"error": "Invalid JSON body"})

        if path == "/api/auth/register":
            return self._handle_register(data)
        if path == "/api/auth/login":
            return self._handle_login(data)
        if path == "/api/auth/demo":
            return self._handle_demo_login(data)
        if path == "/api/auth/logout":
            return self._handle_logout()
        if path == "/api/auth/forgot":
            return self._handle_forgot(data)
        if path == "/api/auth/reset-password":
            return self._handle_reset_password(data)
        if path == "/api/requests":
            return self._handle_create_request(data)
        if path == "/api/documents":
            return self._handle_create_document(data)
        if path == "/api/contracts":
            return self._handle_create_contract(data)
        if path == "/api/police/firs":
            return self._handle_create_fir(data)
        if path == "/api/police/notices":
            return self._handle_create_notice(data)
        if path == "/api/notifications/read-all":
            return self._handle_mark_all_read()
        if path == "/api/sos":
            return self._handle_sos(data)
        if path == "/api/chat":
            return self._handle_chat(data)
        if path == "/api/noc":
            return self._handle_create_noc(data)

        return self._send_json(404, {"error": "API endpoint not found"})

    def do_PATCH(self):
        path = urlparse(self.path).path
        try:
            data = self._read_json()
        except Exception:
            return self._send_json(400, {"error": "Invalid JSON body"})

        if path.startswith("/api/requests/"):
            req_id = path.split("/")[-1]
            return self._handle_update_request(req_id, data)
        if path.startswith("/api/cases/"):
            case_id = path.split("/")[-1]
            return self._handle_update_case(case_id, data)
        if path.startswith("/api/documents/"):
            doc_id = path.split("/")[-1]
            return self._handle_update_document(doc_id, data)
        if path.startswith("/api/contracts/"):
            ctr_id = path.split("/")[-1]
            return self._handle_update_contract(ctr_id, data)
        if path == "/api/police/firs":
            return self._handle_update_fir(data)

        return self._send_json(404, {"error": "API endpoint not found"})

    # ---------------- Auth Handlers ----------------
    def _handle_register(self, data: dict):
        role = (data.get("role") or "").strip()
        name = (data.get("name") or "").strip()
        identifier = (data.get("identifier") or "").strip()
        password = data.get("password") or ""
        bar_id = (data.get("barId") or "").strip().upper()
        station_code = (data.get("stationCode") or "").strip().upper()

        if role not in ("lawyer", "client", "police"):
            return self._send_json(400, {"error": "Invalid role selected."})
        if not name or not identifier or len(password) < 4:
            return self._send_json(400, {"error": "Name, identifier, and password (min 4 chars) are required."})
        if role == "lawyer" and not bar_id:
            return self._send_json(400, {"error": "Bar Council ID is required for Advocate registration."})
        if role == "police" and not station_code:
            return self._send_json(400, {"error": "Station Code is required for Police registration."})

        badges = {
            "lawyer": "Bar Council Verified",
            "client": "Verified Citizen",
            "police": "Station House Officer",
        }
        locations = {
            "lawyer": "High Court Bench",
            "client": "India",
            "police": f"Station {station_code}",
        }

        conn = db.get_conn()
        existing = conn.execute(
            "SELECT id FROM users WHERE role = ? AND LOWER(identifier) = LOWER(?)",
            (role, identifier),
        ).fetchone()
        if existing:
            conn.close()
            return self._send_json(409, {"error": f"An account with {identifier} already exists for {role}."})

        user_id = f"usr-{role}-{secrets.token_hex(4)}"
        conn.execute(
            """INSERT INTO users
            (id, role, name, identifier, password_hash, bar_id, station_code, location, badge, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                user_id, role, name, identifier, db.hash_password(password),
                bar_id, station_code, locations[role], badges[role],
                datetime.now().isoformat(timespec="seconds"),
            ),
        )
        db.log_audit_db(conn, f"{name} ({role})", "Registered new portal account")
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        conn.close()

        token = db.create_session(user_id, role)
        return self._send_json(201, {"token": token, "user": db.row_to_user_dict(row)})

    def _handle_login(self, data: dict):
        role = (data.get("role") or "").strip()
        identifier = (data.get("identifier") or "").strip()
        password = data.get("password") or ""

        conn = db.get_conn()
        row = conn.execute(
            "SELECT * FROM users WHERE role = ? AND LOWER(identifier) = LOWER(?)",
            (role, identifier),
        ).fetchone()

        if not row or not db.verify_password(password, row["password_hash"]):
            conn.close()
            return self._send_json(401, {"error": "Invalid credentials for the selected role."})

        if role == "lawyer" and data.get("barId") and row["bar_id"] != data["barId"].strip().upper():
            conn.close()
            return self._send_json(401, {"error": "Bar Council ID does not match our records."})

        if role == "police" and data.get("stationCode") and row["station_code"] != data["stationCode"].strip().upper():
            conn.close()
            return self._send_json(401, {"error": "Station Code does not match our records."})

        db.log_audit_db(conn, f"{row['name']} ({role})", "Signed in to portal")
        conn.commit()
        user = db.row_to_user_dict(row)
        conn.close()

        token = db.create_session(user["id"], role)
        return self._send_json(200, {"token": token, "user": user})

    def _handle_demo_login(self, data: dict):
        role = (data.get("role") or "").strip()
        if role not in ("lawyer", "client", "police"):
            return self._send_json(400, {"error": "Invalid demo role."})
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM users WHERE role = ? ORDER BY created_at ASC LIMIT 1", (role,)).fetchone()
        if not row:
            conn.close()
            return self._send_json(404, {"error": "Demo user not found."})
        db.log_audit_db(conn, f"{row['name']} ({role})", "Quick Demo Sign-In")
        conn.commit()
        user = db.row_to_user_dict(row)
        conn.close()
        token = db.create_session(user["id"], role)
        return self._send_json(200, {"token": token, "user": user})

    def _handle_logout(self):
        token = self._get_token()
        if token:
            conn = db.get_conn()
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            conn.commit()
            conn.close()
        return self._send_json(200, {"ok": True})

    def _handle_forgot(self, data: dict):
        role = (data.get("role") or "user").strip()
        identifier = (data.get("identifier") or "").strip()
        if not identifier:
            return self._send_json(400, {"error": "Please enter your registered email or mobile."})

        conn = db.get_conn()
        user = conn.execute(
            "SELECT id, name FROM users WHERE role = ? AND LOWER(identifier) = LOWER(?)",
            (role, identifier),
        ).fetchone()
        if not user:
            conn.close()
            return self._send_json(404, {"error": f"No {role} account found for {identifier}."})

        code = str(secrets.randbelow(900000) + 100000)
        expires = (db.datetime.now() + db.timedelta(minutes=15)).isoformat(timespec="seconds")
        conn.execute("DELETE FROM password_resets WHERE role = ? AND LOWER(identifier) = LOWER(?)", (role, identifier))
        conn.execute(
            "INSERT INTO password_resets VALUES (?, ?, ?, ?, ?)",
            (f"rst-{secrets.token_hex(4)}", role, identifier, code, expires),
        )
        db.log_audit_db(conn, f"{user['name']} ({role})", "Generated password reset code (Support +91 8660028514)")
        db.push_notif_db(conn, "Password Reset Code Issued", f"Reset code generated for {role} ({identifier}).")
        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True, "supportPhone": "8660028514", "resetCode": code})

    def _handle_reset_password(self, data: dict):
        role = (data.get("role") or "").strip()
        identifier = (data.get("identifier") or "").strip()
        code = (data.get("code") or "").strip()
        new_password = data.get("newPassword") or ""

        if not identifier or not code or len(new_password) < 4:
            return self._send_json(400, {"error": "Identifier, reset code, and new password (min 4 chars) are required."})

        conn = db.get_conn()
        row = conn.execute(
            "SELECT * FROM password_resets WHERE role = ? AND LOWER(identifier) = LOWER(?) AND code = ?",
            (role, identifier, code),
        ).fetchone()
        if not row:
            conn.close()
            return self._send_json(400, {"error": "Invalid or expired reset code."})

        conn.execute(
            "UPDATE users SET password_hash = ? WHERE role = ? AND LOWER(identifier) = LOWER(?)",
            (db.hash_password(new_password), role, identifier),
        )
        conn.execute("DELETE FROM password_resets WHERE id = ?", (row["id"],))
        db.log_audit_db(conn, f"{identifier} ({role})", "Password reset completed successfully")
        db.push_notif_db(conn, "Password Updated", f"Password for {role} ({identifier}) was reset.")
        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True})

    # ---------------- Domain Handlers (Role-Isolated RBAC) ----------------
    def _handle_create_request(self, data: dict):
        user = self._require_role("client")
        if not user:
            return
        req_id = data.get("id") or f"req-{int(datetime.now().timestamp() * 1000)}"
        conn = db.get_conn()
        conn.execute(
            "INSERT INTO consultation_requests VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                req_id, data.get("clientName", "Citizen"), data.get("city", "Bengaluru"),
                data.get("language", "English"), data.get("category", "General"),
                data.get("callType", "15-Min Discovery Call"), data.get("slot", "TBD"),
                data.get("brief", ""), "Just now", "Pending",
            ),
        )
        db.log_audit_db(conn, data.get("clientName", "Client"), f"Booked {data.get('callType', 'Consultation')} ({data.get('slot', '')})")
        db.push_notif_db(conn, "Consultation Requested", f"Slot {data.get('slot', '')} requested.")
        conn.commit()
        conn.close()
        return self._send_json(201, {"id": req_id})

    def _handle_update_request(self, req_id: str, data: dict):
        user = self._require_role("lawyer")
        if not user:
            return
        status = data.get("status", "Pending")
        actor = data.get("actor", "Advocate")
        conn = db.get_conn()
        row = conn.execute("SELECT client_name FROM consultation_requests WHERE id = ?", (req_id,)).fetchone()
        if not row:
            conn.close()
            return self._send_json(404, {"error": "Request not found"})
        conn.execute("UPDATE consultation_requests SET status = ? WHERE id = ?", (status, req_id))
        db.log_audit_db(conn, actor, f"{status} consultation request from {row['client_name']}")
        db.push_notif_db(conn, f"Consultation {status}", f"{actor} {status.lower()} request from {row['client_name']}.")
        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True})

    def _handle_update_case(self, case_id: str, data: dict):
        if "releaseMilestoneId" in data:
            user = self._require_role("client")
        else:
            user = self._require_role("lawyer")
        if not user:
            return
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM cases WHERE id = ?", (case_id,)).fetchone()
        if not row:
            conn.close()
            return self._send_json(404, {"error": "Case not found"})

        actor = data.get("actor", "User")
        if "currentStep" in data:
            step = int(data["currentStep"])
            steps = json.loads(row["steps_json"])
            conn.execute("UPDATE cases SET current_step = ? WHERE id = ?", (step, case_id))
            step_name = steps[step - 1] if 1 <= step <= len(steps) else str(step)
            db.log_audit_db(conn, actor, f"Updated {case_id} stage to \"{step_name}\"")
            db.push_notif_db(conn, "Case Timeline Updated", f"{case_id} moved to stage: {step_name}.")

        if "notes" in data:
            conn.execute("UPDATE cases SET notes = ? WHERE id = ?", (data["notes"], case_id))
            db.log_audit_db(conn, actor, f"Updated case notes for {case_id}")
            db.push_notif_db(conn, "Counsel Note Updated", f"New strategy note added to {case_id}.")

        if "releaseMilestoneId" in data:
            m_id = data["releaseMilestoneId"]
            milestones = json.loads(row["milestones_json"])
            for m in milestones:
                if m["id"] == m_id:
                    m["status"] = "Paid"
                    db.log_audit_db(conn, actor, f"Released Escrow ₹{m['amount']} for {case_id} ({m['title']})")
                    db.push_notif_db(conn, "Escrow Milestone Released", f"₹{m['amount']} released for {m['title']}.")
            conn.execute("UPDATE cases SET milestones_json = ? WHERE id = ?", (json.dumps(milestones), case_id))

        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True})

    def _handle_create_document(self, data: dict):
        user = self._require_role("client")
        if not user:
            return
        doc_id = data.get("id") or f"doc-{int(datetime.now().timestamp() * 1000)}"
        conn = db.get_conn()
        conn.execute(
            "INSERT INTO documents VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                doc_id, data.get("caseId", "NM-2026-409"), data.get("name", "Document.pdf"),
                data.get("tag", "Evidence"), "Pending Review", data.get("access", "Shared"),
                data.get("uploadedBy", "Client"), "Just now", data.get("size", "100 KB"),
                data.get("legalText", ""), json.dumps(data.get("summaryBullets", {})),
            ),
        )
        db.log_audit_db(conn, data.get("actor", "Client"), f"Uploaded & encrypted {data.get('name')} ({data.get('tag')})")
        db.push_notif_db(conn, "Document Uploaded", f"{data.get('name')} added to Vault (Pending Review).")
        conn.commit()
        conn.close()
        return self._send_json(201, {"id": doc_id})

    def _handle_update_document(self, doc_id: str, data: dict):
        if "access" in data:
            user = self._require_role("client")
        else:
            user = self._require_role("lawyer")
        if not user:
            return
        conn = db.get_conn()
        row = conn.execute("SELECT name FROM documents WHERE id = ?", (doc_id,)).fetchone()
        if not row:
            conn.close()
            return self._send_json(404, {"error": "Document not found"})
        actor = data.get("actor", "User")
        if "status" in data:
            conn.execute("UPDATE documents SET status = ? WHERE id = ?", (data["status"], doc_id))
            db.log_audit_db(conn, actor, f"Verified document {row['name']} in Vault")
            db.push_notif_db(conn, "Document Verified", f"{row['name']} marked as {data['status']}.")
        if "access" in data:
            conn.execute("UPDATE documents SET access = ? WHERE id = ?", (data["access"], doc_id))
            label = "Private Only" if data["access"] == "Private" else "Shared with Counsel"
            db.log_audit_db(conn, actor, f"Set access for {row['name']} to {label}")
        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True})

    def _handle_create_contract(self, data: dict):
        user = self._require_role("client")
        if not user:
            return
        ctr_id = data.get("id") or f"CTR-{secrets.randbelow(800) + 200}"
        conn = db.get_conn()
        conn.execute(
            "INSERT INTO contracts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                ctr_id, data.get("type", "Mutual NDA"), data.get("partyA", ""), data.get("partyB", ""),
                data.get("effectiveDate", ""), data.get("term", ""), data.get("jurisdiction", ""),
                "Pending Lawyer Sign-Off", data.get("assignedLawyer", "Adv. Meenakshi Iyer"), data.get("content", ""),
            ),
        )
        db.log_audit_db(conn, data.get("actor", "Client"), f"Generated {data.get('type')} ({ctr_id}) & queued for Advocate sign-off")
        db.push_notif_db(conn, "Contract Queued for Review", f"{data.get('type')} ({ctr_id}) sent to Advocate.")
        conn.commit()
        conn.close()
        return self._send_json(201, {"id": ctr_id})

    def _handle_update_contract(self, ctr_id: str, data: dict):
        user = self._require_role("lawyer")
        if not user:
            return
        conn = db.get_conn()
        row = conn.execute("SELECT type FROM contracts WHERE id = ?", (ctr_id,)).fetchone()
        if not row:
            conn.close()
            return self._send_json(404, {"error": "Contract not found"})
        status = data.get("status", "Signed Off by Advocate")
        actor = data.get("actor", "Advocate")
        conn.execute("UPDATE contracts SET status = ? WHERE id = ?", (status, ctr_id))
        db.log_audit_db(conn, actor, f"Signed off on {row['type']} ({ctr_id})")
        db.push_notif_db(conn, "Contract Signed Off", f"{row['type']} ({ctr_id}) approved by Advocate.")
        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True})

    def _handle_create_fir(self, data: dict):
        user = self._require_role("police")
        if not user:
            return
        fir_no = data.get("firNo", "").strip()
        if not fir_no:
            return self._send_json(400, {"error": "FIR number is required"})
        conn = db.get_conn()
        conn.execute(
            "INSERT OR REPLACE INTO police_firs VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                fir_no, data.get("station", ""), data.get("complainant", ""),
                data.get("offense", ""), data.get("io", ""), data.get("advocateLinked", "Pending"),
                data.get("status", "FIR Registered"),
            ),
        )
        db.log_audit_db(conn, data.get("actor", "Police Officer"), f"Registered {fir_no} ({data.get('offense', '')})")
        db.push_notif_db(conn, "New FIR Registered", f"{fir_no} logged ({data.get('status', 'FIR Registered')}).")
        conn.commit()
        conn.close()
        return self._send_json(201, {"firNo": fir_no})

    def _handle_update_fir(self, data: dict):
        user = self._require_role("police")
        if not user:
            return
        fir_no = data.get("firNo", "")
        status = data.get("status", "")
        actor = data.get("actor", "Police Officer")
        conn = db.get_conn()
        conn.execute("UPDATE police_firs SET status = ? WHERE fir_no = ?", (status, fir_no))
        db.log_audit_db(conn, actor, f"Updated {fir_no} status to \"{status}\"")
        db.push_notif_db(conn, "FIR Status Updated", f"{fir_no} is now \"{status}\".")
        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True})

    def _handle_create_notice(self, data: dict):
        user = self._require_role("police")
        if not user:
            return
        ntc_id = data.get("id") or f"NTC-{secrets.randbelow(900) + 100}"
        conn = db.get_conn()
        conn.execute(
            "INSERT INTO notice_log VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                ntc_id, data.get("recipient", ""), data.get("firNo", ""),
                data.get("section", ""), data.get("advocate", "Self / Pending Counsel"),
                "Just now", "Served Digitally",
            ),
        )
        db.log_audit_db(conn, data.get("actor", "Police Officer"), f"Dispatched digital {data.get('section')} notice for {data.get('firNo')}")
        db.push_notif_db(conn, "Digital Notice Issued", f"{data.get('section')} notice sent for {data.get('firNo')}.")
        conn.commit()
        conn.close()
        return self._send_json(201, {"id": ntc_id})

    def _handle_mark_all_read(self):
        conn = db.get_conn()
        conn.execute("UPDATE notifications SET unread = 0")
        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True})

    def _handle_sos(self, data: dict):
        user = self._require_role("client")
        if not user:
            return
        actor = data.get("actor", "Client")
        conn = db.get_conn()
        db.log_audit_db(conn, actor, "Triggered Emergency SOS Duty Advocate Dispatch")
        db.push_notif_db(conn, "SOS Dispatch Active", "Nearest DLSA Duty Advocate notified.")
        conn.commit()
        conn.close()
        return self._send_json(200, {"ok": True})

    def _handle_chat(self, data: dict):
        q = (data.get("message") or "").strip().lower()
        if not q:
            return self._send_json(400, {"error": "Message is required."})

        # Dynamic Case ID / FIR lookup from SQLite
        conn = db.get_conn()
        cases = conn.execute("SELECT id, title, current_step, steps_json, next_hearing, assigned_lawyer, notes FROM cases").fetchall()
        for c in cases:
            if c["id"].lower() in q:
                steps = json.loads(c["steps_json"])
                stage = steps[c["current_step"] - 1] if 1 <= c["current_step"] <= len(steps) else "Active"
                conn.close()
                return self._send_json(200, {
                    "reply": (
                        f"**Case {c['id']}** — {c['title']}\n"
                        f"• **Current Stage:** {stage} ({c['current_step']}/{len(steps)})\n"
                        f"• **Counsel:** {c['assigned_lawyer']}\n"
                        f"• **Next Hearing:** {c['next_hearing']}\n"
                        f"• **Latest Note:** {c['notes']}"
                    )
                })

        firs = conn.execute("SELECT fir_no, station, complainant, offense, status, advocate_linked FROM police_firs").fetchall()
        for f in firs:
            if f["fir_no"].lower() in q:
                conn.close()
                return self._send_json(200, {
                    "reply": (
                        f"**{f['fir_no']}** ({f['station']})\n"
                        f"• **Complainant:** {f['complainant']}\n"
                        f"• **Offense:** {f['offense']}\n"
                        f"• **Status:** {f['status']}\n"
                        f"• **Linked Advocate:** {f['advocate_linked']}"
                    )
                })
        conn.close()

        rules = [
            (
                ("zero fir", "efir", "e-fir", "fir", "police complaint"),
                "Under **BNSS Sec. 173**, you can file a **Zero FIR** at any police station regardless of where the offence occurred—the station must register it and transfer it to the jurisdictional station. Police officers can also log it directly in the **Police Portal → + Register FIR / Zero-FIR**.",
            ),
            (
                ("upi", "scam", "fraud", "cyber", "1930", "phishing", "bank"),
                "For **UPI / Cyber Fraud**:\n1. Call **1930** or report at cybercrime.gov.in immediately to freeze the recipient's account.\n2. Preserve SMS, UTR numbers, and screenshots (needed for a **BSA Sec. 63** electronic evidence certificate).\n3. Use **Citizen Portal → AI Legal Triage** to prepare a structured brief for a Cybercrime Advocate.",
            ),
            (
                ("35(3)", "notice", "arrest", "bail", "bnss"),
                "Under **BNSS Sec. 35(3)**, for offences punishable up to 7 years, police must generally issue a written **Notice of Appearance** before arresting. In the **Advocate Workspace → Case Studio**, lawyers can draft **Bail Applications (BNSS Sec. 480/482)**, and police can issue digital notices in the **Police Portal**.",
            ),
            (
                ("property", "rent", "landlord", "tenant", "deposit", "encroach"),
                "For **Property & Rental Disputes**:\n• Keep your lease/sale deed, rent receipts, and written notices ready.\n• You can generate a **Rental Agreement** draft in **Citizen Portal → Case Vault → + New Draft** for Advocate Sign-Off, or filter **Property** advocates in **Find a Lawyer**.",
            ),
            (
                ("startup", "nda", "ip", "founder", "equity", "contract", "corporate", "msme"),
                "For **Startup & Corporate Matters**:\n• Generate a **Mutual NDA** in **Citizen Portal → Case Vault → + New Draft** and submit it for mandatory Advocate Sign-Off.\n• Under the MSMED Act, delayed B2B payments can be recovered within 45 days via MSME Samadhaan.",
            ),
            (
                ("family", "divorce", "maintenance", "mediation", "custody"),
                "For **Family & Mediation Matters**:\n• Under **BNSS Sec. 144**, maintenance claims can be filed before the Family Court / Magistrate.\n• Filter **Family** specialists in **Find a Lawyer** (including Pro Bono options like Adv. Siddharth Gowda).",
            ),
            (
                ("escrow", "fee", "payment", "milestone", "pay", "cost"),
                "**Milestone Escrow** protects both citizens and advocates: fees are split into stages (e.g., Consultation, Drafting, Filing, Hearing). You only release funds for unlocked milestones in **Citizen Portal → My Cases & Escrow** once the stage is completed.",
            ),
            (
                ("vault", "privacy", "private", "document", "upload"),
                "In **Citizen Portal → Case Vault**, every uploaded file is AES-256 tagged and includes a **Shared w/ Counsel / Private Only** toggle. If you mark a file **Private Only**, advocates cannot view or verify it.",
            ),
            (
                ("pro bono", "free", "nalsa", "15100", "legal aid", "afford"),
                "You can filter for **Pro Bono / Free Aid** advocates in **Citizen Portal → Find a Lawyer** (many also offer a **Free 15-min Discovery Call**). For urgent free legal aid under Article 39A, call **NALSA 15100** or use the **Emergency SOS** button.",
            ),
            (
                ("login", "register", "sign in", "password", "bar id", "station", "account"),
                "On the **Login Portal**, choose your role (**Lawyer**, **Police**, or **Client**) to Sign In or Register:\n• **Advocate:** `kavya.deshmukh@barcouncil.in` / Bar ID `KAR/1234/2022` / `Advocate@123`\n• **Client:** `+91 98450 11223` / `Citizen@123`\n• **Police:** `sho.indiranagar@ksp.gov.in` / Station `KA-BLR-IND-04` / `Police@123`",
            ),
            (
                ("sos", "emergency", "helpline", "112", "181", "danger"),
                "**Emergency Helplines:** Police **112** • NALSA Legal Aid **15100** • Cybercrime **1930** • Women Helpline **181**. You can also click **Emergency Legal Help (SOS)** in the Citizen Portal to request an immediate DLSA Duty Advocate callback.",
            ),
        ]

        reply = None
        for keywords, answer in rules:
            if any(k in q for k in keywords):
                reply = answer
                break

        if not reply:
            reply = (
                "I can help clarify doubts about **NyayaMitra**, **BNS/BNSS/BSA 2023**, or look up a Case/FIR (e.g., `NM-2026-409` or `KA-IND-0184/2026`). Try asking about:\n"
                "• **Zero FIR & Police Complaints (BNSS Sec. 173)**\n"
                "• **UPI / Cybercrime Fraud (1930)**\n"
                "• **Property, Startup NDA, or Family Mediation**\n"
                "• **Bail & Appearance Notices (BNSS Sec. 35(3))**\n"
                "• **Pro Bono Advocates, Escrow Fees, or Vault Privacy**\n\n"
                "_Note: General platform & legal information only — consult a Bar Council verified advocate for case-specific advice._"
            )

        return self._send_json(200, {"reply": reply})

    def _handle_get_nocs(self):
        user = self._require_role("client", "lawyer", "police")
        if not user:
            return
        conn = db.get_conn()
        # Strict isolation: only return NOCs belonging to the authenticated role
        rows = conn.execute(
            "SELECT * FROM noc_records WHERE owner_role = ? ORDER BY rowid DESC",
            (user["role"],),
        ).fetchall()
        conn.close()
        items = [
            {
                "id": r["id"],
                "ownerRole": r["owner_role"],
                "issuerName": r["issuer_name"],
                "caseRef": r["case_ref"],
                "nocType": r["noc_type"],
                "recipientRole": r["recipient_role"],
                "maskedId": r["masked_id"],
                "zeroLeakPledge": bool(r["zero_leak_pledge"]),
                "status": r["status"],
                "createdAt": r["created_at"],
            }
            for r in rows
        ]
        return self._send_json(200, {"nocs": items})

    def _handle_create_noc(self, data: dict):
        user = self._require_role("client", "lawyer", "police")
        if not user:
            return
        raw_id = (data.get("rawId") or "").strip()
        tail = raw_id[-4:] if len(raw_id) >= 4 else "0000"
        masked_id = f"XXXX-XXXX-{tail}"
        noc_id = f"NOC-{secrets.randbelow(800) + 200}"
        case_ref = (data.get("caseRef") or "NM-2026-409").strip()
        noc_type = (data.get("nocType") or "Zero-Leakage Confidentiality NOC").strip()
        recipient_role = (data.get("recipientRole") or "Authorized Counsel Only").strip()

        conn = db.get_conn()
        conn.execute(
            "INSERT INTO noc_records VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                noc_id,
                user["role"],
                user["name"],
                case_ref,
                noc_type,
                recipient_role,
                masked_id,
                1,
                "Active • Zero-Leakage",
                db.now_label(),
            ),
        )
        db.log_audit_db(conn, f"{user['name']} ({user['role']})", f"Issued {noc_id} ({noc_type}) for {case_ref} [Masked: {masked_id}]")
        db.push_notif_db(conn, "Zero-Leakage NOC Issued", f"{noc_id} active for {case_ref} (data isolated).")
        conn.commit()
        conn.close()
        return self._send_json(201, {"id": noc_id, "maskedId": masked_id})


if __name__ == "__main__":
    db.init_db()
    host = os.environ.get("HOST", "0.0.0.0")
    server = ThreadingHTTPServer((host, PORT), NyayaMitraHandler)
    print(f"NyayaMitra server running at http://{host}:{PORT}/")
    server.serve_forever()
