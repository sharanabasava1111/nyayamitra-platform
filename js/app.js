/**
 * NyayaMitra — Main Application Entry & View Router
 */
import { APP_STATE, showToast, openModal, updateNotificationBadge, apiRequest, hydrateFromBackend, getRoleSession, setRoleSession, clearRoleSession } from "./state.js";
import { setLanguage, applyTranslations, t } from "./i18n.js";
import { initAuth, selectAuthRole } from "./auth.js";
import { renderClientPortal } from "./client.js";
import { renderLawyerPortal } from "./lawyer.js";
import { renderPolicePortal } from "./police.js";
import { initChatbot } from "./chatbot.js";

function switchView(viewName) {
  if (viewName !== "auth") {
    const session = getRoleSession(viewName);
    if (!session || !session.token) {
      selectAuthRole(viewName);
      const roleLabels = { client: "Citizen Portal", lawyer: "Advocate Workspace", police: "Police Portal" };
      showToast(`🔒 Security Gate: Sign in to unlock ${roleLabels[viewName] || viewName}. Other active portals stay signed in.`, "warning");
      viewName = "auth";
    } else {
      APP_STATE.token = session.token;
      APP_STATE.user = session.user;
    }
  }

  APP_STATE.activeView = viewName;
  localStorage.setItem("nyayamitra_view", viewName);

  const views = ["auth", "client", "lawyer", "police"];
  views.forEach((v) => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.toggle("hidden", v !== viewName);
  });

  // Update top nav active states + isolated lock/unlock badges
  const navLabels = {
    auth: t("navHome"),
    client: `${getRoleSession("client") ? "🔓" : "🔒"} ${t("navClient")}`,
    lawyer: `${getRoleSession("lawyer") ? "🔓" : "🔒"} ${t("navLawyer")}`,
    police: `${getRoleSession("police") ? "🔓" : "🔒"} ${t("navPolice")}`
  };
  document.querySelectorAll("[data-nav-view]").forEach((btn) => {
    const target = btn.getAttribute("data-nav-view");
    if (navLabels[target]) btn.textContent = navLabels[target];
    if (target === viewName) {
      btn.classList.add("bg-amber-500", "text-slate-950", "shadow-md");
      btn.classList.remove("text-slate-200", "hover:bg-white/15", "hover:text-white");
    } else {
      btn.classList.remove("bg-amber-500", "text-slate-950", "shadow-md");
      btn.classList.add("text-slate-200", "hover:bg-white/15", "hover:text-white");
    }
  });

  // Update user badge in navbar
  const userPill = document.getElementById("nav-user-pill");
  const signOutBtn = document.getElementById("nav-signout-btn");
  if (APP_STATE.user && viewName !== "auth") {
    userPill.classList.remove("hidden");
    userPill.textContent = `${APP_STATE.user.name} (${APP_STATE.user.badge})`;
    signOutBtn.textContent = `Lock ${viewName === "lawyer" ? "Advocate" : viewName === "police" ? "Police" : "Citizen"}`;
  } else {
    userPill.classList.add("hidden");
    signOutBtn.textContent = t("navSignIn");
  }

  // Render active dashboard
  if (viewName === "client") renderClientPortal();
  if (viewName === "lawyer") renderLawyerPortal();
  if (viewName === "police") renderPolicePortal();

  applyTranslations();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("DOMContentLoaded", async () => {
  // Hydrate live database state & validate each isolated portal session
  await hydrateFromBackend();
  for (const role of ["client", "lawyer", "police"]) {
    const sess = getRoleSession(role);
    if (sess?.token) {
      try {
        const me = await apiRequest("/api/auth/me", {}, role);
        if (me.user && me.user.role === role) {
          setRoleSession(role, sess.token, me.user);
        } else {
          clearRoleSession(role);
        }
      } catch {
        clearRoleSession(role);
      }
    }
  }
  // Language switcher buttons
  document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lang = btn.getAttribute("data-lang-btn");
      setLanguage(lang);
      // Re-render current portal so dynamic strings update immediately
      if (APP_STATE.activeView === "client") renderClientPortal();
      if (APP_STATE.activeView === "lawyer") renderLawyerPortal();
      if (APP_STATE.activeView === "police") renderPolicePortal();
      applyTranslations();
    });
  });

  // Top nav view links — switch without signing out other portals
  document.querySelectorAll("[data-nav-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-nav-view");
      switchView(target);
    });
  });

  // Lock current portal button (does NOT sign out other 2 portals)
  document.getElementById("nav-signout-btn").addEventListener("click", async () => {
    const current = APP_STATE.activeView;
    if (current !== "auth") {
      try {
        await apiRequest("/api/auth/logout", { method: "POST" }, current);
      } catch {
        // Ignore network errors on logout
      }
      clearRoleSession(current);
      showToast(`Locked ${current.toUpperCase()} portal (other active portals stay signed in)`, "info");
    }
    switchView("auth");
  });

  // Initialize Auth Portal
  initAuth((role, userObj) => {
    setRoleSession(role, APP_STATE.token, userObj);
    switchView(role);
  });

  // Notifications Modal
  const notifBtn = document.getElementById("nav-notif-btn");
  if (notifBtn) {
    notifBtn.addEventListener("click", openNotificationsModal);
  }

  // Security & Audit Log Modal
  const auditBtn = document.getElementById("nav-audit-btn");
  if (auditBtn) {
    auditBtn.addEventListener("click", openAuditLogModal);
  }

  // Initialize Enquiry Chatbot
  initChatbot();

  // Initial render
  updateNotificationBadge();
  applyTranslations();
  switchView(APP_STATE.activeView || "auth");
});

function openNotificationsModal() {
  const renderList = () => {
    if (APP_STATE.notifications.length === 0) {
      return `<p class="text-sm text-slate-500 text-center py-6">No notifications yet.</p>`;
    }
    return APP_STATE.notifications.map((n) => `
      <div class="p-3.5 rounded-xl border ${n.unread ? "bg-amber-50/60 border-amber-200" : "bg-white border-slate-200"} flex items-start justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            ${n.unread ? `<span class="w-2 h-2 rounded-full bg-amber-600 shrink-0"></span>` : ""}
            <p class="text-sm font-bold text-slate-900">${n.title}</p>
          </div>
          <p class="text-xs text-slate-600 mt-1 leading-relaxed">${n.desc}</p>
        </div>
        <span class="text-[11px] text-slate-400 whitespace-nowrap shrink-0">${n.time}</span>
      </div>
    `).join("");
  };

  const modal = openModal({
    title: "Notifications & Case Alerts",
    subtitle: "Live updates across Citizen, Advocate, and Police portals",
    bodyHtml: `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">${APP_STATE.notifications.filter((n) => n.unread).length} unread alert(s)</span>
          <button id="mark-all-read-btn" class="text-xs font-bold text-amber-700 hover:text-amber-800 transition">Mark all as read</button>
        </div>
        <div id="notif-modal-list" class="space-y-2.5">${renderList()}</div>
      </div>
    `
  });

  document.getElementById("mark-all-read-btn").addEventListener("click", () => {
    APP_STATE.notifications.forEach((n) => { n.unread = false; });
    updateNotificationBadge();
    document.getElementById("notif-modal-list").innerHTML = renderList();
    apiRequest("/api/notifications/read-all", { method: "POST" }).catch(() => {});
    showToast("All notifications marked as read", "info");
  });
}

function openAuditLogModal() {
  openModal({
    title: "Security & Immutable Audit Trail",
    subtitle: "AES-256 Encrypted Vault • Every access, verification, and escrow action is logged",
    maxWidth: "max-w-2xl",
    bodyHtml: `
      <div class="space-y-4">
        <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs text-emerald-900">
          <span><strong>Confidentiality Guarantee:</strong> Zero third-party data sharing. Only your assigned Bar Council advocate can access shared Vault files.</span>
          <span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold shrink-0">Active</span>
        </div>
        <div class="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
          ${APP_STATE.auditLogs.map((log) => `
            <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p class="font-bold text-slate-900">${log.action}</p>
                <p class="text-slate-500 mt-0.5">Actor: <span class="font-medium text-slate-700">${log.actor}</span></p>
              </div>
              <span class="font-mono text-[11px] text-slate-500 shrink-0">${log.time}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `
  });
}
