/**
 * NyayaMitra — Police Interface (Law Enforcement Portal)
 */
import { BNS_REFERENCE_LIST } from "./data.js";
import { APP_STATE, openModal, showToast, logAudit, pushNotification, apiRequest, openNocModal, renderWorkflowTrackerHtml } from "./state.js";
import { t } from "./i18n.js";

let bnsSearchQuery = "";
let firSearchQuery = "";
let firStatusFilter = "All";
const bnsCheckedState = {};

export function renderPolicePortal() {
  const container = document.getElementById("view-police");
  if (!container) return;

  const openInvCount = APP_STATE.policeFirs.filter((f) => f.status !== "Chargesheet Filed").length;

  container.innerHTML = `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold text-slate-900" data-i18n="policeWelcome">${t("policeWelcome")}</h1>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-slate-900 text-amber-400">
              ${APP_STATE.user?.stationCode || "KA-BLR-IND-04"}
            </span>
          </div>
          <p class="text-sm text-slate-500 mt-1" data-i18n="policeSubtitle">${t("policeSubtitle")}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button id="btn-police-noc" class="px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-sm">
            🛡️ Zero-Leakage NOC
          </button>
          <button id="btn-open-fir-modal" class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition shadow-sm">
            + Register FIR / Zero-FIR
          </button>
          <button id="btn-open-notice-modal" class="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold transition shadow-sm">
            + <span data-i18n="btnIssueNotice">${t("btnIssueNotice")}</span>
          </button>
        </div>
      </div>

      <!-- Station Overview Metrics -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="civic-card rounded-2xl p-5 border-l-4 border-l-slate-900">
          <p class="text-xs font-bold text-slate-600" data-i18n="kpiOpenInv">${t("kpiOpenInv")}</p>
          <p id="police-open-inv" class="text-2xl font-extrabold text-slate-900 mt-1">${openInvCount}</p>
          <p class="text-xs text-slate-600 mt-1">Active FIRs & Inquiries</p>
        </div>
        <div class="civic-card rounded-2xl p-5 border-l-4 border-l-amber-600">
          <p class="text-xs font-bold text-slate-600" data-i18n="kpiNoticesIssued">${t("kpiNoticesIssued")}</p>
          <p id="police-notices-count" class="text-2xl font-extrabold text-amber-700 mt-1">${APP_STATE.noticeLog.length}</p>
          <p class="text-xs text-emerald-700 font-semibold mt-1">BNSS Sec. 35(3) / 179</p>
        </div>
        <div class="civic-card rounded-2xl p-5 border-l-4 border-l-sky-600">
          <p class="text-xs font-bold text-slate-600" data-i18n="kpiLegalAidReq">${t("kpiLegalAidReq")}</p>
          <p class="text-2xl font-extrabold text-slate-900 mt-1">4</p>
          <p class="text-xs text-slate-600 mt-1">DLSA Duty Counsel Linked</p>
        </div>
        <div class="civic-card rounded-2xl p-5 border-l-4 border-l-emerald-600">
          <p class="text-xs font-bold text-slate-600" data-i18n="kpiComplianceAlerts">${t("kpiComplianceAlerts")}</p>
          <p class="text-2xl font-extrabold text-emerald-800 mt-1">100%</p>
          <p class="text-xs text-emerald-700 font-semibold mt-1">0 Overdue 24h Productions</p>
        </div>
      </div>

      <!-- Digital Case & FIR Tracker -->
      <section class="civic-card rounded-2xl p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-slate-900" data-i18n="firTrackerTitle">${t("firTrackerTitle")}</h2>
            <p class="text-xs text-slate-500" data-i18n="firTrackerSubtitle">${t("firTrackerSubtitle")}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input id="fir-search-input" type="text" value="${firSearchQuery}" placeholder="Search FIR, complainant, offense..." class="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30">
            <select id="fir-status-filter" class="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white font-medium">
              <option value="All">All Stages</option>
              <option value="Preliminary Inquiry" ${firStatusFilter === "Preliminary Inquiry" ? "selected" : ""}>Preliminary Inquiry</option>
              <option value="FIR Registered" ${firStatusFilter === "FIR Registered" ? "selected" : ""}>FIR Registered</option>
              <option value="Chargesheet Filed" ${firStatusFilter === "Chargesheet Filed" ? "selected" : ""}>Chargesheet Filed</option>
            </select>
          </div>
        </div>
        <div id="police-workflow-preview"></div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th class="py-3 pr-4">FIR / Case No.</th>
                <th class="py-3 pr-4">Complainant & Offense (BNS)</th>
                <th class="py-3 pr-4">Investigating Officer</th>
                <th class="py-3 pr-4">Advocate Linked</th>
                <th class="py-3">Stage / Status</th>
              </tr>
            </thead>
            <tbody id="police-fir-tbody" class="divide-y divide-slate-100 text-sm"></tbody>
          </table>
        </div>
      </section>

      <!-- BNS/BNSS Quick Reference + Advocate & Notice Coordination Log -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- BNS/BNSS Reference -->
        <section class="lg:col-span-6 civic-card rounded-2xl p-6 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold text-slate-900" data-i18n="bnsRefTitle">${t("bnsRefTitle")}</h2>
              <p class="text-xs text-slate-500" data-i18n="bnsRefSubtitle">${t("bnsRefSubtitle")}</p>
            </div>
          </div>
          <input id="bns-search-input" type="text" placeholder="Search BNS section or offense (e.g., 318, Theft, Hurt)..." class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30">
          <div id="bns-ref-list" class="space-y-3 max-h-[420px] overflow-y-auto pr-1"></div>
        </section>

        <!-- Advocate & Notice Coordination Log -->
        <section class="lg:col-span-6 civic-card rounded-2xl p-6 space-y-4">
          <div>
            <h2 class="text-lg font-bold text-slate-900" data-i18n="advocateLogTitle">${t("advocateLogTitle")}</h2>
            <p class="text-xs text-slate-500" data-i18n="advocateLogSubtitle">${t("advocateLogSubtitle")}</p>
          </div>
          <div id="police-notice-log" class="space-y-3"></div>
        </section>
      </div>
    </div>
  `;

  document.getElementById("btn-police-noc").addEventListener("click", () => openNocModal("police", APP_STATE.policeFirs[0]?.firNo || "KA-IND-0184/2026"));
  document.getElementById("btn-open-fir-modal").addEventListener("click", openRegisterFirModal);
  document.getElementById("btn-open-notice-modal").addEventListener("click", openIssueNoticeModal);
  document.getElementById("fir-search-input").addEventListener("input", (e) => {
    firSearchQuery = e.target.value.toLowerCase();
    renderFirTable();
  });
  document.getElementById("fir-status-filter").addEventListener("change", (e) => {
    firStatusFilter = e.target.value;
    renderFirTable();
  });
  document.getElementById("bns-search-input").addEventListener("input", (e) => {
    bnsSearchQuery = e.target.value.toLowerCase();
    renderBnsReference();
  });

  renderFirTable();
  renderBnsReference();
  renderNoticeLog();
}

function renderFirTable() {
  const tbody = document.getElementById("police-fir-tbody");
  const openInvEl = document.getElementById("police-open-inv");
  if (openInvEl) {
    openInvEl.textContent = APP_STATE.policeFirs.filter((f) => f.status !== "Chargesheet Filed").length;
  }

  const wfEl = document.getElementById("police-workflow-preview");
  if (wfEl && APP_STATE.policeFirs.length > 0) {
    const topFir = APP_STATE.policeFirs[0];
    const stepMap = { "Preliminary Inquiry": 1, "FIR Registered": 3, "Chargesheet Filed": 5 };
    const policeSteps = ["Zero-FIR / Intake", "FIR Registered", "BNSS Notice", "BSA Evidence", "Chargesheet"];
    wfEl.innerHTML = `
      <div class="mb-2">
        <p class="text-xs font-bold text-slate-700 mb-2">Active Case Workflow: <span class="font-mono text-amber-800">${topFir.firNo}</span> (${topFir.complainant})</p>
        ${renderWorkflowTrackerHtml(policeSteps, stepMap[topFir.status] || 2)}
      </div>
    `;
  }

  const filtered = APP_STATE.policeFirs
    .map((fir, idx) => ({ fir, idx }))
    .filter(({ fir }) => {
      const matchStatus = firStatusFilter === "All" || fir.status === firStatusFilter;
      const matchQuery =
        !firSearchQuery ||
        fir.firNo.toLowerCase().includes(firSearchQuery) ||
        fir.complainant.toLowerCase().includes(firSearchQuery) ||
        fir.offense.toLowerCase().includes(firSearchQuery);
      return matchStatus && matchQuery;
    });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-xs text-slate-500">No FIR records match your search or filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(({ fir, idx }) => `
    <tr class="hover:bg-slate-50/80 transition">
      <td class="py-3.5 pr-4 align-top">
        <p class="font-mono text-xs font-bold text-slate-900">${fir.firNo}</p>
        <p class="text-xs text-slate-500">${fir.station}</p>
      </td>
      <td class="py-3.5 pr-4 align-top">
        <p class="font-semibold text-slate-900">${fir.complainant}</p>
        <p class="text-xs text-slate-600">${fir.offense}</p>
      </td>
      <td class="py-3.5 pr-4 align-top text-xs font-medium text-slate-700">${fir.io}</td>
      <td class="py-3.5 pr-4 align-top text-xs text-slate-600">${fir.advocateLinked}</td>
      <td class="py-3.5 align-top">
        <select data-fir-status="${idx}" class="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white">
          <option value="Preliminary Inquiry" ${fir.status === "Preliminary Inquiry" ? "selected" : ""}>Preliminary Inquiry</option>
          <option value="FIR Registered" ${fir.status === "FIR Registered" ? "selected" : ""}>FIR Registered</option>
          <option value="Chargesheet Filed" ${fir.status === "Chargesheet Filed" ? "selected" : ""}>Chargesheet Filed</option>
        </select>
      </td>
    </tr>
  `).join("");

  tbody.querySelectorAll("[data-fir-status]").forEach((sel) => {
    sel.addEventListener("change", (e) => {
      const idx = Number(sel.getAttribute("data-fir-status"));
      APP_STATE.policeFirs[idx].status = e.target.value;
      logAudit(APP_STATE.user?.name || "Police Officer", `Updated ${APP_STATE.policeFirs[idx].firNo} status to "${e.target.value}"`);
      pushNotification("FIR Status Updated", `${APP_STATE.policeFirs[idx].firNo} is now "${e.target.value}".`);
      apiRequest("/api/police/firs", {
        method: "PATCH",
        body: JSON.stringify({
          firNo: APP_STATE.policeFirs[idx].firNo,
          status: e.target.value,
          actor: APP_STATE.user?.name || "Police Officer"
        })
      }, "police").catch(() => {});
      renderFirTable();
      showToast(`${APP_STATE.policeFirs[idx].firNo} updated to "${e.target.value}"`, "success");
    });
  });
}

function renderBnsReference() {
  const listEl = document.getElementById("bns-ref-list");
  const filtered = BNS_REFERENCE_LIST.filter(
    (item) =>
      !bnsSearchQuery ||
      item.section.toLowerCase().includes(bnsSearchQuery) ||
      item.offense.toLowerCase().includes(bnsSearchQuery)
  );

  listEl.innerHTML = filtered.map((item) => {
    const doneCount = item.checklist.filter((_, idx) => bnsCheckedState[`${item.section}-${idx}`]).length;
    return `
    <div class="p-4 rounded-xl border border-slate-300 bg-white shadow-sm space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="font-mono text-xs font-bold text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded">${item.section}</span>
        <div class="flex gap-1.5 text-[11px] font-bold">
          <span class="px-2 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-800">${doneCount}/${item.checklist.length} Done</span>
          <span class="px-2 py-0.5 rounded bg-slate-200 text-slate-900">${item.cognizable}</span>
          <span class="px-2 py-0.5 rounded ${item.bailable === "Bailable" ? "bg-emerald-100 text-emerald-900 border border-emerald-300" : "bg-rose-100 text-rose-900 border border-rose-300"}">${item.bailable}</span>
        </div>
      </div>
      <p class="text-sm font-bold text-slate-900">${item.offense}</p>
      <div class="space-y-1.5 pt-1">
        ${item.checklist.map((chk, idx) => {
          const key = `${item.section}-${idx}`;
          const checked = !!bnsCheckedState[key];
          return `
          <label class="flex items-start gap-2 text-xs ${checked ? "text-emerald-800 line-through" : "text-slate-700"} cursor-pointer">
            <input type="checkbox" data-bns-chk="${key}" ${checked ? "checked" : ""} class="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500">
            <span>${chk}</span>
          </label>
        `;
        }).join("")}
      </div>
    </div>
  `;
  }).join("");

  listEl.querySelectorAll("[data-bns-chk]").forEach((chk) => {
    chk.addEventListener("change", (e) => {
      bnsCheckedState[chk.getAttribute("data-bns-chk")] = e.target.checked;
      renderBnsReference();
    });
  });
}

function renderNoticeLog() {
  const logEl = document.getElementById("police-notice-log");
  const countEl = document.getElementById("police-notices-count");
  if (countEl) countEl.textContent = APP_STATE.noticeLog.length;

  logEl.innerHTML = APP_STATE.noticeLog.map((n) => `
    <div class="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <div class="flex items-center gap-2">
          <span class="font-mono text-xs font-bold text-slate-900">${n.id}</span>
          <span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">${n.section}</span>
        </div>
        <p class="text-sm font-semibold text-slate-900 mt-1">${n.recipient} • <span class="font-mono text-xs text-slate-500">${n.firNo}</span></p>
        <p class="text-xs text-slate-500">Advocate: ${n.advocate} • ${n.dateIssued}</p>
      </div>
      <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 self-start sm:self-center shrink-0">${n.status}</span>
    </div>
  `).join("");
}

function openRegisterFirModal() {
  const modal = openModal({
    title: "Register FIR / Zero-FIR (BNSS Sec. 173)",
    subtitle: "Log a new case and optionally link a Bar Council advocate or DLSA Duty Counsel",
    bodyHtml: `
      <form id="reg-fir-form" class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">FIR / Zero-FIR Number</label>
            <input id="fir-no" type="text" required value="FIR-${Math.floor(200 + Math.random() * 799)}/2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono">
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Initial Stage</label>
            <select id="fir-stage" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
              <option value="FIR Registered">FIR Registered</option>
              <option value="Preliminary Inquiry">Preliminary Inquiry</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Complainant Name</label>
          <input id="fir-complainant" type="text" required placeholder="e.g., Meera Krishnan" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Offense & BNS Section</label>
          <input id="fir-offense" type="text" required placeholder="e.g., Cyber Fraud — BNS Sec. 318(4)" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Linked Advocate / Duty Counsel</label>
          <input id="fir-advocate" type="text" value="DLSA Duty Counsel (Pending)" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
        </div>
        <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition">
          Register FIR in Tracker
        </button>
      </form>
    `
  });

  document.getElementById("reg-fir-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const firNo = document.getElementById("fir-no").value.trim();
    const complainant = document.getElementById("fir-complainant").value.trim();
    const offense = document.getElementById("fir-offense").value.trim();
    const status = document.getElementById("fir-stage").value;
    const advocateLinked = document.getElementById("fir-advocate").value.trim() || "Unassigned";

    const newFir = {
      firNo,
      station: APP_STATE.user?.location || "Indiranagar PS, Bengaluru",
      complainant,
      offense,
      io: APP_STATE.user?.name || "Inspector Rajeshwari K.",
      advocateLinked,
      status
    };
    APP_STATE.policeFirs.unshift(newFir);
    logAudit(APP_STATE.user?.name || "Police Officer", `Registered ${firNo} (${offense}) for ${complainant}`);
    pushNotification("New FIR Registered", `${firNo} logged (${status}).`);
    apiRequest("/api/police/firs", {
      method: "POST",
      body: JSON.stringify({ ...newFir, actor: APP_STATE.user?.name || "Police Officer" })
    }, "police").catch(() => {});
    renderFirTable();
    modal.close();
    showToast(`${firNo} registered in Digital Tracker`, "success");
  });
}

function openIssueNoticeModal() {
  const modal = openModal({
    title: "Issue Digital BNSS Appearance Notice",
    subtitle: "Logged with Bar Council Advocate Verification",
    bodyHtml: `
      <form id="issue-notice-form" class="space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">FIR / Case Reference</label>
          <select id="notice-fir" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm">
            ${APP_STATE.policeFirs.map((f) => `<option value="${f.firNo}">${f.firNo} (${f.complainant})</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Recipient Name & Role</label>
          <input id="notice-recipient" type="text" required placeholder="e.g., Suresh K. (Accused)" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">BNSS Section</label>
          <select id="notice-section" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm">
            <option value="BNSS Sec. 35(3)">BNSS Sec. 35(3) — Notice of Appearance</option>
            <option value="BNSS Sec. 179">BNSS Sec. 179 — Witness Examination</option>
            <option value="BNSS Sec. 94">BNSS Sec. 94 — Summons to Produce Document</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Verified Advocate (Optional)</label>
          <input id="notice-advocate" type="text" placeholder="e.g., Adv. Kavya Deshmukh (KAR/1234/2022)" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm">
        </div>
        <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition">
          Dispatch Digital Notice
        </button>
      </form>
    `
  });

  document.getElementById("issue-notice-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const newNotice = {
      id: `NTC-${Math.floor(883 + Math.random() * 100)}`,
      recipient: document.getElementById("notice-recipient").value,
      firNo: document.getElementById("notice-fir").value,
      section: document.getElementById("notice-section").value,
      advocate: document.getElementById("notice-advocate").value || "Self / Pending Counsel",
      dateIssued: "Just now",
      status: "Served Digitally"
    };
    APP_STATE.noticeLog.unshift(newNotice);
    logAudit(APP_STATE.user?.name || "Police Officer", `Dispatched digital ${document.getElementById("notice-section").value} notice for ${document.getElementById("notice-fir").value}`);
    pushNotification("Digital Notice Issued", `${document.getElementById("notice-section").value} notice sent for ${document.getElementById("notice-fir").value}.`);
    apiRequest("/api/police/notices", {
      method: "POST",
      body: JSON.stringify({ ...newNotice, actor: APP_STATE.user?.name || "Police Officer" })
    }, "police").catch(() => {});
    renderNoticeLog();
    modal.close();
    showToast("Digital BNSS Notice issued and logged", "success");
  });
}
