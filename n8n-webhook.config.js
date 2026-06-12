(function defineN8nWebhookConfig() {
  var N8N_WEBHOOK_URL_PRODUCTION = "";
  var N8N_RAG_WEBHOOK_URL_PRODUCTION = "";

  function resolveWebhookUrl() {
    var host = (window.location && window.location.hostname) || "";
    if (host === "127.0.0.1" || host === "localhost") return "/api/n8n-lead";
    return String(N8N_WEBHOOK_URL_PRODUCTION || "").trim();
  }

  function resolveRagWebhookUrl() {
    var host = (window.location && window.location.hostname) || "";
    if (host === "127.0.0.1" || host === "localhost") return "/api/n8n-rag";
    return String(N8N_RAG_WEBHOOK_URL_PRODUCTION || "").trim();
  }

  window.CASETODO_N8N = {
    webhookUrl: resolveWebhookUrl(),
    ragWebhookUrl: resolveRagWebhookUrl(),
    associateSlug: "papeleria-lamakinet",
    channel: "web_chat_rag",
    twoPhaseSubmit: false,
    speechLang: "es-CO"
  };
})();
