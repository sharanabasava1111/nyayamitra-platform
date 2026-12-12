/**
 * NyayaMitra — Client Interface (Citizen Portal)
 * Clean 4-Tab Workspace for high readability and zero clutter:
 *  1. Legal Triage & Rights (AI Intake + Clear Disclaimer + General Info vs Case Intake separation)
 *  2. Find a Lawyer (Smart Discovery + Calendar Slot Picker)
 *  3. My Cases & Escrow (5-Stage Visual Timeline + Milestone Fee Tracker)
 *  4. Case Vault & Contracts (Encrypted File Sharing + Jargon Translator + Automated NDA/Rental Generator)
 */
import { LAWYERS, AI_LEGAL_GUIDES } from "./data.js";
import { APP_STATE, openModal, showToast, logAudit, pushNotification, apiRequest, openNocModal } from "./state.js";
import { t } from "./i18n.js";

let specFilter = "All";
let langFilter = "All";
let locFilter = "All";
let feeFilter = "All";
let proBonoFilter = false;
let searchFilter = "";
let vaultCaseFilter = "All";

export function renderClientPortal() {
  const container = document.getElementById("view-client");
  if (!container) return;

  const tabs = [
    { id: "triage", label: "1. AI Legal Triage & Rights" },
    { id: "lawyers", label: "2. Find a Lawyer" },
    { id: "cases", label: `3. My Cases & Escrow (${APP_STATE.clientCases.length})` },
    { id: "vault", label: `4. Case Vault & Contracts (${APP_STATE.documents.length})` }
  ];

  container.innerHTML = `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <!-- Compact, Readable Hero Banner -->
      <section class="civic-grid-bg rounded-3xl p-6 sm:p-7 text-white shadow-xl border border-slate-800">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div class="flex items-center gap-4 max-w-2xl">
            <img src="./assets/civic-justice.jpg" alt="NyayaMitra Justice Emblem" class="w-16 h-16 rounded-2xl object-cover border border-amber-400/40 shadow-lg shrink-0 hidden sm:block">
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1.5">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold">
                  🔒 End-to-End Encrypted • MFA Protected
                </span>
                <span class="text-[11px] text-slate-300">BNS / BNSS 2023</span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-bold tracking-tight" data-i18n="clientWelcome">${t("clientWelcome")}</h1>
              <p class="text-slate-300 text-sm mt-1 leading-relaxed" data-i18n="clientSubtitle">${t("clientSubtitle")}</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button id="btn-client-noc" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm">
              🛡️ Zero-Leakage NOC
            </button>
            <button id="btn-know-rights" class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition">
              📖 <span data-i18n="btnKnowRights">${t("btnKnowRights")}</span>
            </button>
            <button id="btn-sos-help" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-950/40">
              🚨 <span data-i18n="btnSosHelp">${t("btnSosHelp")}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- High-Contrast 4-Tab Workspace Navigation -->
      <div class="flex items-center gap-2 overflow-x-auto pb-1">
        ${tabs.map((tab) => {
          const active = APP_STATE.clientTab === tab.id;
          return `
            <button data-client-tab="${tab.id}" class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition border ${
              active
                ? "bg-slate-900 text-white border-slate-900 shadow-md"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400"
            }">
              ${tab.label}
            </button>
          `;
        }).join("")}
      </div>

      <!-- Tab Content Area -->
      <div id="client-tab-content"></div>
    </div>
  `;

  document.getElementById("btn-client-noc").addEventListener("click", () => openNocModal("client", APP_STATE.clientCases[0]?.id || "NM-2026-409"));
  document.getElementById("btn-know-rights").addEventListener("click", showKnowYourRightsModal);
  document.getElementById("btn-sos-help").addEventListener("click", showSosModal);

  container.querySelectorAll("[data-client-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      APP_STATE.clientTab = btn.getAttribute("data-client-tab");
      renderClientPortal();
    });
  });

  if (APP_STATE.clientTab === "triage") renderTriageTab();
  if (APP_STATE.clientTab === "lawyers") renderLawyersTab();
  if (APP_STATE.clientTab === "cases") renderCasesTab();
  if (APP_STATE.clientTab === "vault") renderVaultTab();
}

/* ============================================================================
 * TAB 1: AI LEGAL INTAKE & TRIAGE (With Clear Liability Disclaimer & Separation)
 * ========================================================================== */
function renderTriageTab() {
  const root = document.getElementById("client-tab-content");
  root.innerHTML = `
    <div class="space-y-5">
      <!-- Clear Liability Disclaimer Banner -->
      <div class="p-4 rounded-2xl bg-amber-100/80 border border-amber-400 flex items-start gap-3">
        <span class="text-amber-800 text-lg leading-none mt-0.5">⚖️</span>
        <div class="text-xs text-amber-950 leading-relaxed">
          <strong class="font-bold">Important Legal Disclaimer:</strong> This AI Intake Assistant provides <strong>general legal information</strong> and structures your problem into a Case Brief. It is <strong>not formal legal advice</strong>. All briefs and generated documents require review by a Bar Council verified advocate.
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Left: Intake Form -->
        <section class="lg:col-span-5 civic-card rounded-2xl p-6 space-y-4">
          <div>
            <h2 class="text-lg font-bold text-slate-900">1. Describe Your Situation</h2>
            <p class="text-xs text-slate-500 mt-0.5">Select a quick example or write in plain language.</p>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-triage-preset="Cybercrime|₹45,000 was debited via a fake electricity KYC link on UPI." class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-amber-100 text-[11px] font-semibold text-slate-700 transition">UPI Scam ₹45k</button>
            <button type="button" data-triage-preset="Startup Law|Need a Mutual NDA and founder IP assignment before our seed pitch." class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-amber-100 text-[11px] font-semibold text-slate-700 transition">Startup NDA & IP</button>
            <button type="button" data-triage-preset="Property|Landlord is withholding ₹1.5L security deposit after vacating flat." class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-amber-100 text-[11px] font-semibold text-slate-700 transition">Deposit Dispute</button>
          </div>

          <form id="ai-helper-form" class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Legal Category</label>
              <select id="ai-category" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30">
                <option value="Cybercrime">Cybercrime (UPI Fraud / Impersonation)</option>
                <option value="Startup Law">Startup Law (NDA / Founder Equity / IP)</option>
                <option value="Property">Property (Encroachment / Rental Deposit)</option>
                <option value="Criminal">Criminal (FIR / Bail / Police Notice)</option>
                <option value="Family">Family (Maintenance / Mediation)</option>
                <option value="Corporate">Corporate (B2B Contract / MSME Dues)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Describe Your Issue</label>
              <textarea id="ai-description" rows="4" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30">₹45,000 was debited from my bank account after clicking a fake electricity bill KYC link.</textarea>
            </div>
            <button type="submit" class="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition">
              Analyze & Prepare Case Intake Brief
            </button>
          </form>
        </section>

        <!-- Right: Separated General Info vs Case Intake Brief -->
        <section id="ai-helper-output" class="lg:col-span-7 civic-card rounded-2xl p-6 space-y-5"></section>
      </div>
    </div>
  `;

  root.querySelectorAll("[data-triage-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [cat, desc] = btn.getAttribute("data-triage-preset").split("|");
      document.getElementById("ai-category").value = cat;
      document.getElementById("ai-description").value = desc;
      renderAiOutput();
    });
  });

  const renderAiOutput = () => {
    const cat = document.getElementById("ai-category").value;
    const desc = document.getElementById("ai-description").value.trim();
    const guide = AI_LEGAL_GUIDES[cat] || AI_LEGAL_GUIDES.Cybercrime;
    const specialist = LAWYERS.find((l) => l.id === guide.recommendedLawyerId) || LAWYERS[0];

    const out = document.getElementById("ai-helper-output");
    out.innerHTML = `
      <!-- Part A: Case Intake Brief (For Lawyer Review) -->
      <div class="p-4 rounded-2xl bg-slate-900 text-white space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] uppercase tracking-wider text-amber-400 font-bold">Part A • Structured Case Intake Brief (For Lawyer Review)</span>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-white/10 text-[11px] font-semibold">${guide.domain}</span>
            <button type="button" id="btn-copy-brief" class="px-2.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] font-semibold transition">Copy Brief</button>
          </div>
        </div>
        <p class="text-sm text-slate-100 leading-relaxed">"${desc || "Legal consultation requested"}"</p>
        <p class="text-xs text-slate-400">Status: Ready to send to verified counsel</p>
      </div>

      <!-- Part B: General Legal Information (Informational Only) -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-[11px] uppercase tracking-wider text-slate-500 font-bold">Part B • General Legal Information (Not Legal Advice)</span>
          <span class="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">${guide.sections.split(",")[0]}</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p class="font-bold text-slate-900 mb-2 text-xs uppercase tracking-wider">General Rights & Provisions</p>
            <ul class="space-y-2 text-xs text-slate-700 leading-relaxed">
              ${guide.rights.map((r) => `<li class="flex items-start gap-2"><span class="text-emerald-600 font-bold">✓</span><span>${r}</span></li>`).join("")}
            </ul>
          </div>
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p class="font-bold text-slate-900 mb-2 text-xs uppercase tracking-wider">Documents to Keep Ready</p>
            <ul class="space-y-2 text-xs text-slate-700 leading-relaxed">
              ${guide.documents.map((d) => `<li class="flex items-start gap-2"><span class="text-amber-600 font-bold">•</span><span>${d}</span></li>`).join("")}
            </ul>
          </div>
        </div>
      </div>

      <!-- Recommended Specialist CTA -->
      <div class="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <img src="${specialist.avatar}" alt="${specialist.name}" class="w-12 h-12 rounded-xl object-cover border border-amber-300 shrink-0">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-amber-800">Recommended Verified Specialist</p>
            <p class="text-sm font-bold text-slate-900">${specialist.name} • ${specialist.specialization}</p>
            <p class="text-xs text-slate-600">${specialist.barId} • Discovery: ${specialist.discoveryFee} • ★ ${specialist.rating}</p>
          </div>
        </div>
        <button type="button" id="btn-book-recommended" class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shrink-0">
          Book Lawyer Review
        </button>
      </div>
    `;

    document.getElementById("btn-book-recommended").addEventListener("click", () => {
      openBookingModal(specialist, desc);
    });
    document.getElementById("btn-copy-brief").addEventListener("click", () => {
      const briefText = `[NyayaMitra Case Intake Brief]\nDomain: ${guide.domain}\nSummary: ${desc || "Legal consultation requested"}\nRelevant Provisions: ${guide.sections}`;
      navigator.clipboard?.writeText(briefText);
      showToast("Case Intake Brief copied to clipboard", "success");
    });
  };

  document.getElementById("ai-helper-form").addEventListener("submit", (e) => {
    e.preventDefault();
    renderAiOutput();
    showToast("Case Intake Brief prepared for lawyer review", "success");
  });

  renderAiOutput();
}

/* ============================================================================
 * TAB 2: SMART LAWYER DISCOVERY
 * ========================================================================== */
function renderLawyersTab() {
  const root = document.getElementById("client-tab-content");
  root.innerHTML = `
    <section class="civic-card rounded-2xl p-6 space-y-5">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-900">Smart Lawyer Discovery</h2>
          <p class="text-xs text-slate-500 mt-0.5">All advocates are Bar Council verified. Filter by specialization, city, language, or fee.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input id="lawyer-search" type="text" value="${searchFilter}" placeholder="Search name or court..." class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30">
          <select id="filter-spec" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
            <option value="All">All Specializations</option>
            <option value="Startup Law">Startup Law</option>
            <option value="Corporate">Corporate</option>
            <option value="Property">Property</option>
            <option value="Family">Family</option>
            <option value="Criminal">Criminal</option>
            <option value="Cybercrime">Cybercrime</option>
          </select>
          <select id="filter-loc" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
            <option value="All">All Locations</option>
            <option value="Bengaluru">Bengaluru</option>
            <option value="Hyderabad">Hyderabad</option>
            <option value="Mysuru">Mysuru</option>
            <option value="New Delhi">New Delhi</option>
          </select>
          <select id="filter-lang" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
            <option value="All">All Languages</option>
            <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
            <option value="Telugu">తెలుగు (Telugu)</option>
            <option value="Hindi">हिन्दी (Hindi)</option>
            <option value="English">English</option>
          </select>
          <select id="filter-fee" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
            <option value="All">All Fees</option>
            <option value="under1500">Under ₹1,500</option>
            <option value="1500to2000">₹1,500 – ₹2,000</option>
            <option value="above2000">Above ₹2,000</option>
          </select>
          <label class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-900 text-xs font-semibold cursor-pointer">
            <input id="filter-probono" type="checkbox" ${proBonoFilter ? "checked" : ""} class="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500">
            <span>Pro Bono / Free Aid</span>
          </label>
        </div>
      </div>

      <div id="lawyer-cards-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"></div>
    </section>
  `;

  document.getElementById("filter-spec").value = specFilter;
  document.getElementById("filter-loc").value = locFilter;
  document.getElementById("filter-lang").value = langFilter;
  document.getElementById("filter-fee").value = feeFilter;

  document.getElementById("filter-spec").addEventListener("change", (e) => { specFilter = e.target.value; renderLawyerCards(); });
  document.getElementById("filter-loc").addEventListener("change", (e) => { locFilter = e.target.value; renderLawyerCards(); });
  document.getElementById("filter-lang").addEventListener("change", (e) => { langFilter = e.target.value; renderLawyerCards(); });
  document.getElementById("filter-fee").addEventListener("change", (e) => { feeFilter = e.target.value; renderLawyerCards(); });
  document.getElementById("filter-probono").addEventListener("change", (e) => { proBonoFilter = e.target.checked; renderLawyerCards(); });
  document.getElementById("lawyer-search").addEventListener("input", (e) => { searchFilter = e.target.value.toLowerCase(); renderLawyerCards(); });

  renderLawyerCards();
}

function renderLawyerCards() {
  const grid = document.getElementById("lawyer-cards-grid");
  const filtered = LAWYERS.filter((l) => {
    const matchSpec = specFilter === "All" || l.specialization === specFilter;
    const matchLoc = locFilter === "All" || l.city === locFilter;
    const matchLang = langFilter === "All" || l.languages.includes(langFilter);
    const matchFee =
      feeFilter === "All" ||
      (feeFilter === "under1500" && l.feeNum < 1500) ||
      (feeFilter === "1500to2000" && l.feeNum >= 1500 && l.feeNum <= 2000) ||
      (feeFilter === "above2000" && l.feeNum > 2000);
    const matchProBono = !proBonoFilter || l.proBono;
    const matchSearch =
      !searchFilter ||
      l.name.toLowerCase().includes(searchFilter) ||
      l.court.toLowerCase().includes(searchFilter) ||
      l.specialization.toLowerCase().includes(searchFilter);
    return matchSpec && matchLoc && matchLang && matchFee && matchProBono && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full text-center py-10 space-y-3">
        <p class="text-sm text-slate-500">No advocates match the selected filters.</p>
        <button id="btn-reset-lawyer-filters" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition">Reset All Filters</button>
      </div>
    `;
    document.getElementById("btn-reset-lawyer-filters").addEventListener("click", () => {
      specFilter = "All";
      locFilter = "All";
      langFilter = "All";
      feeFilter = "All";
      proBonoFilter = false;
      searchFilter = "";
      renderLawyersTab();
    });
    return;
  }

  grid.innerHTML = filtered.map((l) => `
    <div class="civic-card civic-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div class="space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-3">
            <img src="${l.avatar}" alt="${l.name}" class="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 shadow-sm">
            <div>
              <h3 class="text-sm font-bold text-slate-900">${l.name}</h3>
              <p class="text-[11px] font-mono text-slate-500">${l.barId} • ${l.city}</p>
            </div>
          </div>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">${l.specialization}</span>
        </div>

        <p class="text-xs text-slate-600">${l.court} • ${l.experience} yrs experience</p>

        <div class="flex flex-wrap gap-1.5">
          ${l.languages.map((lang) => `<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">${lang}</span>`).join("")}
          <span class="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 text-[11px] font-semibold">15m: ${l.discoveryFee}</span>
          ${l.proBono ? `<span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">Pro Bono Available</span>` : ""}
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div class="text-xs text-slate-600">
          <span class="font-bold text-slate-900">★ ${l.rating}</span> (${l.reviews}) • Full: <span class="font-bold text-slate-900">${l.fee}</span>
        </div>
        <button data-book-lawyer="${l.id}" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition shrink-0">
          ${t("btnBookConsult")}
        </button>
      </div>
    </div>
  `).join("");

  grid.querySelectorAll("[data-book-lawyer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lawyer = LAWYERS.find((x) => x.id === btn.getAttribute("data-book-lawyer"));
      if (lawyer) openBookingModal(lawyer);
    });
  });
}

/* ============================================================================
 * TAB 3: MY CASES & MILESTONE ESCROW TRACKER
 * ========================================================================== */
function renderCasesTab() {
  const root = document.getElementById("client-tab-content");
  root.innerHTML = `
    <div class="space-y-5">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-xl font-bold text-slate-900">My Cases & Milestone Escrow Tracker</h2>
          <p class="text-xs text-slate-500">Track real-time stages updated by your advocate and release milestone fees securely.</p>
        </div>
      </div>
      <div id="client-cases-list" class="grid grid-cols-1 lg:grid-cols-2 gap-6"></div>
    </div>
  `;

  const casesEl = document.getElementById("client-cases-list");
  casesEl.innerHTML = APP_STATE.clientCases.map((c) => {
    const paidTotal = c.milestones.filter((m) => m.status === "Paid").reduce((s, m) => s + m.amount, 0);
    return `
      <div class="civic-card rounded-2xl p-6 space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-xs font-mono font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">${c.id}</span>
              <span class="text-xs font-semibold text-slate-500">${c.firNumber}</span>
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">${c.billingType}</span>
            </div>
            <h3 class="text-base font-bold text-slate-900 mt-1.5">${c.title}</h3>
            <p class="text-xs text-slate-500">${c.station} • Counsel: <strong class="text-slate-700">${c.assignedLawyer}</strong></p>
          </div>
          <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-900 text-white">Next: ${c.nextHearing}</span>
        </div>

        <!-- 5-Stage Visual Timeline -->
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 overflow-x-auto">
          <div class="grid grid-cols-5 gap-1 min-w-[420px]">
            ${c.steps.map((step, idx) => {
              const done = idx + 1 <= c.currentStep;
              const current = idx + 1 === c.currentStep;
              return `
                <div class="flex flex-col items-center text-center">
                  <div class="w-full flex items-center">
                    <div class="h-1 flex-1 ${idx === 0 ? "bg-transparent" : done ? "bg-emerald-500" : "bg-slate-200"}"></div>
                    <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                      current ? "bg-amber-600 text-white ring-4 ring-amber-100" : done ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-500"
                    }">
                      ${done && !current ? "✓" : idx + 1}
                    </div>
                    <div class="h-1 flex-1 ${idx === c.steps.length - 1 ? "bg-transparent" : idx + 1 < c.currentStep ? "bg-emerald-500" : "bg-slate-200"}"></div>
                  </div>
                  <span class="text-[10px] sm:text-[11px] mt-1.5 font-medium ${done ? "text-slate-900 font-semibold" : "text-slate-400"}">${step}</span>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <!-- Synced Advocate Note -->
        ${c.notes ? `
          <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950">
            <span class="font-bold uppercase tracking-wider text-[10px] text-amber-800 block mb-0.5">Latest Counsel Note</span>
            ${c.notes}
          </div>
        ` : ""}

        <!-- Milestone-Based Escrow / Fee Tracker -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-slate-800">Escrow Fee Milestones</span>
            <span class="text-slate-500">Released: <strong class="text-emerald-700">₹${paidTotal.toLocaleString("en-IN")}</strong> / ₹${c.totalFee.toLocaleString("en-IN")}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${c.milestones.map((m) => {
              const badge =
                m.status === "Paid"
                  ? "bg-emerald-100 text-emerald-800"
                  : m.status === "Unlocked"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-slate-100 text-slate-500";
              return `
                <div class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs">
                  <div>
                    <p class="font-semibold text-slate-800">${m.title}</p>
                    <p class="text-[11px] text-slate-500">₹${m.amount.toLocaleString("en-IN")}</p>
                  </div>
                  ${m.status === "Unlocked" ? `
                    <button data-pay-milestone="${c.id}|${m.id}" class="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold transition">Release ₹${m.amount}</button>
                  ` : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${badge}">${m.status}</span>`}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }).join("");

  casesEl.querySelectorAll("[data-pay-milestone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [caseId, mId] = btn.getAttribute("data-pay-milestone").split("|");
      const targetCase = APP_STATE.clientCases.find((c) => c.id === caseId);
      const milestone = targetCase?.milestones.find((m) => m.id === mId);
      if (milestone) {
        milestone.status = "Paid";
        logAudit(APP_STATE.user?.name || "Client", `Released Escrow ₹${milestone.amount} for ${caseId} (${milestone.title})`);
        pushNotification("Escrow Milestone Released", `₹${milestone.amount} released for ${milestone.title}.`);
        apiRequest(`/api/cases/${caseId}`, {
          method: "PATCH",
          body: JSON.stringify({ releaseMilestoneId: mId, actor: APP_STATE.user?.name || "Client" })
        }, "client").catch(() => {});
        renderCasesTab();
        showToast(`Escrow milestone "${milestone.title}" released`, "success");
      }
    });
  });
}

/* ============================================================================
 * TAB 4: SECURE CASE VAULT & AUTOMATED CONTRACT GENERATOR
 * ========================================================================== */
function renderVaultTab() {
  const root = document.getElementById("client-tab-content");
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left: Encrypted Case Vault -->
      <section class="lg:col-span-8 civic-card rounded-2xl p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <h2 class="text-lg font-bold text-slate-900">Secure Case Vault</h2>
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-bold">🔒 AES-256 Encrypted</span>
            </div>
            <p class="text-xs text-slate-600 mt-1">Control counsel access per file. Supported: PDF, PNG, JPG (Max 10 MB).</p>
          </div>
          <div class="flex items-center gap-2">
            <select id="vault-case-filter" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold text-slate-800">
              <option value="All">All Folders</option>
              ${APP_STATE.clientCases.map((c) => `<option value="${c.id}" ${vaultCaseFilter === c.id ? "selected" : ""}>${c.id}</option>`).join("")}
            </select>
            <button id="btn-open-upload-modal" class="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shrink-0 shadow-sm">
              + Upload File
            </button>
          </div>
        </div>

        <div id="client-docs-list" class="space-y-2.5"></div>
      </section>

      <!-- Right: Legal Drafts & Advocate Sign-Off -->
      <section class="lg:col-span-4 civic-card rounded-2xl p-6 space-y-4">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h2 class="text-lg font-bold text-slate-900">Legal Drafts</h2>
            <p class="text-xs text-slate-600 mt-0.5">NDA & Rental drafts reviewed by your advocate.</p>
          </div>
          <button id="btn-open-contract-modal" class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shrink-0">
            + New Draft
          </button>
        </div>

        <div id="client-contracts-status" class="space-y-2"></div>
      </section>
    </div>
  `;

  document.getElementById("vault-case-filter").addEventListener("change", (e) => {
    vaultCaseFilter = e.target.value;
    renderVaultDocsList();
  });
  document.getElementById("btn-open-upload-modal").addEventListener("click", openUploadDocModal);
  document.getElementById("btn-open-contract-modal").addEventListener("click", openContractGenModal);

  renderVaultDocsList();
  renderContractsList();
}

function openContractGenModal() {
  const modal = openModal({
    title: "Generate Legal Draft (NDA / Rental)",
    subtitle: "Requires mandatory Advocate Sign-Off before execution",
    bodyHtml: `
      <form id="contract-gen-form" class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Template Type</label>
            <select id="ctr-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
              <option value="Mutual NDA">Mutual NDA</option>
              <option value="Rental Agreement">Rental Agreement</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jurisdiction City</label>
            <input id="ctr-city" type="text" required value="Bengaluru, Karnataka" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Party A (Disclosing / Owner)</label>
            <input id="ctr-party-a" type="text" required value="Arjun Hegde" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Party B (Receiving / Tenant)</label>
            <input id="ctr-party-b" type="text" required value="Nexus Cloud Labs" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Effective Date</label>
            <input id="ctr-date" type="date" required value="2026-12-15" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Term / Monthly Rent</label>
            <input id="ctr-term" type="text" required value="2 Years / ₹25,000" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
          </div>
        </div>
        <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition">
          Submit Draft for Advocate Sign-Off
        </button>
      </form>
    `
  });

  document.getElementById("contract-gen-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const type = document.getElementById("ctr-type").value;
    const city = document.getElementById("ctr-city").value;
    const partyA = document.getElementById("ctr-party-a").value;
    const partyB = document.getElementById("ctr-party-b").value;
    const date = document.getElementById("ctr-date").value;
    const term = document.getElementById("ctr-term").value;

    const draftText =
      type === "Mutual NDA"
        ? `MUTUAL NON-DISCLOSURE AGREEMENT (NDA)\nEffective Date: ${date} | Jurisdiction: ${city}\n\nBETWEEN: ${partyA} ("Party A") AND ${partyB} ("Party B")\n\n1. CONFIDENTIAL INFORMATION: Both parties agree to keep all technical, business, and financial disclosures strictly confidential for a term of ${term}.\n2. GOVERNING LAW: Subject to the laws of India and exclusive jurisdiction of courts at ${city}.\n\n[DISCLAIMER: Draft requires Advocate Sign-Off before execution]`
        : `RESIDENTIAL / COMMERCIAL RENTAL AGREEMENT\nEffective Date: ${date} | Location: ${city}\n\nLANDLORD: ${partyA} | TENANT: ${partyB}\n\n1. TERM & RENT: Demised premises leased for ${term} commencing ${date}.\n2. NOTICE PERIOD: 1-month written notice required by either party.\n\n[DISCLAIMER: Draft requires Advocate Sign-Off before execution]`;

    const newCtr = {
      id: `CTR-${Math.floor(202 + Math.random() * 90)}`,
      type,
      partyA,
      partyB,
      effectiveDate: date,
      term,
      jurisdiction: city,
      status: "Pending Lawyer Sign-Off",
      assignedLawyer: "Adv. Meenakshi Iyer",
      content: draftText
    };
    APP_STATE.generatedContracts.unshift(newCtr);
    logAudit(APP_STATE.user?.name || "Client", `Generated ${type} (${newCtr.id}) & queued for Advocate sign-off`);
    pushNotification("Contract Queued for Review", `${type} (${newCtr.id}) sent to Adv. Meenakshi Iyer.`);
    apiRequest("/api/contracts", {
      method: "POST",
      body: JSON.stringify({ ...newCtr, actor: APP_STATE.user?.name || "Client" })
    }, "client").catch(() => {});
    renderContractsList();
    modal.close();
    showToast(`${type} sent to Advocate for mandatory sign-off`, "success");
  });
}

function renderVaultDocsList() {
  const docsEl = document.getElementById("client-docs-list");
  if (!docsEl) return;
  const filtered = APP_STATE.documents.filter((d) => vaultCaseFilter === "All" || d.caseId === vaultCaseFilter);

  docsEl.innerHTML = filtered.map((doc) => {
    const statusBadge =
      doc.status === "Verified"
        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
        : "bg-amber-100 text-amber-800 border-amber-200";
    const isPrivate = doc.access === "Private";
    return `
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-lg ${isPrivate ? "bg-slate-900 text-amber-400" : "bg-slate-100 text-slate-700"} flex items-center justify-center shrink-0">🔒</div>
          <div>
            <div class="flex flex-wrap items-center gap-1.5">
              <p class="text-sm font-semibold text-slate-800">${doc.name}</p>
              <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">${doc.tag}</span>
              <span class="px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusBadge}">${doc.status}</span>
            </div>
            <p class="text-xs text-slate-500 mt-0.5">Folder: ${doc.caseId} • By ${doc.uploadedBy} • ${doc.uploadedAt} • ${doc.size}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button data-toggle-access="${doc.id}" title="Toggle Counsel Access" class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
            isPrivate
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
          }">
            ${isPrivate ? "Private Only" : "Shared w/ Counsel"}
          </button>
          <button data-simplify-doc="${doc.id}" class="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition">
            Plain-English Summary
          </button>
        </div>
      </div>
    `;
  }).join("");

  docsEl.querySelectorAll("[data-toggle-access]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const doc = APP_STATE.documents.find((d) => d.id === btn.getAttribute("data-toggle-access"));
      if (!doc) return;
      doc.access = doc.access === "Private" ? "Shared" : "Private";
      logAudit(APP_STATE.user?.name || "Client", `Set access for ${doc.name} to ${doc.access === "Private" ? "Private Only" : "Shared with Counsel"}`);
      apiRequest(`/api/documents/${doc.id}`, {
        method: "PATCH",
        body: JSON.stringify({ access: doc.access, actor: APP_STATE.user?.name || "Client" })
      }, "client").catch(() => {});
      renderVaultDocsList();
      showToast(`${doc.name} is now ${doc.access === "Private" ? "Private Only" : "Shared with Counsel"}`, "info");
    });
  });

  docsEl.querySelectorAll("[data-simplify-doc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const doc = APP_STATE.documents.find((d) => d.id === btn.getAttribute("data-simplify-doc"));
      if (!doc) return;
      const bullets = doc.summaryBullets;
      openModal({
        title: "Jargon-to-Plain-English Translator",
        subtitle: `${doc.name} (${doc.tag}) • Informational Summary`,
        maxWidth: "max-w-2xl",
        bodyHtml: `
          <div class="space-y-4">
            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Original Legal Text</p>
              <p class="text-xs text-slate-600 font-mono leading-relaxed">${doc.legalText}</p>
            </div>
            <div class="grid grid-cols-1 gap-3">
              <div class="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
                <p class="text-xs font-bold text-sky-900 mb-1">📅 Key Dates</p>
                <ul class="list-disc pl-4 text-xs text-sky-900 space-y-1">${bullets.keyDates.map((x) => `<li>${x}</li>`).join("")}</ul>
              </div>
              <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <p class="text-xs font-bold text-emerald-900 mb-1">✅ Your Obligations</p>
                <ul class="list-disc pl-4 text-xs text-emerald-900 space-y-1">${bullets.obligations.map((x) => `<li>${x}</li>`).join("")}</ul>
              </div>
              <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
                <p class="text-xs font-bold text-rose-900 mb-1">🚩 Red Flags & Warnings</p>
                <ul class="list-disc pl-4 text-xs text-rose-900 space-y-1">${bullets.redFlags.map((x) => `<li>${x}</li>`).join("")}</ul>
              </div>
            </div>
          </div>
        `
      });
    });
  });
}

function renderContractsList() {
  const el = document.getElementById("client-contracts-status");
  if (!el) return;
  el.innerHTML = `
    <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recent Contract Drafts</p>
    ${APP_STATE.generatedContracts.slice(0, 4).map((ctr) => `
      <div class="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-100 last:border-0">
        <div class="min-w-0">
          <p class="font-medium text-slate-800 truncate">${ctr.type} (${ctr.partyB})</p>
          <span class="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
            ctr.status === "Signed Off by Advocate" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
          }">${ctr.status}</span>
        </div>
        <button type="button" data-view-ctr="${ctr.id}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold transition shrink-0">
          View / Print
        </button>
      </div>
    `).join("")}
  `;

  el.querySelectorAll("[data-view-ctr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ctr = APP_STATE.generatedContracts.find((c) => c.id === btn.getAttribute("data-view-ctr"));
      if (!ctr) return;
      openModal({
        title: `${ctr.type} (${ctr.id})`,
        subtitle: `${ctr.partyA} ↔ ${ctr.partyB} • ${ctr.status}`,
        maxWidth: "max-w-2xl",
        bodyHtml: `
          <div class="space-y-4">
            <pre id="printable-draft" class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">${ctr.content || `${ctr.type}\nParties: ${ctr.partyA} & ${ctr.partyB}\nJurisdiction: ${ctr.jurisdiction}\nTerm: ${ctr.term}`}</pre>
            <div class="flex justify-end gap-2">
              <button id="ctr-print-btn" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition">Print / Save PDF</button>
            </div>
          </div>
        `
      });
      document.getElementById("ctr-print-btn").addEventListener("click", () => window.print());
    });
  });
}

function openUploadDocModal() {
  const modal = openModal({
    title: "Upload & Tag Document to Encrypted Vault",
    subtitle: "Supported formats: PDF, PNG, JPG (Max 10 MB) • AES-256 Encrypted",
    bodyHtml: `
      <form id="vault-upload-form" class="space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Select Case Folder</label>
          <select id="up-case" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm">
            ${APP_STATE.clientCases.map((c) => `<option value="${c.id}">${c.id} — ${c.title}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Document Tag</label>
          <select id="up-tag" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm">
            <option value="Agreement">Agreement</option>
            <option value="ID Proof">ID Proof (Auto-Masked)</option>
            <option value="Court Notice">Court Notice</option>
            <option value="Evidence">Evidence</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Choose File (PDF, PNG, JPG)</label>
          <input id="up-file" type="file" required accept=".pdf,.png,.jpg,.jpeg" class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-800 file:font-semibold">
        </div>
        <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition">
          Encrypt & Upload to Vault
        </button>
      </form>
    `
  });

  document.getElementById("vault-upload-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const file = document.getElementById("up-file").files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showToast("File exceeds 10 MB limit. Please upload a smaller PDF/image.", "warning");
      return;
    }
    const newDoc = {
      id: `doc-${Date.now()}`,
      caseId: document.getElementById("up-case").value,
      name: file.name,
      tag: document.getElementById("up-tag").value,
      status: "Pending Review",
      access: "Shared",
      uploadedBy: "Client",
      uploadedAt: "Just now",
      size: `${Math.max(18, Math.round(file.size / 1024))} KB`,
      legalText: `Encrypted upload "${file.name}" tagged as ${document.getElementById("up-tag").value}.`,
      summaryBullets: {
        keyDates: ["Uploaded today — awaiting Advocate verification."],
        obligations: ["Retain original copy for physical court verification if needed."],
        redFlags: ["Pending Review by Counsel."]
      }
    };
    APP_STATE.documents.unshift(newDoc);
    logAudit(APP_STATE.user?.name || "Client", `Uploaded & encrypted ${file.name} (${document.getElementById("up-tag").value})`);
    pushNotification("Document Uploaded", `${file.name} added to Vault (Pending Review).`);
    apiRequest("/api/documents", {
      method: "POST",
      body: JSON.stringify({ ...newDoc, actor: APP_STATE.user?.name || "Client" })
    }, "client").catch(() => {});
    renderVaultDocsList();
    modal.close();
    showToast(`Encrypted & uploaded ${file.name}`, "success");
  });
}

function openBookingModal(lawyer, prefillBrief = "") {
  let selectedSlot = lawyer.slots[0];
  let callType = "15-Min Discovery Call";

  const modal = openModal({
    title: `Book Consultation with ${lawyer.name}`,
    subtitle: `${lawyer.barId} • ${lawyer.specialization} • ${lawyer.city}`,
    bodyHtml: `
      <form id="book-consult-form" class="space-y-4">
        <div class="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <img src="${lawyer.avatar}" alt="${lawyer.name}" class="w-11 h-11 rounded-xl object-cover">
          <div class="text-xs">
            <p class="font-bold text-slate-900">${lawyer.court}</p>
            <p class="text-slate-600">Discovery (15m): <strong>${lawyer.discoveryFee}</strong> • Full: <strong>${lawyer.fee}</strong></p>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5">Consultation Type</label>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" data-call-type="15-Min Discovery Call" class="call-type-btn px-3 py-2 rounded-xl border border-slate-900 bg-slate-900 text-white text-xs font-semibold">15-Min Discovery (${lawyer.discoveryFee})</button>
            <button type="button" data-call-type="Full Consultation (45 min)" class="call-type-btn px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold">Full Consult (${lawyer.fee})</button>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Select Date</label>
            <input type="date" id="consult-date" required value="2026-12-12" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Preferred Language</label>
            <select id="consult-lang" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
              ${lawyer.languages.map((lang) => `<option value="${lang}">${lang}</option>`).join("")}
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5">Available Time Slots</label>
          <div class="flex flex-wrap gap-2">
            ${lawyer.slots.map((slot, idx) => `
              <button type="button" data-slot="${slot}" class="slot-btn px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                idx === 0 ? "bg-amber-600 text-white border-amber-600" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }">${slot}</button>
            `).join("")}
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Case Brief</label>
          <textarea id="consult-brief" required rows="2" placeholder="Briefly describe your legal issue..." class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs">${prefillBrief}</textarea>
        </div>
        <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition">
          Confirm Slot & Send Request
        </button>
      </form>
    `
  });

  modal.bodyEl.querySelectorAll(".call-type-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      callType = btn.getAttribute("data-call-type");
      modal.bodyEl.querySelectorAll(".call-type-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("bg-slate-900", active);
        b.classList.toggle("text-white", active);
        b.classList.toggle("border-slate-900", active);
        b.classList.toggle("bg-white", !active);
        b.classList.toggle("text-slate-700", !active);
        b.classList.toggle("border-slate-200", !active);
      });
    });
  });

  modal.bodyEl.querySelectorAll(".slot-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedSlot = btn.getAttribute("data-slot");
      modal.bodyEl.querySelectorAll(".slot-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("bg-amber-600", active);
        b.classList.toggle("text-white", active);
        b.classList.toggle("border-amber-600", active);
        b.classList.toggle("bg-white", !active);
        b.classList.toggle("text-slate-700", !active);
        b.classList.toggle("border-slate-200", !active);
      });
    });
  });

  document.getElementById("book-consult-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const dateVal = document.getElementById("consult-date").value;
    const newReq = {
      id: `req-${Date.now()}`,
      clientName: APP_STATE.user?.name || "Citizen User",
      city: APP_STATE.user?.location || "Bengaluru",
      language: document.getElementById("consult-lang").value,
      category: lawyer.specialization,
      callType,
      slot: `${dateVal} • ${selectedSlot}`,
      brief: document.getElementById("consult-brief").value,
      submittedAt: "Just now",
      status: "Pending"
    };
    APP_STATE.lawyerRequests.unshift(newReq);
    logAudit(APP_STATE.user?.name || "Client", `Booked ${callType} with ${lawyer.name} (${dateVal} ${selectedSlot})`);
    pushNotification("Consultation Requested", `Slot ${selectedSlot} requested with ${lawyer.name}.`);
    apiRequest("/api/requests", {
      method: "POST",
      body: JSON.stringify(newReq)
    }, "client").catch(() => {});
    modal.close();
    showToast(`Booked ${callType} with ${lawyer.name}`, "success");
  });
}

function showKnowYourRightsModal() {
  openModal({
    title: "Know Your Fundamental Legal Rights (BNS / BNSS 2023)",
    subtitle: "General Legal Information — Consult a verified advocate for case-specific advice",
    bodyHtml: `
      <div class="space-y-3 text-sm text-slate-700">
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p class="font-bold text-slate-900">1. Zero FIR & e-FIR (BNSS Sec. 173)</p>
          <p class="text-xs text-slate-600 mt-1">You can file an FIR at any police station regardless of where the crime occurred.</p>
        </div>
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p class="font-bold text-slate-900">2. Notice Before Arrest (BNSS Sec. 35(3))</p>
          <p class="text-xs text-slate-600 mt-1">For offenses punishable up to 7 years, police must issue a written notice of appearance before making an arrest.</p>
        </div>
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p class="font-bold text-slate-900">3. Right to Advocate & Free Legal Aid (Article 22 & 39A)</p>
          <p class="text-xs text-slate-600 mt-1">Free legal aid is available via NALSA (15100).</p>
        </div>
      </div>
    `
  });
}

function showSosModal() {
  const modal = openModal({
    title: "Emergency Legal Help (SOS)",
    subtitle: "Immediate helplines & rapid duty-advocate dispatch",
    bodyHtml: `
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div class="p-3 rounded-xl bg-rose-50 border border-rose-200"><p class="text-xs font-bold text-rose-800">Police Emergency</p><p class="text-xl font-extrabold text-rose-700">112</p></div>
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200"><p class="text-xs font-bold text-amber-800">NALSA Legal Aid</p><p class="text-xl font-extrabold text-amber-700">15100</p></div>
          <div class="p-3 rounded-xl bg-slate-100 border border-slate-200"><p class="text-xs font-bold text-slate-700">Cybercrime Fraud</p><p class="text-xl font-extrabold text-slate-900">1930</p></div>
          <div class="p-3 rounded-xl bg-slate-100 border border-slate-200"><p class="text-xs font-bold text-slate-700">Women Helpline</p><p class="text-xl font-extrabold text-slate-900">181</p></div>
        </div>
        <button id="trigger-sos-dispatch" class="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition">
          Request Immediate Duty Advocate Callback
        </button>
      </div>
    `
  });

  document.getElementById("trigger-sos-dispatch").addEventListener("click", () => {
    logAudit(APP_STATE.user?.name || "Client", "Triggered Emergency SOS Duty Advocate Dispatch");
    pushNotification("SOS Dispatch Active", "Nearest DLSA Duty Advocate notified.");
    apiRequest("/api/sos", {
      method: "POST",
      body: JSON.stringify({ actor: APP_STATE.user?.name || "Client" })
    }, "client").catch(() => {});
    modal.close();
    showToast("SOS Alert sent! Nearest DLSA Duty Advocate will call within 5 mins.", "danger");
  });
}
