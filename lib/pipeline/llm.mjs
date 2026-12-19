// Provider-agnostic LLM client. Any endpoint that speaks the OpenAI-style
// chat-completions API works (OpenAI, Groq, Together, OpenRouter, Ollama,
// vLLM, or an Anthropic-compatible gateway).
//
// Configure with:
//   LLM_API_KEY   - key for the provider
//   LLM_MODEL     - model name
//   LLM_BASE_URL  - optional, defaults to https://api.openai.com/v1
//   LLM_TIMEOUT_MS - optional per-request timeout (default 600000: slow
//                   gateways can take minutes to write a full article)
//
// When no key is configured the client reports unavailable and callers fall
// back to the deterministic template writer.

export function llmConfig(env = process.env) {
  return {
    apiKey: env.LLM_API_KEY || "",
    model: env.LLM_MODEL || "gpt-4o-mini",
    baseUrl: (env.LLM_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
    timeoutMs: Number(env.LLM_TIMEOUT_MS) || 600000,
  };
}

export function isLlmConfigured(env = process.env) {
  return Boolean(llmConfig(env).apiKey);
}

/**
 * Chat completion. messages: [{role, content}]. Returns { text, model, usage }.
 * Throws on network/HTTP errors so the caller can retry or fall back.
 *
 * Requests are streamed and reassembled: some gateways cut a non-streaming
 * request off at ~100s, while a stream stays open as long as tokens flow.
 */
export async function chat(messages, { temperature = 0.4, maxTokens = 4000, json = false, timeoutMs } = {}, env = process.env) {
  const cfg = llmConfig(env);
  if (!cfg.apiKey) throw new Error("LLM not configured (LLM_API_KEY missing)");

  const controller = new AbortController();
  // The deadline guards the whole call; reset it whenever a chunk arrives.
  let timer;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), timeoutMs || cfg.timeoutMs);
  };
  arm();
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        temperature,
        max_tokens: maxTokens,
        stream: true,
        stream_options: { include_usage: true },
        ...(json ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`LLM HTTP ${res.status}: ${body.slice(0, 300)}`);
    }

    // Parse server-sent events: "data: {json}" lines, ended by "data: [DONE]".
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let text = "";
    let model = cfg.model;
    let usage = null;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      arm();
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        let evt;
        try { evt = JSON.parse(payload); } catch { continue; }
        const delta = evt.choices?.[0]?.delta?.content;
        if (delta) text += delta;
        if (evt.model) model = evt.model;
        if (evt.usage) usage = evt.usage;
      }
    }
    return { text, model, usage };
  } finally {
    clearTimeout(timer);
  }
}
