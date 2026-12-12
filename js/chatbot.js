/**
 * NyayaMitra — Interactive Legal & Portal Enquiry Chatbot
 * Answers citizen, advocate, and police enquiries via /api/chat with offline fallback.
 */
import { apiRequest } from "./state.js";

const QUICK_CHIPS = [
  "How to file a Zero FIR?",
  "UPI fraud steps?",
  "How does Escrow work?",
  "Pro Bono / Free Legal Aid?",
  "Login credentials?"
];

let isOpen = false;
const messages = [
  {
    sender: "bot",
    text: "Hello! I'm **NyayaMitra Assistant**. Ask me any question about **BNS/BNSS rights**, **Zero-FIR**, **Escrow**, **Vault privacy**, or **how to use the 3 portals**."
  }
];

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatBotText(text) {
  const safe = escapeHtml(text);
  return safe
    .replace(/\*\*(.+?)\*\*/g, "<strong class='font-bold text-slate-900'>$1</strong>")
    .replace(/_(.+?)_/g, "<em class='text-slate-600'>$1</em>")
    .replace(/`(.+?)`/g, "<code class='px-1 py-0.5 rounded bg-slate-200 text-slate-900 font-mono text-[11px]'>$1</code>")
    .replace(/\n/g, "<br>");
}

export function initChatbot() {
  const root = document.getElementById("chatbot-root");
  if (!root) return;

  root.innerHTML = `
    <!-- Floating Chat Drawer -->
    <div id="nm-chat-drawer" class="hidden fixed bottom-20 inset-x-3 sm:inset-x-auto sm:right-5 z-50 sm:w-96 bg-white rounded-2xl border border-slate-300 shadow-2xl overflow-hidden flex flex-col">
      <!-- Header -->
      <div class="bg-[#0B132B] text-white px-4 py-3.5 flex items-center justify-between border-b-2 border-amber-500">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-sm shadow">⚖️</div>
          <div>
            <p class="text-sm font-bold leading-tight">NyayaMitra Enquiry Bot</p>
            <p class="text-[11px] text-amber-300">Clarifies doubts • General Info Only</p>
          </div>
        </div>
        <button id="nm-chat-close" type="button" class="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition" aria-label="Close chat">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>

      <!-- Messages -->
      <div id="nm-chat-messages" class="p-3.5 space-y-2.5 h-60 sm:h-72 overflow-y-auto bg-slate-50 text-xs"></div>

      <!-- Quick Enquiry Chips -->
      <div class="px-3 py-2 bg-white border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto">
        ${QUICK_CHIPS.map((chip) => `
          <button type="button" data-chat-chip="${escapeHtml(chip)}" class="px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-semibold whitespace-nowrap transition">
            ${chip}
          </button>
        `).join("")}
      </div>

      <!-- Input -->
      <form id="nm-chat-form" class="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
        <input id="nm-chat-input" type="text" required placeholder="Ask your enquiry or doubt..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-600">
        <button type="submit" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shrink-0">
          Send
        </button>
      </form>
    </div>

    <!-- Floating Action Button -->
    <button id="nm-chat-fab" type="button" aria-label="Open Enquiry Chatbot" class="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-full bg-[#0B132B] hover:bg-slate-800 text-white border-2 border-amber-500 shadow-xl transition transform hover:scale-105">
      <svg class="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/>
      </svg>
      <span class="text-xs font-bold">Ask Enquiry</span>
    </button>
  `;

  const drawer = document.getElementById("nm-chat-drawer");
  const fab = document.getElementById("nm-chat-fab");
  const closeBtn = document.getElementById("nm-chat-close");
  const form = document.getElementById("nm-chat-form");
  const input = document.getElementById("nm-chat-input");

  const toggle = (open) => {
    isOpen = typeof open === "boolean" ? open : !isOpen;
    drawer.classList.toggle("hidden", !isOpen);
    if (isOpen) {
      renderMessages();
      input.focus();
    }
  };

  fab.addEventListener("click", () => toggle());
  closeBtn.addEventListener("click", () => toggle(false));

  root.querySelectorAll("[data-chat-chip]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sendEnquiry(btn.getAttribute("data-chat-chip"));
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    sendEnquiry(text);
  });

  renderMessages();
}

function renderMessages() {
  const box = document.getElementById("nm-chat-messages");
  if (!box) return;
  box.innerHTML = messages.map((m) => {
    if (m.sender === "user") {
      return `
        <div class="flex justify-end">
          <div class="max-w-[82%] px-3.5 py-2 rounded-2xl rounded-br-sm bg-slate-900 text-white leading-relaxed shadow-sm">
            ${escapeHtml(m.text)}
          </div>
        </div>
      `;
    }
    return `
      <div class="flex justify-start">
        <div class="max-w-[88%] px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white border border-slate-200 text-slate-700 leading-relaxed shadow-sm">
          ${formatBotText(m.text)}
        </div>
      </div>
    `;
  }).join("");
  box.scrollTop = box.scrollHeight;
}

async function sendEnquiry(text) {
  messages.push({ sender: "user", text });
  renderMessages();

  try {
    const data = await apiRequest("/api/chat", {
      method: "POST",
      body: JSON.stringify({ message: text })
    });
    messages.push({ sender: "bot", text: data.reply });
  } catch {
    messages.push({
      sender: "bot",
      text: "Server offline — for urgent help call **112** (Police), **15100** (NALSA Legal Aid), or **1930** (Cybercrime)."
    });
  }
  renderMessages();
}
