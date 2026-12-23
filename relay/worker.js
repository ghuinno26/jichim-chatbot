/* 사업비 지침 챗봇 — 무료 AI 답변 중계 서버 (Cloudflare Worker + Workers AI, 바인딩 이름 AI)
   챗봇 사이트에서 온 요청만, 원문을 여는 열쇠에서 만든 값이 맞을 때만 받는다. 질문과 답은 저장하지 않는다. */
// 고를 수 있는 모델. 이름을 보내지 않으면 gemma로 답한다.
const MODELS = {
  gemma: ["@cf/google/gemma-4-26b-a4b-it", think => ({ chat_template_kwargs: { enable_thinking: think } })],
  qwen: ["@cf/qwen/qwen3.8-27b", think => think ? { reasoning_effort: "low" } : { chat_template_kwargs: { enable_thinking: false } }],
  kimi: ["@cf/moonshotai/kimi-k2.5", think => ({ chat_template_kwargs: { thinking: think } })]
};
const SITE = "https://ghuinno26.github.io";
const CHECK = "ea1fc786b74430498c1d1282b8a2b411b015e62636611c0b82e146aeadfeae3b";
const cors = { "Access-Control-Allow-Origin": SITE, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, x-key", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
const say = (status, code) => new Response(JSON.stringify({ error: code }), { status, headers: { ...cors, "content-type": "application/json" } });
async function sha(text) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export default {
  async fetch(request, env) {
    if (request.headers.get("Origin") !== SITE) return new Response("forbidden", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return say(405, "method");
    if (await sha(request.headers.get("x-key") || "") !== CHECK) return say(401, "key");
    if (Number(request.headers.get("content-length") || 0) > 300000) return say(413, "size");
    let input;
    try { input = await request.json(); } catch (e) { return say(400, "body"); }
    if (!Array.isArray(input.messages) || !input.messages.length) return say(400, "body");
    try {
      const pick = Object.hasOwn(MODELS, input.model) ? MODELS[input.model] : MODELS.gemma;
      const stream = await env.AI.run(pick[0], {
        messages: input.messages, stream: true, temperature: 0.2, max_completion_tokens: 6000, ...pick[1](input.think === true)
      });
      return new Response(stream, { headers: { ...cors, "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" } });
    } catch (e) {
      const m = String((e && e.message) || e);
      if (/3036|neurons|daily free/i.test(m)) return say(429, "daily");
      if (/3040|capacity/i.test(m)) return say(503, "busy");
      return say(502, "ai: " + m.slice(0, 200));
    }
  }
};
