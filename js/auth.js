/**
 * NyayaMitra — Authentication & Role Portal Controller (Advocate, Client, Police)
 * Connected to SQLite backend (/api/auth/login, /api/auth/register, /api/auth/demo).
 */
import { APP_STATE, apiRequest, hydrateFromBackend, openModal, setRoleSession, showToast } from "./state.js";
import { t } from "./i18n.js";

let activeRoleTab = "client"; // 'client' | 'lawyer' | 'police'
let authMode = "login"; // 'login' | 'register'
let renderFormFn = null;

export function selectAuthRole(role) {
  if (role === "lawyer" || role === "police" || role === "client") {
    activeRoleTab = role;
    if (renderFormFn) renderFormFn();
  }
}

const LOGIN_DEFAULTS = {
  lawyer: {
    identifier: "kavya.deshmukh@barcouncil.in",
    barId: "KAR/1234/2022",
    password: "Advocate@123"
  },
  police: {
    identifier: "sho.indiranagar@ksp.gov.in",
    stationCode: "KA-BLR-IND-04",
    password: "Police@123"
  },
  client: {
    identifier: "+91 98450 11223",
    password: "Citizen@123"
  }
};

export function initAuth(onAuthSuccess) {
  const tabBtns = document.querySelectorAll("[data-auth-role]");
  const modeBtns = document.querySelectorAll("[data-auth-mode]");
  const authForm = document.getElementById("auth-form");

  function renderAuthForm() {
    tabBtns.forEach((btn) => {
      const r = btn.getAttribute("data-auth-role");
      const isActive = r === activeRoleTab;
      if (isActive) {
        btn.classList.add("bg-slate-900", "text-white", "shadow-sm", "border-slate-900");
        btn.classList.remove("bg-white", "text-slate-600", "hover:bg-slate-50", "border-slate-200");
      } else {
        btn.classList.remove("bg-slate-900", "text-white", "shadow-sm", "border-slate-900");
        btn.classList.add("bg-white", "text-slate-600", "hover:bg-slate-50", "border-slate-200");
      }
    });

    modeBtns.forEach((btn) => {
      const m = btn.getAttribute("data-auth-mode");
      if (m === authMode) {
        btn.classList.add("text-slate-900", "border-b-2", "border-amber-600", "font-semibold");
        btn.classList.remove("text-slate-500");
      } else {
        btn.classList.remove("text-slate-900", "border-b-2", "border-amber-600", "font-semibold");
        btn.classList.add("text-slate-500");
      }
    });

    const fieldsContainer = document.getElementById("auth-dynamic-fields");
    const submitBtn = document.getElementById("auth-submit-btn");
    const isReg = authMode === "register";
    const def = LOGIN_DEFAULTS[activeRoleTab];

    const nameField = isReg ? `
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1.5" data-i18n="labelFullName">${t("labelFullName")}</label>
        <input type="text" id="auth-fullname" required placeholder="e.g., Arjun Hegde" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
      </div>
    ` : "";

    const errorBanner = `<div id="auth-error-msg" class="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold"></div>`;

    if (activeRoleTab === "lawyer") {
      fieldsContainer.innerHTML = `
        ${errorBanner}
        ${nameField}
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5" data-i18n="labelEmailMobile">${t("labelEmailMobile")}</label>
          <input type="text" id="auth-identifier" required value="${isReg ? "" : def.identifier}" placeholder="advocate@barcouncil.in" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
        </div>
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-semibold text-slate-700" data-i18n="labelBarId">${t("labelBarId")}</label>
            <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
              <span data-i18n="verifyCredentialsBadge">${t("verifyCredentialsBadge")}</span>
            </span>
          </div>
          <input type="text" id="auth-bar-id" required placeholder="KAR/1234/2022" value="${isReg ? "" : def.barId}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
        </div>
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-semibold text-slate-700" data-i18n="labelPassword">${t("labelPassword")}</label>
            <button type="button" data-forgot-role="${activeRoleTab}" class="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline">Forgot Password?</button>
          </div>
          <input type="password" id="auth-password" required value="${isReg ? "" : def.password}" placeholder="Minimum 4 characters" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
        </div>
      `;
      submitBtn.textContent = isReg ? t("btnRegister") : t("btnLoginLawyer");
    } else if (activeRoleTab === "police") {
      fieldsContainer.innerHTML = `
        ${errorBanner}
        ${nameField}
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5" data-i18n="labelStationEmail">${t("labelStationEmail")}</label>
          <input type="text" id="auth-identifier" required value="${isReg ? "" : def.identifier}" placeholder="sho.station@ksp.gov.in" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5" data-i18n="labelStationCode">${t("labelStationCode")}</label>
          <input type="text" id="auth-station-code" required placeholder="KA-BLR-IND-04" value="${isReg ? "" : def.stationCode}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
        </div>
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-semibold text-slate-700" data-i18n="labelPassword">${t("labelPassword")}</label>
            <button type="button" data-forgot-role="${activeRoleTab}" class="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline">Forgot Password?</button>
          </div>
          <input type="password" id="auth-password" required value="${isReg ? "" : def.password}" placeholder="Minimum 4 characters" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
        </div>
      `;
      submitBtn.textContent = isReg ? t("btnRegister") : t("btnLoginPolice");
    } else {
      fieldsContainer.innerHTML = `
        ${errorBanner}
        ${nameField}
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5" data-i18n="labelClientContact">${t("labelClientContact")}</label>
          <input type="text" id="auth-identifier" required value="${isReg ? "" : def.identifier}" placeholder="+91 98450 11223 or email" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
        </div>
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-semibold text-slate-700" data-i18n="labelPassword">${t("labelPassword")}</label>
            <button type="button" data-forgot-role="${activeRoleTab}" class="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline">Forgot Password?</button>
          </div>
          <input type="password" id="auth-password" required value="${isReg ? "" : def.password}" placeholder="Minimum 4 characters" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 bg-white">
        </div>
      `;
      submitBtn.textContent = isReg ? t("btnRegister") : t("btnLoginClient");
    }

    fieldsContainer.querySelectorAll("[data-forgot-role]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const role = btn.getAttribute("data-forgot-role");
        const identifierVal = document.getElementById("auth-identifier")?.value.trim() || "";
        openForgotPasswordModal(role, identifierVal);
      });
    });
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeRoleTab = btn.getAttribute("data-auth-role");
      renderAuthForm();
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      authMode = btn.getAttribute("data-auth-mode");
      renderAuthForm();
    });
  });

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("auth-error-msg");
    const submitBtn = document.getElementById("auth-submit-btn");
    if (errEl) errEl.classList.add("hidden");

    const payload = {
      role: activeRoleTab,
      name: document.getElementById("auth-fullname")?.value.trim() || "",
      identifier: document.getElementById("auth-identifier")?.value.trim() || "",
      password: document.getElementById("auth-password")?.value || "",
      barId: document.getElementById("auth-bar-id")?.value.trim().toUpperCase() || "",
      stationCode: document.getElementById("auth-station-code")?.value.trim().toUpperCase() || ""
    };

    submitBtn.disabled = true;
    const origText = submitBtn.textContent;
    submitBtn.textContent = authMode === "register" ? "Creating Account..." : "Signing In...";

    try {
      const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const data = await apiRequest(endpoint, { method: "POST", body: JSON.stringify(payload) });
      setRoleSession(activeRoleTab, data.token, data.user);
      await hydrateFromBackend();
      showToast(`Unlocked ${activeRoleTab.toUpperCase()} portal as ${data.user.name}`, "success");
      onAuthSuccess(activeRoleTab, data.user);
    } catch (err) {
      if (errEl) {
        errEl.textContent = err.message || "Authentication failed.";
        errEl.classList.remove("hidden");
      }
      showToast(err.message || "Authentication failed", "danger");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  // Quick Demo buttons backed by DB session
  document.querySelectorAll("[data-demo-login]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const role = btn.getAttribute("data-demo-login");
      try {
        const data = await apiRequest("/api/auth/demo", {
          method: "POST",
          body: JSON.stringify({ role })
        });
        setRoleSession(role, data.token, data.user);
        await hydrateFromBackend();
        showToast(`Unlocked ${role.toUpperCase()} portal as ${data.user.name}`, "success");
        onAuthSuccess(role, data.user);
      } catch (err) {
        showToast(err.message || "Demo sign-in failed", "danger");
      }
    });
  });

  renderFormFn = renderAuthForm;
  renderAuthForm();
}

function openForgotPasswordModal(role, defaultIdentifier = "") {
  const roleLabels = { lawyer: "Advocate Workspace", police: "Police Portal", client: "Citizen Portal" };
  const supportPhone = "8660028514";

  const modal = openModal({
    title: `Reset Password — ${roleLabels[role] || role}`,
    subtitle: `Request a reset code or contact Support Desk: +91 ${supportPhone}`,
    bodyHtml: `
      <div class="space-y-4">
        <div id="fp-error" class="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold"></div>

        <!-- Step 1: Request Reset Code / Contact 8660028514 -->
        <form id="forgot-pwd-step1" class="space-y-3.5">
          <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
            <strong>Support Verification (+91 ${supportPhone}):</strong> Enter your registered email/mobile to generate a reset code, or contact support directly.
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Registered Email / Mobile</label>
            <input id="fp-identifier" type="text" required value="${defaultIdentifier}" placeholder="Enter email or mobile number" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
          </div>
          <button type="submit" class="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-sm">
            Generate Reset Code &amp; Proceed
          </button>
          <div class="grid grid-cols-3 gap-2 pt-1">
            <button type="button" id="fp-wa-btn" class="py-2 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition">WhatsApp</button>
            <a href="tel:+91${supportPhone}" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition text-center">Call +91 ${supportPhone}</a>
            <a href="sms:+91${supportPhone}" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition text-center">SMS Support</a>
          </div>
        </form>

        <!-- Step 2: Enter Code & Set New Password -->
        <form id="forgot-pwd-step2" class="hidden space-y-3.5">
          <div id="fp-code-banner" class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950"></div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">6-Digit Reset Code</label>
            <input id="fp-code" type="text" required placeholder="Enter 6-digit code" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono bg-white">
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
            <input id="fp-new-pwd" type="password" required minlength="4" placeholder="Minimum 4 characters" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password</label>
            <input id="fp-confirm-pwd" type="password" required minlength="4" placeholder="Re-enter new password" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
          </div>
          <button type="submit" class="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-sm">
            Update &amp; Save New Password
          </button>
        </form>
      </div>
    `
  });

  const errBox = document.getElementById("fp-error");
  const step1 = document.getElementById("forgot-pwd-step1");
  const step2 = document.getElementById("forgot-pwd-step2");

  document.getElementById("fp-wa-btn").addEventListener("click", () => {
    const idVal = document.getElementById("fp-identifier").value.trim();
    const msg = encodeURIComponent(
      `Hello NyayaMitra Support, I need a password reset for ${roleLabels[role]} (Account: ${idVal}).`
    );
    window.open(`https://wa.me/91${supportPhone}?text=${msg}`, "_blank");
  });

  step1.addEventListener("submit", async (e) => {
    e.preventDefault();
    errBox.classList.add("hidden");
    const idVal = document.getElementById("fp-identifier").value.trim();
    try {
      const res = await apiRequest("/api/auth/forgot", {
        method: "POST",
        body: JSON.stringify({ role, identifier: idVal })
      });
      step1.classList.add("hidden");
      step2.classList.remove("hidden");
      document.getElementById("fp-code").value = res.resetCode || "";
      document.getElementById("fp-code-banner").innerHTML =
        `<strong>Reset Code Ready:</strong> Your verification code is <strong class="font-mono">${res.resetCode}</strong> (Support desk: +91 ${supportPhone}). Enter your new password below.`;
    } catch (err) {
      errBox.textContent = err.message || "Could not find account.";
      errBox.classList.remove("hidden");
    }
  });

  step2.addEventListener("submit", async (e) => {
    e.preventDefault();
    errBox.classList.add("hidden");
    const idVal = document.getElementById("fp-identifier").value.trim();
    const code = document.getElementById("fp-code").value.trim();
    const newPassword = document.getElementById("fp-new-pwd").value;
    const confirmPassword = document.getElementById("fp-confirm-pwd").value;

    if (newPassword !== confirmPassword) {
      errBox.textContent = "Passwords do not match.";
      errBox.classList.remove("hidden");
      return;
    }

    try {
      await apiRequest("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ role, identifier: idVal, code, newPassword })
      });
      const mainPwdInput = document.getElementById("auth-password");
      if (mainPwdInput) mainPwdInput.value = newPassword;
      showToast("Password updated successfully! You can now sign in.", "success");
      modal.close();
    } catch (err) {
      errBox.textContent = err.message || "Failed to reset password.";
      errBox.classList.remove("hidden");
    }
  });
}
