/**
 * NyayaMitra — Lawyer Interface (Advocate Workspace)
 * Syncs live with Client Portal: Timeline stage updates, Document Vault verification,
 * Automated Contract Sign-Off, and Consultation Slot Requests.
 */
import { HEARINGS_CAUSE_LIST } from "./data.js";
import { APP_STATE, openModal, showToast, logAudit, pushNotification, apiRequest, openNocModal, renderWorkflowTrackerHtml } from "./state.js";
import { t } from "./i18n.js";

let selectedCaseId = null;
let lawyerTab = "requests"; // 'requests' | 'studio' | 'vault'
let secureUnlocked = false;
let secureSecondsLeft = 180;
let secureTimerId = null;
let capturePaused = false;
let captureListenersAttached = false;

function stopSecureTimer() {
  if (secureTimerId) {
    clearInterval(secureTimerId);
    secureTimerId = null;
  }
}

function formatTimer(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function renderLawyerPortal() {
  const container = document.getElementById("view-lawyer");
  if (!container) return;

  if (!selectedCaseId && APP_STATE.lawyerCases.length > 0) {
    selectedCaseId = APP_STATE.lawyerCases[0].id;
  }

  const pendingCount = APP_STATE.lawyerRequests.filter((r) => r.status === "Pending").length;
  const pendingDocs = APP_STATE.documents.filter((d) => d.status !== "Verified" && d.access !== "Private").length;
  const pendingCtrs = APP_STATE.generatedContracts.filter((c) => c.status !== "Signed Off by Advocate").length;

  const tabs = [
    { id: "requests", label: `1. Consultation Requests (${pendingCount} Pending)` },
    { id: "studio", label: `2. Case Studio & Drafting (${APP_STATE.lawyerCases.length})` },
    { id: "vault", label: `3. Vault, Contracts & Hearings (${pendingDocs + pendingCtrs})` }
  ];

  container.innerHTML = `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <!-- Header with Advocate Portrait -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <img src="./assets/advocate-1.jpg" alt="Advocate Profile" class="w-12 h-12 rounded-2xl object-cover border-2 border-amber-400/60 shadow-sm shrink-0">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-2xl font-bold text-slate-900" data-i18n="lawyerWelcome">${t("lawyerWelcome")}</h1>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                ${APP_STATE.user?.barId || "KAR/1234/2022"}
              </span>
            </div>
            <p class="text-sm text-slate-500 mt-0.5" data-i18n="lawyerSubtitle">${t("lawyerSubtitle")}</p>
          </div>
        </div>
        <button id="btn-lawyer-noc" class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-sm shrink-0">
          🛡️ Zero-Leakage NOC Form
        </button>
      </div>

      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="civic-card rounded-2xl p-5 border-l-4 border-l-slate-900">
          <p class="text-xs font-bold text-slate-600" data-i18n="kpiActiveCases">${t("kpiActiveCases")}</p>
          <p class="text-2xl font-extrabold text-slate-900 mt-1">${APP_STATE.lawyerCases.length}</p>
          <p class="text-xs text-emerald-700 font-semibold mt-1">Live Synced with Clients</p>
        </div>
        <div class="civic-card rounded-2xl p-5 border-l-4 border-l-amber-600">
          <p class="text-xs font-bold text-slate-600" data-i18n="kpiPendingRequests">${t("kpiPendingRequests")}</p>
          <p id="kpi-pending-count" class="text-2xl font-extrabold text-amber-700 mt-1">${pendingCount}</p>
          <p class="text-xs text-slate-600 mt-1">Discovery & Full Calls</p>
        </div>
        <div class="civic-card rounded-2xl p-5 border-l-4 border-l-sky-600">
          <p class="text-xs font-bold text-slate-600" data-i18n="kpiUpcomingHearings">${t("kpiUpcomingHearings")}</p>
          <p class="text-2xl font-extrabold text-slate-900 mt-1">${HEARINGS_CAUSE_LIST.length}</p>
          <p class="text-xs text-slate-600 mt-1">Next: 14 Dec 2026</p>
        </div>
        <div class="civic-card rounded-2xl p-5 border-l-4 border-l-emerald-600">
          <p class="text-xs font-bold text-slate-600" data-i18n="kpiProBono">${t("kpiProBono")}</p>
          <p class="text-2xl font-extrabold text-emerald-800 mt-1">18.5 hrs</p>
          <p class="text-xs text-emerald-700 font-semibold mt-1">DLSA Verified</p>
        </div>
      </div>

      <!-- High-Contrast 3-Tab Workspace Navigation -->
      <div class="flex items-center gap-2 overflow-x-auto pb-1">
        ${tabs.map((tab) => {
          const active = lawyerTab === tab.id;
          return `
            <button data-lawyer-tab="${tab.id}" class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition border ${
              active
                ? "bg-slate-900 text-white border-slate-900 shadow-md"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400"
            }">
              ${tab.label}
            </button>
          `;
        }).join("")}
      </div>

      <div id="lawyer-tab-content"></div>
    </div>
  `;

  document.getElementById("btn-lawyer-noc").addEventListener("click", () => openNocModal("lawyer", selectedCaseId || "NM-2026-409"));

  container.querySelectorAll("[data-lawyer-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      lawyerTab = btn.getAttribute("data-lawyer-tab");
      renderLawyerPortal();
    });
  });

  if (lawyerTab === "requests") {
    document.getElementById("lawyer-tab-content").innerHTML = `
      <section class="civic-card rounded-2xl p-6 space-y-4">
        <div>
          <h2 class="text-lg font-bold text-slate-900" data-i18n="requestsTableTitle">${t("requestsTableTitle")}</h2>
          <p class="text-xs text-slate-500" data-i18n="requestsTableSubtitle">${t("requestsTableSubtitle")}</p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th class="py-3 pr-4">Client & City</th>
                <th class="py-3 pr-4">Slot & Call Type</th>
                <th class="py-3 pr-4">AI Triage / Case Brief</th>
                <th class="py-3 pr-4">Status</th>
                <th class="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody id="lawyer-requests-tbody" class="divide-y divide-slate-100 text-sm"></tbody>
          </table>
        </div>
      </section>
    `;
    renderRequestsTable();
  } else if (lawyerTab === "studio") {
    document.getElementById("lawyer-tab-content").innerHTML = `
      <section class="civic-card rounded-2xl p-6 space-y-4">
        <div>
          <h2 class="text-lg font-bold text-slate-900" data-i18n="studioTitle">${t("studioTitle")}</h2>
          <p class="text-xs text-slate-500">Update live client timelines, sync case notes, and generate formatted legal drafts</p>
        </div>
        <div class="flex flex-wrap gap-2" id="studio-case-pills"></div>
        <div id="studio-active-panel" class="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4"></div>
      </section>
    `;
    renderStudio();
  } else {
    document.getElementById("lawyer-tab-content").innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section class="lg:col-span-7 civic-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 class="text-lg font-bold text-slate-900">Vault Verification & Contract Sign-Off</h2>
            <p class="text-xs text-slate-500">Verify shared client uploads and preview/sign off on auto-generated NDAs & Agreements</p>
          </div>
          <div id="lawyer-vault-review" class="space-y-2.5"></div>
          <div id="lawyer-contracts-review" class="pt-4 border-t border-slate-200 space-y-2.5"></div>
        </section>

        <section class="lg:col-span-5 civic-card rounded-2xl p-6 space-y-4">
          <h2 class="text-lg font-bold text-slate-900" data-i18n="calendarTitle">${t("calendarTitle")}</h2>
          <div class="space-y-2.5">
            ${HEARINGS_CAUSE_LIST.map((h) => {
              const badge =
                h.priority === "High"
                  ? "bg-rose-100 text-rose-800 border-rose-200"
                  : h.priority === "Medium"
                  ? "bg-amber-100 text-amber-800 border-amber-200"
                  : "bg-slate-100 text-slate-700 border-slate-200";
              return `
                <div class="p-3.5 rounded-xl border border-slate-200 bg-white flex items-start justify-between gap-3">
                  <div>
                    <p class="text-xs font-bold text-amber-700">${h.date} • ${h.time}</p>
                    <p class="text-sm font-bold text-slate-900 mt-0.5">${h.caseTitle}</p>
                    <p class="text-xs text-slate-500">${h.court} • ${h.purpose}</p>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge} shrink-0">${h.priority}</span>
                </div>
              `;
            }).join("")}
          </div>
        </section>
      </div>
    `;
    renderVaultAndContractsReview();
  }
}

function renderRequestsTable() {
  const tbody = document.getElementById("lawyer-requests-tbody");
  const kpiEl = document.getElementById("kpi-pending-count");
  if (kpiEl) {
    kpiEl.textContent = APP_STATE.lawyerRequests.filter((r) => r.status === "Pending").length;
  }

  tbody.innerHTML = APP_STATE.lawyerRequests.map((req) => {
    const statusBadge =
      req.status === "Accepted"
        ? "bg-emerald-100 text-emerald-800"
        : req.status === "Declined"
        ? "bg-rose-100 text-rose-800"
        : "bg-amber-100 text-amber-800";

    return `
      <tr class="hover:bg-slate-50/80 transition">
        <td class="py-3.5 pr-4 align-top">
          <p class="font-semibold text-slate-900">${req.clientName}</p>
          <p class="text-xs text-slate-500">${req.city} • ${req.language}</p>
        </td>
        <td class="py-3.5 pr-4 align-top">
          <span class="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-semibold">${req.callType || "Consultation"}</span>
          <p class="text-xs font-mono text-amber-700 mt-1">${req.slot || req.submittedAt}</p>
        </td>
        <td class="py-3.5 pr-4 align-top max-w-xs">
          <span class="text-[10px] font-bold uppercase text-slate-400">${req.category}</span>
          <p class="text-xs text-slate-600 leading-relaxed">${req.brief}</p>
        </td>
        <td class="py-3.5 pr-4 align-top">
          <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${statusBadge}">${req.status}</span>
        </td>
        <td class="py-3.5 text-right align-top whitespace-nowrap">
          ${req.status === "Pending" ? `
            <button data-req-action="Accepted" data-req-id="${req.id}" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition mr-1">${t("btnAccept")}</button>
            <button data-req-action="Declined" data-req-id="${req.id}" class="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold transition">${t("btnDecline")}</button>
          ` : `<span class="text-xs text-slate-400">Processed</span>`}
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll("[data-req-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-req-id");
      const action = btn.getAttribute("data-req-action");
      const target = APP_STATE.lawyerRequests.find((r) => r.id === id);
      if (target) {
        target.status = action;
        logAudit(APP_STATE.user?.name || "Advocate", `${action} consultation request from ${target.clientName}`);
        pushNotification(`Consultation ${action}`, `${APP_STATE.user?.name || "Advocate"} ${action.toLowerCase()} your request.`);
        apiRequest(`/api/requests/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: action, actor: APP_STATE.user?.name || "Advocate" })
        }, "lawyer").catch(() => {});
        renderRequestsTable();
        showToast(`Request from ${target.clientName} marked as ${action}`, action === "Accepted" ? "success" : "info");
      }
    });
  });
}

function renderStudio() {
  const pillsEl = document.getElementById("studio-case-pills");
  const panelEl = document.getElementById("studio-active-panel");

  pillsEl.innerHTML = APP_STATE.lawyerCases.map((c) => {
    const active = c.id === selectedCaseId;
    return `
      <button data-select-case="${c.id}" class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
        active
          ? "bg-slate-900 text-white border-slate-900"
          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
      }">
        ${c.id}: ${c.title.split(" —")[0].split(" vs.")[0]}
      </button>
    `;
  }).join("");

  pillsEl.querySelectorAll("[data-select-case]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedCaseId = btn.getAttribute("data-select-case");
      secureUnlocked = false;
      capturePaused = false;
      stopSecureTimer();
      renderStudio();
    });
  });

  const activeCase = APP_STATE.lawyerCases.find((c) => c.id === selectedCaseId);
  if (!activeCase) return;

  const advLabel = `${APP_STATE.user?.name || "Advocate"} • ${APP_STATE.user?.barId || "BAR-VERIFIED"}`;

  panelEl.innerHTML = `
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 class="text-base font-bold text-slate-900">${activeCase.title}</h3>
        <p class="text-xs text-slate-600">${activeCase.court} • <span class="font-mono font-semibold text-amber-800">${activeCase.section}</span></p>
      </div>
      <div class="flex items-center gap-2">
        <label class="text-[11px] font-bold text-slate-500">Stage:</label>
        <select id="lawyer-stage-select" class="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-bold bg-white text-slate-900">
          ${activeCase.steps.map((s, idx) => `<option value="${idx + 1}" ${activeCase.currentStep === idx + 1 ? "selected" : ""}>${idx + 1}. ${s}</option>`).join("")}
        </select>
      </div>
    </div>

    ${renderWorkflowTrackerHtml(activeCase.steps, activeCase.currentStep)}

    <!-- Timed Anti-Capture Secure Case Reader -->
    <div id="secure-case-field" class="secure-no-capture relative rounded-xl border-2 ${secureUnlocked && !capturePaused ? "border-emerald-500 bg-white" : "border-slate-300 bg-slate-100"} p-4 space-y-3 overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-slate-900">🛡️ Confidential Case Notes (Anti-Screenshot &amp; Timed)</span>
          <span id="secure-timer-badge" class="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${
            secureUnlocked ? "bg-amber-100 text-amber-900 border border-amber-300" : "bg-slate-200 text-slate-700"
          }">
            ${secureUnlocked ? `⏱ ${formatTimer(secureSecondsLeft)}` : "🔒 Locked"}
          </span>
        </div>
        <button type="button" id="btn-toggle-secure-view" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${
          secureUnlocked
            ? "bg-rose-600 hover:bg-rose-700 text-white"
            : "bg-slate-900 hover:bg-slate-800 text-white"
        }">
          ${secureUnlocked ? "Lock Now" : "Unlock 3:00 Timed View"}
        </button>
      </div>

      <div class="relative">
        <div class="${(!secureUnlocked || capturePaused) ? "secure-blur" : ""} space-y-2">
          <textarea id="case-note-input" rows="3" ${(!secureUnlocked || capturePaused) ? "disabled" : ""} class="secure-no-capture w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30">${activeCase.notes}</textarea>
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-slate-500">Watermark: ${advLabel} • Copy/Print/Capture Disabled</span>
            <button id="btn-save-case-note" type="button" class="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition">${t("btnSaveNote")}</button>
          </div>
        </div>

        ${(!secureUnlocked || capturePaused) ? `
          <div class="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/65 backdrop-blur-xs rounded-xl p-4 text-center text-white">
            <p class="text-xs font-bold">${capturePaused ? "🛡️ Tab Switch / Capture Tool Detected — Content Paused" : "🔒 Confidential Case Details Locked"}</p>
            <p class="text-[11px] text-slate-200 mt-1">${capturePaused ? "Click Unlock to resume your timed reading session." : "Unlock for a 3-minute timed view to prevent unauthorized leaks."}</p>
          </div>
        ` : ""}
      </div>
    </div>

    <div class="pt-3 border-t border-slate-200">
      <p class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Generate Formatted Draft Template</p>
      <div class="flex flex-wrap gap-2">
        <button data-draft="Bail Application" class="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition">${t("btnGenBail")}</button>
        <button data-draft="Legal Notice" class="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold transition">${t("btnGenNotice")}</button>
        <button data-draft="Vakalatnama" class="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold transition">${t("btnGenVakalat")}</button>
      </div>
    </div>
  `;

  document.getElementById("lawyer-stage-select").addEventListener("change", (e) => {
    const newStep = Number(e.target.value);
    activeCase.currentStep = newStep;
    // Sync with clientCases if same ID exists
    const clientMatch = APP_STATE.clientCases.find((cc) => cc.id === activeCase.id);
    if (clientMatch) {
      clientMatch.currentStep = newStep;
    }
    logAudit(APP_STATE.user?.name || "Advocate", `Updated ${activeCase.id} stage to "${activeCase.steps[newStep - 1]}"`);
    pushNotification("Case Timeline Updated", `${activeCase.id} moved to stage: ${activeCase.steps[newStep - 1]}.`);
    apiRequest(`/api/cases/${activeCase.id}`, {
      method: "PATCH",
      body: JSON.stringify({ currentStep: newStep, actor: APP_STATE.user?.name || "Advocate" })
    }, "lawyer").catch(() => {});
    renderStudio();
    showToast(`Timeline updated to "${activeCase.steps[newStep - 1]}" (synced to Client Portal)`, "success");
  });

  const secureField = document.getElementById("secure-case-field");
  if (secureField) {
    ["contextmenu", "copy", "cut", "dragstart"].forEach((evt) => {
      secureField.addEventListener(evt, (e) => {
        e.preventDefault();
        showToast("Copy & right-click disabled on confidential case notes", "warning");
      });
    });
  }

  document.getElementById("btn-toggle-secure-view").addEventListener("click", () => {
    if (secureUnlocked && !capturePaused) {
      secureUnlocked = false;
      capturePaused = false;
      stopSecureTimer();
      renderStudio();
      showToast("Confidential case view locked", "info");
    } else {
      secureUnlocked = true;
      capturePaused = false;
      secureSecondsLeft = 180;
      stopSecureTimer();
      logAudit(APP_STATE.user?.name || "Advocate", `Unlocked 3:00 timed secure view for ${activeCase.id}`);
      secureTimerId = setInterval(() => {
        secureSecondsLeft -= 1;
        const badge = document.getElementById("secure-timer-badge");
        if (badge) badge.textContent = `⏱ ${formatTimer(Math.max(0, secureSecondsLeft))}`;
        if (secureSecondsLeft <= 0) {
          secureUnlocked = false;
          stopSecureTimer();
          logAudit(APP_STATE.user?.name || "Advocate", `Timed secure view expired & auto-locked for ${activeCase.id}`);
          renderStudio();
          showToast("3:00 timer expired — confidential case view auto-locked", "warning");
        }
      }, 1000);
      renderStudio();
    }
  });

  if (!captureListenersAttached) {
    captureListenersAttached = true;
    const pauseForSecurity = (reason) => {
      if (secureUnlocked && !capturePaused && lawyerTab === "studio") {
        capturePaused = true;
        stopSecureTimer();
        logAudit(APP_STATE.user?.name || "Advocate", `Anti-capture triggered (${reason}) — confidential view paused`);
        renderStudio();
      }
    };
    window.addEventListener("blur", () => pauseForSecurity("window blur / capture tool"));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pauseForSecurity("tab switch");
    });
    window.addEventListener("keydown", (e) => {
      if (!secureUnlocked) return;
      if (e.key === "PrintScreen" || ((e.ctrlKey || e.metaKey) && ["p", "s"].includes(e.key.toLowerCase()))) {
        e.preventDefault();
        pauseForSecurity("screenshot/print shortcut");
        showToast("🛡️ Screenshot/Print blocked on confidential case field", "danger");
      }
    });
  }

  const saveNoteBtn = document.getElementById("btn-save-case-note");
  if (saveNoteBtn) {
    saveNoteBtn.addEventListener("click", () => {
      const newNote = document.getElementById("case-note-input").value;
      activeCase.notes = newNote;
      const clientMatch = APP_STATE.clientCases.find((cc) => cc.id === activeCase.id);
      if (clientMatch) {
        clientMatch.notes = newNote;
      }
      logAudit(APP_STATE.user?.name || "Advocate", `Updated case notes for ${activeCase.id}`);
      pushNotification("Counsel Note Updated", `New strategy note added to ${activeCase.id}.`);
      apiRequest(`/api/cases/${activeCase.id}`, {
        method: "PATCH",
        body: JSON.stringify({ notes: newNote, actor: APP_STATE.user?.name || "Advocate" })
      }, "lawyer").catch(() => {});
      showToast(`Case notes saved & synced for ${activeCase.id}`, "success");
    });
  }

  panelEl.querySelectorAll("[data-draft]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const templateType = btn.getAttribute("data-draft");
      openDraftModal(templateType, activeCase);
    });
  });
}

function renderVaultAndContractsReview() {
  const vaultEl = document.getElementById("lawyer-vault-review");
  const ctrEl = document.getElementById("lawyer-contracts-review");

  vaultEl.innerHTML = APP_STATE.documents.map((doc) => {
    const isVerified = doc.status === "Verified";
    const isPrivate = doc.access === "Private";
    return `
      <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div class="min-w-0">
          <p class="font-semibold text-slate-900 truncate">${doc.name}</p>
          <p class="text-[11px] text-slate-500">${doc.caseId} • ${doc.tag}</p>
        </div>
        ${isPrivate ? `
          <span class="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-600 text-[11px] font-semibold shrink-0">🔒 Private (Client Locked)</span>
        ` : `
          <button data-verify-doc="${doc.id}" class="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition ${
            isVerified ? "bg-emerald-100 text-emerald-800" : "bg-amber-600 hover:bg-amber-500 text-white"
          }">
            ${isVerified ? "✓ Verified" : "Verify Doc"}
          </button>
        `}
      </div>
    `;
  }).join("");

  vaultEl.querySelectorAll("[data-verify-doc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const doc = APP_STATE.documents.find((d) => d.id === btn.getAttribute("data-verify-doc"));
      if (doc && doc.status !== "Verified") {
        doc.status = "Verified";
        logAudit(APP_STATE.user?.name || "Advocate", `Verified document ${doc.name} in Vault`);
        pushNotification("Document Verified", `${doc.name} marked as Verified.`);
        apiRequest(`/api/documents/${doc.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "Verified", actor: APP_STATE.user?.name || "Advocate" })
        }, "lawyer").catch(() => {});
        renderVaultAndContractsReview();
        showToast(`${doc.name} marked as Verified in Case Vault`, "success");
      }
    });
  });

  ctrEl.innerHTML = `
    <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Client Contract Sign-Offs</p>
    ${APP_STATE.generatedContracts.map((ctr) => `
      <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200 text-xs">
        <div class="min-w-0">
          <p class="font-semibold text-slate-900 truncate">${ctr.type} (${ctr.id})</p>
          <p class="text-[11px] text-slate-500">${ctr.partyA} ↔ ${ctr.partyB}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button data-preview-ctr="${ctr.id}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition">Preview</button>
          ${ctr.status === "Signed Off by Advocate" ? `
            <span class="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold">Signed Off</span>
          ` : `
            <button data-signoff-ctr="${ctr.id}" class="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition">Sign Off</button>
          `}
        </div>
      </div>
    `).join("")}
  `;

  ctrEl.querySelectorAll("[data-preview-ctr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ctr = APP_STATE.generatedContracts.find((c) => c.id === btn.getAttribute("data-preview-ctr"));
      if (!ctr) return;
      openModal({
        title: `Contract Review — ${ctr.type} (${ctr.id})`,
        subtitle: `${ctr.partyA} ↔ ${ctr.partyB} • Jurisdiction: ${ctr.jurisdiction}`,
        maxWidth: "max-w-2xl",
        bodyHtml: `
          <pre class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">${ctr.content || `${ctr.type}\nParties: ${ctr.partyA} & ${ctr.partyB}\nEffective Date: ${ctr.effectiveDate}\nTerm: ${ctr.term}`}</pre>
        `
      });
    });
  });

  ctrEl.querySelectorAll("[data-signoff-ctr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ctr = APP_STATE.generatedContracts.find((c) => c.id === btn.getAttribute("data-signoff-ctr"));
      if (ctr) {
        ctr.status = "Signed Off by Advocate";
        logAudit(APP_STATE.user?.name || "Advocate", `Signed off on ${ctr.type} (${ctr.id})`);
        pushNotification("Contract Signed Off", `${ctr.type} (${ctr.id}) approved by Advocate.`);
        apiRequest(`/api/contracts/${ctr.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "Signed Off by Advocate", actor: APP_STATE.user?.name || "Advocate" })
        }, "lawyer").catch(() => {});
        renderVaultAndContractsReview();
        showToast(`${ctr.type} (${ctr.id}) signed off!`, "success");
      }
    });
  });
}

function openDraftModal(templateType, caseObj) {
  const advocateName = APP_STATE.user?.name || "Adv. Kavya Deshmukh";
  const barId = APP_STATE.user?.barId || "KAR/1234/2022";

  const templates = {
    "Bail Application": `IN THE COURT OF ${caseObj.court.toUpperCase()}
CRIMINAL MISC. PETITION NO. _____ / 2026

IN THE MATTER OF:
${caseObj.title}

APPLICATION FOR REGULAR / ANTICIPATORY BAIL UNDER SECTION 480 / 482 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023

MOST RESPECTFULLY SHOWETH:
1. That the Applicant is a law-abiding citizen and has cooperated with the Investigating Officer pursuant to notice under Sec. 35(3) BNSS.
2. That the alleged offences under ${caseObj.section} are triable by Magistrate and custodial interrogation is unwarranted.
3. Notes on Record: ${caseObj.notes}

PRAYER:
It is therefore most respectfully prayed that this Hon'ble Court may be pleased to enlarge the Applicant on bail in the interest of justice.

Date: 11 Dec 2026
                                                (${advocateName})
                                                Advocate for Applicant • ${barId}`,

    "Legal Notice": `REGISTERED POST A.D. / DIGITAL NOTICE
Date: 11 Dec 2026

TO,
The Opposite Party / Respondent
Subject: Statutory Legal Notice regarding ${caseObj.title}

Sir/Madam,
Under instructions from and on behalf of my client, I hereby serve you with this Legal Notice:
1. Reference Matter: ${caseObj.title} (${caseObj.section}).
2. You are hereby called upon to cease and desist from the unlawful acts and settle the legitimate claims within 15 days from receipt of this notice.
3. Failing compliance, my client shall be constrained to initiate appropriate civil and criminal proceedings at your sole risk and cost.

                                                (${advocateName})
                                                Advocate • ${barId}`,

    "Vakalatnama": `VAKALATNAMA
IN THE ${caseObj.court.toUpperCase()}
Case No.: ${caseObj.id} | ${caseObj.title}

I/We, the undersigned party in the above matter, do hereby appoint and retain ${advocateName} (Bar Council Enrollment No. ${barId}) to appear, act, and plead on my/our behalf in the above-mentioned cause.

Executed on this 11th day of December, 2026.

Accepted:                                       Signature of Client:
${advocateName} (${barId})                      _______________________`
  };

  const content = templates[templateType] || "";
  openModal({
    title: `${templateType} — Draft Preview`,
    subtitle: `${caseObj.id} • ${caseObj.court}`,
    maxWidth: "max-w-2xl",
    bodyHtml: `
      <div class="space-y-4">
        <pre id="printable-draft" class="p-5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">${content}</pre>
        <div class="flex items-center justify-end gap-2">
          <button id="copy-draft-btn" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition">Copy Text</button>
          <button id="print-draft-btn" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition">Print / Save PDF</button>
        </div>
      </div>
    `
  });

  document.getElementById("copy-draft-btn").addEventListener("click", () => {
    navigator.clipboard.writeText(content);
    showToast("Draft copied to clipboard", "success");
  });
  document.getElementById("print-draft-btn").addEventListener("click", () => {
    window.print();
  });
}
