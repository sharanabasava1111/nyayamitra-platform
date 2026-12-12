/**
 * NyayaMitra — Shared Client State, Audit Logs, Notifications & UI Helpers
 * Addresses Confidentiality, Liability, Usability, and Operations risks.
 */
import {
  INITIAL_CLIENT_CASES,
  INITIAL_DOCUMENTS,
  INITIAL_LAWYER_REQUESTS,
  INITIAL_LAWYER_CASES,
  INITIAL_POLICE_FIRS,
  INITIAL_NOTICE_LOG,
  INITIAL_CONTRACTS
} from "./data.js";

export const APP_STATE = {
  sessions: JSON.parse(localStorage.getItem("nyayamitra_sessions") || '{"client":null,"lawyer":null,"police":null}'),
  token: localStorage.getItem("nyayamitra_token") || "",
  user: JSON.parse(localStorage.getItem("nyayamitra_user") || "null"),
  activeView: localStorage.getItem("nyayamitra_view") || "auth",
  clientTab: "triage", // 'triage' | 'lawyers' | 'cases' | 'vault'
  clientCases: [...INITIAL_CLIENT_CASES],
  documents: [...INITIAL_DOCUMENTS],
  lawyerRequests: [...INITIAL_LAWYER_REQUESTS],
  lawyerCases: [...INITIAL_LAWYER_CASES],
  policeFirs: [...INITIAL_POLICE_FIRS],
  noticeLog: [...INITIAL_NOTICE_LOG],
  generatedContracts: [...INITIAL_CONTRACTS],
  notifications: [
    {
      id: "notif-1",
      title: "FIR #0184/2026 Verified in Vault",
      desc: "Adv. Venkatesh Reddy verified your FIR copy.",
      time: "10 mins ago",
      unread: true
    },
    {
      id: "notif-2",
      title: "Upcoming Hearing Reminder",
      desc: "Case NM-2026-409 listed for 18 Dec 2026 at ACMM Court.",
      time: "1 hour ago",
      unread: true
    }
  ],
  auditLogs: [
    {
      id: "aud-1",
      actor: "System Backup Service",
      action: "Automated AES-256 encrypted snapshot completed",
      time: "Today, 11:30 AM"
    },
    {
      id: "aud-2",
      actor: "Adv. Venkatesh Reddy (TS/1744/2017)",
      action: "Verified document FIR_Copy_0184_2026.pdf in Vault",
      time: "Today, 11:15 AM"
    },
    {
      id: "aud-3",
      actor: "Arjun Hegde (Client)",
      action: "Uploaded Aadhaar_ID_Proof_Masked.png (Authenticated)",
      time: "Today, 10:42 AM"
    }
  ]
};

export function setRoleSession(role, token, user) {
  APP_STATE.sessions[role] = { token, user };
  localStorage.setItem("nyayamitra_sessions", JSON.stringify(APP_STATE.sessions));
  APP_STATE.token = token;
  APP_STATE.user = user;
  localStorage.setItem("nyayamitra_token", token);
  localStorage.setItem("nyayamitra_user", JSON.stringify(user));
}

export function clearRoleSession(role) {
  APP_STATE.sessions[role] = null;
  localStorage.setItem("nyayamitra_sessions", JSON.stringify(APP_STATE.sessions));
  if (APP_STATE.user?.role === role) {
    APP_STATE.token = "";
    APP_STATE.user = null;
    localStorage.removeItem("nyayamitra_token");
    localStorage.removeItem("nyayamitra_user");
  }
}

export function getRoleSession(role) {
  return APP_STATE.sessions?.[role] || null;
}

const DEFAULT_LOCAL_USERS = [
  { id: "usr-client-1", role: "client", name: "Arjun Hegde", identifier: "+91 98450 11223", password: "Citizen@123", barId: "", stationCode: "", location: "Bengaluru, Karnataka", badge: "Verified Citizen" },
  { id: "usr-lawyer-1", role: "lawyer", name: "Adv. Kavya Deshmukh", identifier: "kavya.deshmukh@barcouncil.in", password: "Advocate@123", barId: "KAR/1234/2022", stationCode: "", location: "High Court of Karnataka", badge: "Bar Council Verified" },
  { id: "usr-police-1", role: "police", name: "Inspector Rajeshwari K.", identifier: "sho.indiranagar@ksp.gov.in", password: "Police@123", barId: "", stationCode: "KA-BLR-IND-04", location: "Indiranagar PS, Bengaluru", badge: "Station House Officer" }
];

function getLocalUsers() {
  const saved = JSON.parse(localStorage.getItem("nyayamitra_local_users") || "null");
  if (Array.isArray(saved) && saved.length > 0) return saved;
  localStorage.setItem("nyayamitra_local_users", JSON.stringify(DEFAULT_LOCAL_USERS));
  return [...DEFAULT_LOCAL_USERS];
}

function getLocalNocs() {
  const saved = JSON.parse(localStorage.getItem("nyayamitra_local_nocs") || "null");
  if (Array.isArray(saved)) return saved;
  const seed = [
    { id: "NOC-101", ownerRole: "client", issuerName: "Arjun Hegde", caseRef: "NM-2026-409", nocType: "Zero-Leakage Data Consent NOC", recipientRole: "Advocate Only", maskedId: "XXXX-XXXX-1223", zeroLeakPledge: true, status: "Active • Zero-Leakage", createdAt: "Today, 10:30 AM" },
    { id: "NOC-201", ownerRole: "lawyer", issuerName: "Adv. Kavya Deshmukh", caseRef: "NM-2026-409", nocType: "Client Confidentiality & Non-Disclosure NOC", recipientRole: "Client Only", maskedId: "XXXX-XXXX-1234", zeroLeakPledge: true, status: "Active • Zero-Leakage", createdAt: "Today, 11:00 AM" },
    { id: "NOC-301", ownerRole: "police", issuerName: "Inspector Rajeshwari K.", caseRef: "KA-IND-0184/2026", nocType: "Case Transfer & Custody Non-Leakage NOC", recipientRole: "Court / Duty Counsel", maskedId: "XXXX-XXXX-IND4", zeroLeakPledge: true, status: "Active • Zero-Leakage", createdAt: "Today, 11:20 AM" }
  ];
  localStorage.setItem("nyayamitra_local_nocs", JSON.stringify(seed));
  return seed;
}

function localChatReply(msg) {
  const q = (msg || "").toLowerCase();
  const c = APP_STATE.clientCases.find((x) => q.includes(x.id.toLowerCase()));
  if (c) {
    const stage = c.steps[c.currentStep - 1] || "Active";
    return `**Case ${c.id}** — ${c.title}\n• **Stage:** ${stage} (${c.currentStep}/${c.steps.length})\n• **Counsel:** ${c.assignedLawyer}\n• **Next Hearing:** ${c.nextHearing}\n• **Note:** ${c.notes}`;
  }
  if (q.includes("zero fir") || q.includes("fir")) return "Under **BNSS Sec. 173**, you can file a **Zero FIR** at any police station regardless of jurisdiction. Police can log it in **Police Portal → + Register FIR / Zero-FIR**.";
  if (q.includes("upi") || q.includes("fraud") || q.includes("cyber") || q.includes("1930")) return "For **UPI / Cyber Fraud**, call **1930** immediately, preserve UTR/SMS logs for **BSA Sec. 63**, and use **Citizen Portal → AI Legal Triage** to brief a Cybercrime Advocate.";
  if (q.includes("escrow") || q.includes("fee")) return "**Milestone Escrow** splits fees into stages. You only release unlocked milestones in **Citizen Portal → My Cases & Escrow**.";
  if (q.includes("pro bono") || q.includes("free") || q.includes("nalsa")) return "Toggle **Pro Bono / Free Aid** in **Citizen Portal → Find a Lawyer**, or call **NALSA 15100**.";
  if (q.includes("login") || q.includes("password") || q.includes("register")) return "Use **Client** (`+91 98450 11223` / `Citizen@123`), **Lawyer** (`kavya.deshmukh@barcouncil.in` / `KAR/1234/2022` / `Advocate@123`), or **Police** (`sho.indiranagar@ksp.gov.in` / `KA-BLR-IND-04` / `Police@123`).";
  return "I can help with **Zero FIR (BNSS 173)**, **UPI Fraud (1930)**, **Escrow**, **Pro Bono**, **Vault Privacy**, or **Login/Reset**. Ask any question!";
}

function localApiFallback(path, options = {}, role = null) {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const users = getLocalUsers();

  if (path === "/api/auth/demo" && method === "POST") {
    const u = users.find((x) => x.role === body.role);
    if (!u) throw new Error("Demo user not found.");
    const { password, ...safeUser } = u;
    return { token: `local-${u.role}-${Date.now()}`, user: safeUser };
  }

  if (path === "/api/auth/login" && method === "POST") {
    const u = users.find((x) => x.role === body.role && x.identifier.toLowerCase() === (body.identifier || "").toLowerCase());
    if (!u || u.password !== body.password) throw new Error("Invalid credentials for the selected role.");
    if (u.role === "lawyer" && body.barId && u.barId !== body.barId.toUpperCase()) throw new Error("Bar Council ID does not match.");
    if (u.role === "police" && body.stationCode && u.stationCode !== body.stationCode.toUpperCase()) throw new Error("Station Code does not match.");
    const { password, ...safeUser } = u;
    return { token: `local-${u.role}-${Date.now()}`, user: safeUser };
  }

  if (path === "/api/auth/register" && method === "POST") {
    if (!body.name || !body.identifier || (body.password || "").length < 4) throw new Error("Name, identifier, and password (min 4 chars) are required.");
    if (users.some((x) => x.role === body.role && x.identifier.toLowerCase() === body.identifier.toLowerCase())) {
      throw new Error(`An account with ${body.identifier} already exists for ${body.role}.`);
    }
    const badges = { lawyer: "Bar Council Verified", client: "Verified Citizen", police: "Station House Officer" };
    const newUser = {
      id: `usr-${body.role}-${Date.now()}`,
      role: body.role,
      name: body.name,
      identifier: body.identifier,
      password: body.password,
      barId: body.barId || "",
      stationCode: body.stationCode || "",
      location: body.role === "police" ? `Station ${body.stationCode}` : "India",
      badge: badges[body.role] || "Verified"
    };
    users.push(newUser);
    localStorage.setItem("nyayamitra_local_users", JSON.stringify(users));
    const { password, ...safeUser } = newUser;
    return { token: `local-${newUser.role}-${Date.now()}`, user: safeUser };
  }

  if (path === "/api/auth/me") {
    const sess = role ? APP_STATE.sessions?.[role] : null;
    if (sess?.user) return { user: sess.user };
    throw new Error("Not authenticated");
  }

  if (path === "/api/auth/forgot" && method === "POST") {
    const u = users.find((x) => x.role === body.role && x.identifier.toLowerCase() === (body.identifier || "").toLowerCase());
    if (!u) throw new Error(`No ${body.role} account found for ${body.identifier}.`);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    localStorage.setItem(`nyayamitra_rst_${body.role}_${body.identifier.toLowerCase()}`, code);
    return { ok: true, supportPhone: "8660028514", resetCode: code };
  }

  if (path === "/api/auth/reset-password" && method === "POST") {
    const expected = localStorage.getItem(`nyayamitra_rst_${body.role}_${(body.identifier || "").toLowerCase()}`);
    if (!expected || expected !== body.code) throw new Error("Invalid or expired reset code.");
    const u = users.find((x) => x.role === body.role && x.identifier.toLowerCase() === (body.identifier || "").toLowerCase());
    if (u) {
      u.password = body.newPassword;
      localStorage.setItem("nyayamitra_local_users", JSON.stringify(users));
    }
    return { ok: true };
  }

  if (path === "/api/noc" && method === "GET") {
    const activeRole = role || APP_STATE.user?.role || "client";
    return { nocs: getLocalNocs().filter((n) => n.ownerRole === activeRole) };
  }

  if (path === "/api/noc" && method === "POST") {
    const activeRole = role || APP_STATE.user?.role || "client";
    const tail = (body.rawId || "").slice(-4) || "0000";
    const maskedId = `XXXX-XXXX-${tail}`;
    const noc = {
      id: `NOC-${Math.floor(200 + Math.random() * 799)}`,
      ownerRole: activeRole,
      issuerName: APP_STATE.user?.name || activeRole,
      caseRef: body.caseRef || "NM-2026-409",
      nocType: body.nocType || "Zero-Leakage Data Consent NOC",
      recipientRole: body.recipientRole || "Authorized Counsel Only",
      maskedId,
      zeroLeakPledge: true,
      status: "Active • Zero-Leakage",
      createdAt: "Just now"
    };
    const all = getLocalNocs();
    all.unshift(noc);
    localStorage.setItem("nyayamitra_local_nocs", JSON.stringify(all));
    return { id: noc.id, maskedId };
  }

  if (path === "/api/chat" && method === "POST") {
    return { reply: localChatReply(body.message) };
  }

  if (path === "/api/bootstrap") {
    return {};
  }

  return { ok: true };
}

export async function apiRequest(path, options = {}, role = null) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = role ? APP_STATE.sessions?.[role]?.token : APP_STATE.token;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if ([404, 502, 503, 504].includes(res.status)) {
        return localApiFallback(path, options, role);
      }
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  } catch (err) {
    if (err instanceof TypeError || /Failed to fetch|NetworkError/i.test(err.message)) {
      return localApiFallback(path, options, role);
    }
    throw err;
  }
}

export async function hydrateFromBackend() {
  try {
    const data = await apiRequest("/api/bootstrap");
    if (data.clientCases) APP_STATE.clientCases = data.clientCases;
    if (data.lawyerCases) APP_STATE.lawyerCases = data.lawyerCases;
    if (data.lawyerRequests) APP_STATE.lawyerRequests = data.lawyerRequests;
    if (data.documents) APP_STATE.documents = data.documents;
    if (data.generatedContracts) APP_STATE.generatedContracts = data.generatedContracts;
    if (data.policeFirs) APP_STATE.policeFirs = data.policeFirs;
    if (data.noticeLog) APP_STATE.noticeLog = data.noticeLog;
    if (data.notifications) APP_STATE.notifications = data.notifications;
    if (data.auditLogs) APP_STATE.auditLogs = data.auditLogs;
    updateNotificationBadge();
    return true;
  } catch {
    return false;
  }
}

export function logAudit(actor, action) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  APP_STATE.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    actor,
    action,
    time: `Today, ${timeStr}`
  });
}

export function pushNotification(title, desc) {
  APP_STATE.notifications.unshift({
    id: `notif-${Date.now()}`,
    title,
    desc,
    time: "Just now",
    unread: true
  });
  updateNotificationBadge();
}

export function updateNotificationBadge() {
  const badge = document.getElementById("nav-notif-badge");
  if (!badge) return;
  const unreadCount = APP_STATE.notifications.filter((n) => n.unread).length;
  badge.textContent = unreadCount;
  badge.classList.toggle("hidden", unreadCount === 0);
}

export function showToast(message, type = "info") {
  const root = document.getElementById("toast-root");
  if (!root) return;

  const colors = {
    success: "bg-emerald-900 text-white border-emerald-700",
    warning: "bg-amber-600 text-white border-amber-500",
    danger: "bg-rose-700 text-white border-rose-600",
    info: "bg-slate-900 text-white border-slate-700"
  };

  const toast = document.createElement("div");
  toast.className = `animate-toast pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${colors[type] || colors.info}`;
  toast.innerHTML = `
    <span class="flex-1">${message}</span>
    <button class="opacity-75 hover:opacity-100 text-xs font-bold ml-2" aria-label="Close">✕</button>
  `;
  toast.querySelector("button").addEventListener("click", () => toast.remove());
  root.appendChild(toast);

  setTimeout(() => {
    if (toast.parentNode) toast.remove();
  }, 4000);
}

export function openModal({ title, subtitle = "", bodyHtml, maxWidth = "max-w-xl" }) {
  const root = document.getElementById("modal-root");
  if (!root) return;

  root.innerHTML = `
    <div id="nm-modal-backdrop" class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div class="animate-modal bg-white border border-slate-200 rounded-2xl shadow-2xl w-full ${maxWidth} overflow-hidden my-auto">
        <div class="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h3 class="text-lg font-bold text-slate-900">${title}</h3>
            ${subtitle ? `<p class="text-xs text-slate-500 mt-0.5">${subtitle}</p>` : ""}
          </div>
          <button id="nm-modal-close" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition" aria-label="Close modal">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div id="nm-modal-body" class="p-6 max-h-[78vh] overflow-y-auto">${bodyHtml}</div>
      </div>
    </div>
  `;

  const close = () => {
    root.innerHTML = "";
  };

  document.getElementById("nm-modal-close").addEventListener("click", close);
  document.getElementById("nm-modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "nm-modal-backdrop") close();
  });

  return { close, bodyEl: document.getElementById("nm-modal-body") };
}

export function renderWorkflowTrackerHtml(steps, currentStep) {
  return `
    <div class="p-4 rounded-xl bg-white border border-slate-300 space-y-3">
      <div class="flex items-center justify-between text-xs">
        <span class="font-bold text-slate-900">Workflow &amp; Task Completion</span>
        <span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold">
          ${Math.min(currentStep, steps.length)}/${steps.length} Tasks Active/Done
        </span>
      </div>
      <div class="overflow-x-auto pb-1">
        <div class="grid grid-cols-5 gap-1 min-w-[440px]">
        ${steps.map((step, idx) => {
          const done = idx + 1 < currentStep || currentStep === steps.length;
          const current = idx + 1 === currentStep && currentStep < steps.length;
          return `
            <div class="flex flex-col items-center text-center">
              <div class="w-full flex items-center">
                <div class="h-1 flex-1 ${idx === 0 ? "bg-transparent" : (done || current) ? "bg-emerald-500" : "bg-slate-200"}"></div>
                <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  current ? "bg-amber-600 text-white ring-4 ring-amber-100" : done ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"
                }">
                  ${done ? "✓" : idx + 1}
                </div>
                <div class="h-1 flex-1 ${idx === steps.length - 1 ? "bg-transparent" : done ? "bg-emerald-500" : "bg-slate-200"}"></div>
              </div>
              <span class="text-[11px] mt-1.5 font-semibold ${(done || current) ? "text-slate-900" : "text-slate-500"}">${step}</span>
              <span class="text-[10px] font-bold ${done ? "text-emerald-700" : current ? "text-amber-700" : "text-slate-400"}">
                ${done ? "Completed" : current ? "In Progress" : "Pending"}
              </span>
            </div>
          `;
        }).join("")}
        </div>
      </div>
    </div>
  `;
}

export async function openNocModal(role, defaultCaseRef = "NM-2026-409") {
  let nocs = [];
  try {
    const res = await apiRequest("/api/noc", {}, role);
    nocs = res.nocs || [];
  } catch {
    nocs = [];
  }

  const roleLabels = { client: "Citizen", lawyer: "Advocate", police: "Police" };
  const modal = openModal({
    title: `Zero-Leakage NOC & Trust Form (${roleLabels[role] || role})`,
    subtitle: "Strict Data Isolation: Personal IDs are auto-masked and never leaked to other portals",
    maxWidth: "max-w-2xl",
    bodyHtml: `
      <div class="space-y-5">
        <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950">
          <strong>Zero-Leakage Guarantee:</strong> This NOC is stored strictly under your <strong>${roleLabels[role]}</strong> session scope. Other interfaces cannot view your private identifiers.
        </div>

        <form id="nm-noc-form" class="space-y-3.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Case / FIR Reference</label>
              <input id="noc-case-ref" type="text" required value="${defaultCaseRef}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white">
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">NOC Certificate Type</label>
              <select id="noc-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="Zero-Leakage Data Consent NOC">Zero-Leakage Data Consent NOC</option>
                <option value="Client Confidentiality & Non-Disclosure NOC">Client Confidentiality &amp; Non-Disclosure NOC</option>
                <option value="Case Transfer / Counsel Handover NOC">Case Transfer / Counsel Handover NOC</option>
                <option value="Custody & Evidence Isolation NOC">Custody &amp; Evidence Isolation NOC</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Authorized Scope (Who Can View)</label>
              <select id="noc-recipient" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="Authorized Counsel Only">Authorized Counsel Only</option>
                <option value="Client Only (Zero Third-Party)">Client Only (Zero Third-Party)</option>
                <option value="Court / Duty Counsel Only">Court / Duty Counsel Only</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">ID / Bar / Station Ref (Auto-Masked)</label>
              <input id="noc-raw-id" type="text" required placeholder="Last 4 digits shown only (e.g. 4829)" value="9845011223" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white">
            </div>
          </div>
          <label class="flex items-start gap-2 text-xs text-slate-700 cursor-pointer bg-slate-50 p-3 rounded-xl border border-slate-200">
            <input type="checkbox" required checked class="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500">
            <span>I confirm this NOC enforces <strong>zero cross-portal data leakage</strong> and masks sensitive personal details.</span>
          </label>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition">
            Sign &amp; Issue Zero-Leakage NOC
          </button>
        </form>

        <div class="pt-3 border-t border-slate-200 space-y-2">
          <p class="text-xs font-bold uppercase tracking-wider text-slate-600">Your Isolated NOCs (${nocs.length})</p>
          <div id="noc-list-box" class="space-y-2 max-h-44 overflow-y-auto">
            ${nocs.length === 0 ? `<p class="text-xs text-slate-500">No NOCs issued for this portal yet.</p>` : nocs.map((n) => `
              <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p class="font-bold text-slate-900">${n.id} • ${n.nocType}</p>
                  <p class="text-slate-600">${n.caseRef} • Scope: ${n.recipientRole} • Masked ID: <span class="font-mono font-semibold">${n.maskedId}</span></p>
                </div>
                <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px] shrink-0">${n.status}</span>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `
  });

  document.getElementById("nm-noc-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest("/api/noc", {
        method: "POST",
        body: JSON.stringify({
          caseRef: document.getElementById("noc-case-ref").value.trim(),
          nocType: document.getElementById("noc-type").value,
          recipientRole: document.getElementById("noc-recipient").value,
          rawId: document.getElementById("noc-raw-id").value.trim()
        })
      }, role);
      logAudit(APP_STATE.user?.name || roleLabels[role], `Issued Zero-Leakage NOC ${res.id} (Masked: ${res.maskedId})`);
      pushNotification("Zero-Leakage NOC Issued", `${res.id} active with masked ID ${res.maskedId}.`);
      modal.close();
      showToast(`Zero-Leakage NOC ${res.id} issued & isolated`, "success");
    } catch (err) {
      showToast(err.message || "Could not issue NOC", "danger");
    }
  });
}
