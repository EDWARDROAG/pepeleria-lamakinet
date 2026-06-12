(function initFrontLamakinet() {
  var WHATSAPP_NUMBER = "573001234567";

  function goWhatsapp(message) {
    var url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(String(message || "").trim());
    window.open(url, "_blank", "noopener");
  }

  function bindProductButtons() {
    var buttons = document.querySelectorAll(".btn-whatsapp-producto");
    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        var productName = button.getAttribute("data-producto") || "producto de papelería";
        goWhatsapp("Hola, me interesa este producto de Papelería Lamakinet:\n\n- " + productName + "\n\n¿Me apoyas con disponibilidad y precio?");
      });
    });
  }

  function animateCounter(element) {
    var target = Number(element.getAttribute("data-target") || "0");
    var suffix = element.getAttribute("data-suffix") || "";
    var startTime = performance.now();
    var durationMs = 1200;
    function step(now) {
      var p = Math.min((now - startTime) / durationMs, 1);
      var value = Math.round(target * (1 - Math.pow(1 - p, 3)));
      element.textContent = value.toLocaleString("es-CO") + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function bindExperienceCounters() {
    var counters = document.querySelectorAll(".stat-counter");
    if (!counters.length) return;
    var section = document.getElementById("mayoristas");
    if (!section) return;
    var observer = new IntersectionObserver(function (entries, currentObserver) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        counters.forEach(animateCounter);
        currentObserver.disconnect();
      });
    }, { threshold: 0.35 });
    observer.observe(section);
  }

  function bindHeroBackgroundRotator() {
    var hero = document.getElementById("inicio");
    if (!hero) return;
    var layers = hero.querySelectorAll(".hero-bg-layer");
    if (layers.length < 2) return;
    var backgrounds = [
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1800&q=80",
      "https://images.unsplash.com/photo-1588072432905-5c7d9020f89b?auto=format&fit=crop&w=1800&q=80",
      "https://images.unsplash.com/photo-1519750783826-e2420f4d687f?auto=format&fit=crop&w=1800&q=80"
    ];
    var front = layers[0];
    var back = layers[1];
    var i = 0;
    front.style.backgroundImage = "url('" + backgrounds[i] + "')";
    function tick() {
      i = (i + 1) % backgrounds.length;
      back.style.backgroundImage = "url('" + backgrounds[i] + "')";
      back.classList.add("is-active");
      front.classList.remove("is-active");
      var old = front;
      front = back;
      back = old;
    }
    setInterval(tick, 5500);
  }

  function bindLoginModal() {
    var open = document.getElementById("btn-login");
    var modal = document.getElementById("login-modal");
    var form = document.getElementById("login-form");
    if (!open || !modal || !form) return;
    open.addEventListener("click", function () {
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
    });
    modal.addEventListener("click", function (ev) {
      var target = ev.target;
      if (target && target.getAttribute && target.getAttribute("data-login-close")) {
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
      }
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      alert("Inicio de sesión de demo activo. Integra el backend de auth cuando lo necesites.");
      modal.classList.remove("is-open");
    });
  }

  function getN8nConfig() {
    var raw = window.CASETODO_N8N && typeof window.CASETODO_N8N === "object" ? window.CASETODO_N8N : {};
    return {
      associateSlug: "papeleria-lamakinet",
      channel: "web_chat_rag",
      webhookUrl: "",
      ragWebhookUrl: "",
      ...raw
    };
  }

  function bindN8nLeadModal() {
    var modal = document.getElementById("n8n-lead-modal");
    var panel = document.getElementById("casetodo-chat-panel");
    var veil = modal ? modal.querySelector(".casetodo-chat-widget__veil") : null;
    var launcher = document.getElementById("casetodo-chat-launcher");
    var input = document.getElementById("n8n-chat-input");
    var send = document.getElementById("n8n-chat-send");
    var messages = document.getElementById("n8n-chat-messages");
    var statusEl = document.getElementById("n8n-modal-status");
    if (!modal || !panel || !veil || !input || !send || !messages) return;

    function setStatus(t) { if (statusEl) statusEl.textContent = t || ""; }
    function addMsg(role, text) {
      var wrap = document.createElement("div");
      wrap.className = "n8n-chat__msg n8n-chat__msg--" + (role === "user" ? "user" : "bot");
      var col = document.createElement("div");
      col.className = "n8n-chat__msg-col";
      var sender = document.createElement("span");
      sender.className = "n8n-chat__sender";
      sender.textContent = role === "user" ? "Tú" : "Asistente Lamakinet";
      var bubble = document.createElement("div");
      bubble.className = "n8n-chat__bubble";
      bubble.textContent = text;
      col.appendChild(sender);
      col.appendChild(bubble);
      wrap.appendChild(col);
      messages.appendChild(wrap);
      messages.scrollTop = messages.scrollHeight;
    }
    function openModal() {
      panel.classList.add("is-open");
      veil.removeAttribute("hidden");
      modal.setAttribute("aria-hidden", "false");
      if (launcher) launcher.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      input.focus();
    }
    function closeModal() {
      panel.classList.remove("is-open");
      veil.setAttribute("hidden", "");
      modal.setAttribute("aria-hidden", "true");
      if (launcher) launcher.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      setStatus("");
    }
    function replyFromData(data) {
      if (typeof data === "string") return data;
      if (!data || typeof data !== "object") return "";
      return data.reply || data.output || data.text || data.message || "";
    }
    async function sendToWebhook(message) {
      var cfg = getN8nConfig();
      if (!cfg.ragWebhookUrl && !cfg.webhookUrl) {
        return "Estoy en modo demo. Configura n8n-webhook.config.js para respuestas reales.";
      }
      var url = cfg.ragWebhookUrl || cfg.webhookUrl;
      var payload = { phase: "chat", associateSlug: cfg.associateSlug, channel: cfg.channel, mensaje: message };
      var res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      var raw = await res.text();
      if (!res.ok) return "No pude conectar con el webhook (" + res.status + ").";
      try { return replyFromData(JSON.parse(raw)) || "Mensaje enviado, un asesor te responderá pronto."; }
      catch (e) { return raw || "Mensaje enviado, un asesor te responderá pronto."; }
    }
    async function handleSend() {
      var text = String(input.value || "").trim();
      if (!text) return;
      addMsg("user", text);
      input.value = "";
      setStatus("Consultando...");
      try {
        var reply = await sendToWebhook(text);
        addMsg("bot", reply);
      } catch (err) {
        addMsg("bot", "Tuvimos un problema temporal. Escríbenos por WhatsApp.");
      } finally {
        setStatus("");
      }
    }
    document.querySelectorAll("#open-n8n-modal, #open-n8n-modal-hero").forEach(function (b) { b.addEventListener("click", openModal); });
    launcher && launcher.addEventListener("click", function () { panel.classList.contains("is-open") ? closeModal() : openModal(); });
    document.getElementById("close-n8n-modal") && document.getElementById("close-n8n-modal").addEventListener("click", closeModal);
    modal.addEventListener("click", function (ev) { var t = ev.target; if (t && t.getAttribute && t.getAttribute("data-n8n-close")) closeModal(); });
    send.addEventListener("click", handleSend);
    input.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); handleSend(); } });
  }

  bindProductButtons();
  bindExperienceCounters();
  bindHeroBackgroundRotator();
  bindLoginModal();
  bindN8nLeadModal();
})();
