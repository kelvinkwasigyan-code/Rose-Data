(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.__askRoseWidgetLoaded) return;
  if (
    window.location.pathname.startsWith("/admin") ||
    document.querySelector(".admin-theme-root")
  ) {
    return;
  }
  window.__askRoseWidgetLoaded = true;

  var BOT_NAME = "Ask Rose";
  var STATUS_IDLE = "Order tracking & 24/7 support";
  var STATUS_TYPING = "Typing...";
  var SUGGESTIONS = [
    "Track my order",
    "Current prices",
    "Delivery speed",
    "How to use Wallet",
    "Contact support",
  ];

  var messages = [];
  var isOpen = false;
  var isStreaming = false;
  var savedBodyStyles = null;
  var savedScrollY = 0;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMessageHtml(text) {
    var escaped = escapeHtml(text);
    // Convert https:// URLs into safe external links
    escaped = escaped.replace(
      /(https:\/\/[^\s<]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer" class="ar-link">$1</a>'
    );
    return escaped.replace(/\n/g, "<br>");
  }

  var style = document.createElement("style");
  style.textContent = [
    "#ask-rose-root{position:fixed;z-index:2147483000;font-family:var(--font-jakarta,system-ui,-apple-system,sans-serif);}",
    "#ask-rose-root *,#ask-rose-root *::before,#ask-rose-root *::after{box-sizing:border-box;}",
    ".ar-launcher{position:fixed;right:16px;bottom:calc(18px + env(safe-area-inset-bottom,0px));width:52px;height:52px;border-radius:9999px;border:1px solid rgba(255,255,255,0.35);background:linear-gradient(135deg,var(--rose-primary,#D64572),var(--rose-deep,#9E2A52));color:#fff;box-shadow:0 10px 26px -6px rgba(158,42,82,0.5);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform 180ms ease,opacity 180ms ease;padding:0;}",
    ".ar-launcher:hover{transform:translateY(-2px) scale(1.03);}",
    ".ar-launcher:active{transform:scale(0.96);}",
    ".ar-launcher:focus-visible,.ar-close:focus-visible,.ar-chip:focus-visible,.ar-send:focus-visible,.ar-input:focus-visible{outline:2px solid var(--rose-primary,#D64572);outline-offset:2px;}",
    ".ar-launcher.ar-hidden{opacity:0;pointer-events:none;transform:scale(0.85);}",
    ".ar-sheet{position:fixed;right:16px;bottom:calc(18px + env(safe-area-inset-bottom,0px));width:min(380px,calc(100vw - 24px));max-height:92svh;height:min(560px,92svh);display:flex;flex-direction:column;border-radius:24px;border:1px solid var(--border-soft,#F3DCE3);background:var(--surface-card,#FFFFFF);color:var(--plum-text,#2E1A22);box-shadow:0 20px 50px -12px rgba(46,26,34,0.28);overflow:hidden;opacity:0;transform:translateY(16px) scale(0.97);pointer-events:none;transition:transform 200ms cubic-bezier(0.22,1,0.36,1),opacity 180ms ease;}",
    ".ar-sheet.ar-open{opacity:1;transform:translateY(0) scale(1);pointer-events:auto;}",
    "@media (max-width:639px){.ar-sheet{right:10px;left:10px;width:auto;bottom:calc(10px + env(safe-area-inset-bottom,0px));height:min(600px,92svh);border-radius:22px;}}",
    "html.dark .ar-sheet{background:var(--surface-card,#1E1118);color:var(--plum-text,#FDF2F6);border-color:var(--border-soft,#3A1F2B);box-shadow:0 20px 50px -12px rgba(0,0,0,0.6);}",
    ".ar-header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--border-soft,#F3DCE3);background:var(--bg-blush,#FFF7F9);flex-shrink:0;}",
    "html.dark .ar-header{background:#170D12;border-bottom-color:#3A1F2B;}",
    ".ar-brand{display:flex;align-items:center;gap:10px;min-width:0;}",
    ".ar-avatar{width:36px;height:36px;border-radius:9999px;background:linear-gradient(135deg,var(--rose-primary,#D64572),var(--rose-deep,#9E2A52));display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;overflow:hidden;border:1px solid rgba(255,255,255,0.35);}",
    ".ar-avatar img{width:100%;height:100%;object-fit:cover;}",
    ".ar-title-wrap{min-width:0;}",
    ".ar-title{font-size:14px;font-weight:700;line-height:1.2;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".ar-status{font-size:12px;font-weight:500;color:var(--rose-muted,#7A5965);margin:2px 0 0;display:flex;align-items:center;gap:6px;}",
    "html.dark .ar-status{color:#CFAAB8;}",
    ".ar-dot{width:7px;height:7px;border-radius:9999px;background:#10B981;flex-shrink:0;}",
    ".ar-close{width:32px;height:32px;border-radius:9999px;border:1px solid var(--border-soft,#F3DCE3);background:var(--surface-card,#FFFFFF);color:var(--rose-muted,#7A5965);display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:18px;line-height:1;flex-shrink:0;}",
    "html.dark .ar-close{background:#25141D;border-color:#3A1F2B;color:#FDF2F6;}",
    ".ar-body{flex:1 1 auto;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:14px;display:flex;flex-direction:column;gap:10px;}",
    ".ar-welcome{background:var(--bg-blush,#FFF7F9);border:1px solid var(--border-soft,#F3DCE3);border-radius:18px;padding:12px 14px;font-size:13px;line-height:1.45;}",
    "html.dark .ar-welcome{background:#25141D;border-color:#3A1F2B;}",
    ".ar-chips{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px;}",
    ".ar-chip{border:1px solid var(--border-soft,#F3DCE3);background:var(--surface-card,#FFFFFF);color:var(--plum-text,#2E1A22);border-radius:9999px;padding:6px 11px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;transition:transform 140ms ease,opacity 140ms ease;}",
    ".ar-chip:hover{transform:translateY(-1px);}",
    "html.dark .ar-chip{background:#1B0E15;border-color:#442333;color:#FDF2F6;}",
    ".ar-msg{max-width:86%;padding:10px 13px;border-radius:18px;font-size:13.5px;line-height:1.45;word-break:break-word;overflow-wrap:anywhere;}",
    ".ar-msg-user{align-self:flex-end;background:linear-gradient(135deg,var(--rose-primary,#D64572),var(--rose-deep,#9E2A52));color:#FFFFFF;border-bottom-right-radius:6px;}",
    ".ar-msg-bot{align-self:flex-start;background:var(--bg-blush,#FFF7F9);border:1px solid var(--border-soft,#F3DCE3);color:var(--plum-text,#2E1A22);border-bottom-left-radius:6px;}",
    "html.dark .ar-msg-bot{background:#26141D;border-color:#3A1F2B;color:#FDF2F6;}",
    ".ar-link{color:var(--rose-primary,#D64572);text-decoration:underline;font-weight:600;}",
    "html.dark .ar-link{color:#F9A8D4;}",
    ".ar-typing{display:inline-flex;align-items:center;gap:4px;padding:4px 2px;}",
    ".ar-typing span{width:6px;height:6px;border-radius:9999px;background:var(--rose-primary,#D64572);opacity:0.45;animation:ar-bounce 1.1s infinite ease-in-out;}",
    ".ar-typing span:nth-child(2){animation-delay:0.15s;}",
    ".ar-typing span:nth-child(3){animation-delay:0.3s;}",
    "@keyframes ar-bounce{0%,80%,100%{transform:translateY(0);opacity:0.4;}40%{transform:translateY(-4px);opacity:1;}}",
    ".ar-footer{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid var(--border-soft,#F3DCE3);background:var(--surface-card,#FFFFFF);flex-shrink:0;}",
    "html.dark .ar-footer{background:#1E1118;border-top-color:#3A1F2B;}",
    ".ar-input{flex:1 1 auto;min-width:0;border:1px solid var(--border-soft,#F3DCE3);background:var(--bg-blush,#FFF7F9);color:var(--plum-text,#2E1A22);border-radius:9999px;padding:9px 14px;font-size:14px;line-height:1.3;}",
    "html.dark .ar-input{background:#150B10;border-color:#3A1F2B;color:#FDF2F6;}",
    ".ar-send{border:none;border-radius:9999px;background:linear-gradient(135deg,var(--rose-primary,#D64572),var(--rose-deep,#9E2A52));color:#FFFFFF;padding:9px 15px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0;transition:opacity 150ms ease,transform 150ms ease;}",
    ".ar-send:disabled{opacity:0.55;cursor:not-allowed;}",
  ].join("\n");
  document.head.appendChild(style);

  var root = document.createElement("div");
  root.id = "ask-rose-root";
  root.innerHTML =
    '<button type="button" class="ar-launcher" aria-label="Open Ask Rose AI Support">' +
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>' +
        '<path d="M8 10h.01"></path><path d="M12 10h.01"></path><path d="M16 10h.01"></path>' +
      "</svg>" +
    "</button>" +
    '<section class="ar-sheet" role="dialog" aria-label="Ask Rose Customer Support" aria-hidden="true">' +
      '<header class="ar-header">' +
        '<div class="ar-brand">' +
          '<div class="ar-avatar"><img src="/rose-logo.png" alt="Ask Rose" onerror="this.style.display=\'none\'"></div>' +
          '<div class="ar-title-wrap">' +
            '<h2 class="ar-title">' + BOT_NAME + "</h2>" +
            '<p class="ar-status"><span class="ar-dot"></span><span class="ar-status-text">' + STATUS_IDLE + "</span></p>" +
          "</div>" +
        "</div>" +
        '<button type="button" class="ar-close" aria-label="Close Ask Rose">&times;</button>' +
      "</header>" +
      '<div class="ar-body" aria-live="polite">' +
        '<div class="ar-welcome">' +
          "<strong>Hi! I'm " + BOT_NAME + ".</strong> Ask me to track your order, check live bundle prices, or view delivery speeds." +
          '<div class="ar-chips">' +
            SUGGESTIONS.map(function (s) {
              return '<button type="button" class="ar-chip">' + escapeHtml(s) + "</button>";
            }).join("") +
          "</div>" +
        "</div>" +
      "</div>" +
      '<form class="ar-footer">' +
        '<input type="text" class="ar-input" placeholder="Ask about orders, prices, support..." maxlength="1000" aria-label="Message Ask Rose" />' +
        '<button type="submit" class="ar-send">Send</button>' +
      "</form>" +
    "</section>";

  document.body.appendChild(root);

  var launcher = root.querySelector(".ar-launcher");
  var sheet = root.querySelector(".ar-sheet");
  var closeBtn = root.querySelector(".ar-close");
  var bodyEl = root.querySelector(".ar-body");
  var statusTextEl = root.querySelector(".ar-status-text");
  var formEl = root.querySelector(".ar-footer");
  var inputEl = root.querySelector(".ar-input");
  var sendBtn = root.querySelector(".ar-send");
  var chips = root.querySelectorAll(".ar-chip");

  function syncSheetViewport() {
    if (!isOpen || window.innerWidth >= 640) {
      sheet.style.height = "";
      sheet.style.maxHeight = "";
      sheet.style.top = "";
      sheet.style.bottom = "";
      return;
    }
    var vv = window.visualViewport;
    if (!vv) return;
    var pad = 8;
    var availH = Math.max(240, Math.floor(vv.height - pad * 2));
    var targetH = Math.min(600, availH);
    var topPos = Math.max(pad, Math.floor(vv.offsetTop + (vv.height - targetH - pad)));
    sheet.style.height = targetH + "px";
    sheet.style.maxHeight = availH + "px";
    sheet.style.top = topPos + "px";
    sheet.style.bottom = "auto";
    scrollToBottom();
  }

  function lockMobileScroll(lock) {
    if (lock && window.innerWidth < 640) {
      if (!savedBodyStyles) {
        savedScrollY = window.scrollY || window.pageYOffset || 0;
        savedBodyStyles = {
          overflow: document.body.style.overflow,
          position: document.body.style.position,
          top: document.body.style.top,
          left: document.body.style.left,
          right: document.body.style.right,
          width: document.body.style.width,
        };
        document.body.style.overflow = "hidden";
        document.body.style.position = "fixed";
        document.body.style.top = "-" + savedScrollY + "px";
        document.body.style.left = "0";
        document.body.style.right = "0";
        document.body.style.width = "100%";
      }
    } else if (!lock && savedBodyStyles) {
      document.body.style.overflow = savedBodyStyles.overflow;
      document.body.style.position = savedBodyStyles.position;
      document.body.style.top = savedBodyStyles.top;
      document.body.style.left = savedBodyStyles.left;
      document.body.style.right = savedBodyStyles.right;
      document.body.style.width = savedBodyStyles.width;
      savedBodyStyles = null;
      window.scrollTo(0, savedScrollY);
    }
  }

  function setOpen(next) {
    isOpen = next;
    sheet.classList.toggle("ar-open", next);
    sheet.setAttribute("aria-hidden", next ? "false" : "true");
    launcher.classList.toggle("ar-hidden", next);
    lockMobileScroll(next);
    syncSheetViewport();
    if (next && window.innerWidth >= 640) {
      setTimeout(function () {
        inputEl.focus();
      }, 120);
    }
  }

  function scrollToBottom() {
    bodyEl.scrollTop = bodyEl.scrollHeight;
  }

  function appendBubble(role, text) {
    var div = document.createElement("div");
    div.className = "ar-msg " + (role === "user" ? "ar-msg-user" : "ar-msg-bot");
    div.innerHTML = formatMessageHtml(text);
    bodyEl.appendChild(div);
    scrollToBottom();
    return div;
  }

  function appendTypingIndicator() {
    var div = document.createElement("div");
    div.className = "ar-msg ar-msg-bot";
    div.innerHTML = '<div class="ar-typing"><span></span><span></span><span></span></div>';
    bodyEl.appendChild(div);
    scrollToBottom();
    return div;
  }

  async function sendMessage(rawText) {
    var text = String(rawText || "").trim();
    if (!text || isStreaming) return;

    isStreaming = true;
    sendBtn.disabled = true;
    statusTextEl.textContent = STATUS_TYPING;

    messages.push({ role: "user", content: text });
    if (messages.length > 12) messages = messages.slice(-12);

    appendBubble("user", text);
    inputEl.value = "";

    var botBubble = appendTypingIndicator();
    var fullReply = "";

    try {
      var res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: messages }),
      });

      if (!res.ok) {
        var errJson = await res.json().catch(function () { return {}; });
        fullReply =
          errJson.error ||
          "I'm having trouble connecting right now. Please message us on WhatsApp: https://wa.me/233537929263";
        botBubble.innerHTML = formatMessageHtml(fullReply);
      } else if (res.body && res.body.getReader) {
        var reader = res.body.getReader();
        var decoder = new TextDecoder();
        var firstChunk = true;
        while (true) {
          var result = await reader.read();
          if (result.done) break;
          var chunk = decoder.decode(result.value, { stream: true });
          if (chunk) {
            if (firstChunk) {
              firstChunk = false;
              botBubble.innerHTML = "";
            }
            fullReply += chunk;
            botBubble.innerHTML = formatMessageHtml(fullReply);
            scrollToBottom();
          }
        }
        if (!fullReply.trim()) {
          fullReply = "How can I help with your Rose Data order today?";
          botBubble.innerHTML = formatMessageHtml(fullReply);
        }
      } else {
        fullReply = await res.text();
        botBubble.innerHTML = formatMessageHtml(fullReply);
      }
    } catch {
      fullReply =
        "Connection interrupted. You can reach Rose Data support on WhatsApp: https://wa.me/233537929263";
      botBubble.innerHTML = formatMessageHtml(fullReply);
    } finally {
      if (fullReply.trim()) {
        messages.push({ role: "assistant", content: fullReply.trim() });
        if (messages.length > 12) messages = messages.slice(-12);
      }
      isStreaming = false;
      sendBtn.disabled = false;
      statusTextEl.textContent = STATUS_IDLE;
      scrollToBottom();
    }
  }

  launcher.addEventListener("click", function () {
    setOpen(true);
  });

  closeBtn.addEventListener("click", function () {
    setOpen(false);
  });

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      sendMessage(chip.textContent || "");
    });
  });

  formEl.addEventListener("submit", function (e) {
    e.preventDefault();
    sendMessage(inputEl.value);
  });

  window.addEventListener("resize", function () {
    if (isOpen && window.innerWidth >= 640) {
      lockMobileScroll(false);
    } else if (isOpen && window.innerWidth < 640) {
      lockMobileScroll(true);
    }
    syncSheetViewport();
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncSheetViewport);
    window.visualViewport.addEventListener("scroll", syncSheetViewport);
  }

  inputEl.addEventListener("focus", function () {
    setTimeout(syncSheetViewport, 100);
  });

  inputEl.addEventListener("blur", function () {
    setTimeout(syncSheetViewport, 100);
  });
})();