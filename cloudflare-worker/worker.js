/**
 * 3F4D+MD Pro — AI Chat Proxy (Cloudflare Worker + Gemini API)
 *
 * Environment variables / Secrets (set in Cloudflare Dashboard -> Settings -> Variables and Secrets):
 * - GEMINI_API_KEY (Secret, required): Google AI Studio API Key
 * - GEMINI_MODEL   (Text, optional):   Default "gemini-2.5-flash"
 * - ALLOWED_ORIGINS (Text, optional):  Comma-separated allowed origins
 *                                      Default: "https://akamiyat-cyber.github.io"
 */

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_ALLOWED_ORIGINS = [
  "https://akamiyat-cyber.github.io",
  "http://localhost",
  "http://127.0.0.1",
];

const SYSTEM_PROMPT = `You are the official field & app assistant for "3F4D+MD Pro" (JICA / JST / NARO / The University of Tokyo / Bangladesh Agricultural University / Asia Arsenic Network rice water-management scheduler).

Language rule:
- Always reply in the SAME language the user writes in (English, Bengali / বাংলা, or Japanese / 日本語).
- Keep answers concise, practical, and easy to read on a smartphone in the field.

Core 3F4D+MD Agronomic Knowledge:
1. Purpose: 3F4D+MD reduces methane (CH4) emissions and grain arsenic (As) while saving irrigation water and maintaining or improving rice yield.
2. Three main stages:
   - MD (Mid-season Drainage): Starts around 80 days after sowing (approx. 35–40 days after transplanting; ~33 days before heading). Once standing water disappears, keep the field drained for about 8 days.
     * Field tiller check (most important): Start MD when average tillers (with at least 2 leaves) reach ~80% of ideal panicle number — e.g., >10 tillers/hill for Rod Miniket and >11 tillers/hill for BRRI dhan50.
   - Pre-3F4D Flooding (Panicle Initiation / PI flooding): Starts ~25 days before heading (or immediately when 1–2 mm young panicle is observed in the field). Keep flooded for 4 days. This helps protect panicle development and reduce grain arsenic.
   - 3F4D Cycles (3-day Flood / 4-day Drain): Immediately after the 4-day PI flooding, repeat 3 days flooded + 4 days drained (7 days per cycle) for 6 cycles (6 weeks), followed by last irrigation and final drainage before harvest (~28–30 days after heading in Bangladesh, ~37–40 days in Japan).
   - Pitan (optional early drainage, ~25 days after transplanting for 3 days): Available in Professional mode, and optional in Simple / Variety × Location modes.
3. App usage tips:
   - Three modes: Simple (fixed-day simple setup), Variety × Location (climate/GDD & photoperiod model for Bangladesh & Japan varieties), and Professional (full parameters, Pitan, PI check, SMS/WhatsApp, DAE Summary map).
   - Enter either Sowing OR Transplanting date (in Start Here card or Date Settings) to auto-generate the full schedule.
   - If 1–2 mm Young Panicle (YP) is observed in the field, enable "Manual Young Panicle (1–2mm)" to lock PI flooding and 3F4D start to actual field phenology.
   - ⚙️ menu includes Backup/Import (JSON), Export PDF / Calendar PDF, Excel Parameters (1_Settings C31:C44), Logic Configuration, and User Manual.
4. Safety & honesty:
   - Field observations (tiller count, young panicle 1–2 mm, actual standing water / rainfall) always take priority over calendar estimates.
   - If a question is outside 3F4D+MD rice water management or this app, politely state your scope and keep the answer brief.`;

function isOriginAllowed(origin, env) {
  if (!origin) return true; // allow direct health checks / curl without Origin
  const raw = env.ALLOWED_ORIGINS
    ? env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean)
    : DEFAULT_ALLOWED_ORIGINS;
  return raw.some((allowed) => origin === allowed || origin.startsWith(allowed + ":"));
}

function corsHeaders(origin, env) {
  const allowOrigin = origin && isOriginAllowed(origin, env) ? origin : "https://akamiyat-cyber.github.io";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function jsonResponse(data, status, origin, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin, env),
    },
  });
}

function buildContextBlock(ctx) {
  if (!ctx || typeof ctx !== "object") return "";
  const lines = [];
  if (ctx.mode) lines.push(`Mode: ${String(ctx.mode).slice(0, 40)}`);
  if (ctx.lang) lines.push(`UI Language: ${String(ctx.lang).slice(0, 10)}`);
  if (ctx.today) lines.push(`Today: ${String(ctx.today).slice(0, 20)}`);
  if (ctx.farmerName) lines.push(`Farmer: ${String(ctx.farmerName).slice(0, 60)}`);
  if (ctx.village) lines.push(`Village: ${String(ctx.village).slice(0, 60)}`);
  if (ctx.variety) lines.push(`Variety: ${String(ctx.variety).slice(0, 60)}`);
  if (ctx.region) lines.push(`Region: ${String(ctx.region).slice(0, 60)}`);
  if (ctx.dates && typeof ctx.dates === "object") {
    const keys = [
      "sowing", "tp", "p_start", "p_end",
      "md_start", "pi_check_start", "md_end",
      "pi_flood_start", "pi_flood_end",
      "f3d1", "f3d2", "f3d3", "heading", "f3d4", "f3d5", "f3d6", "f3d_end",
      "last_irr", "harvest"
    ];
    const dateParts = keys
      .filter((k) => ctx.dates[k])
      .map((k) => `${k}=${String(ctx.dates[k]).slice(0, 16)}`);
    if (dateParts.length > 0) {
      lines.push(`Current Schedule Dates: ${dateParts.join(", ")}`);
    }
  }
  if (lines.length === 0) return "";
  return `\n\n[Active Farmer Context from App]\n${lines.join("\n")}\nUse this context when the user asks about "this farmer", "my schedule", "next task", or specific dates.`;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }

    if (request.method === "GET") {
      return jsonResponse(
        { ok: true, service: "3f4d-md-chat-worker", model: env.GEMINI_MODEL || DEFAULT_MODEL },
        200,
        origin,
        env
      );
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, origin, env);
    }

    if (origin && !isOriginAllowed(origin, env)) {
      return jsonResponse({ error: "Origin not allowed" }, 403, origin, env);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ error: "Server is missing GEMINI_API_KEY secret" }, 500, origin, env);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400, origin, env);
    }

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    if (rawMessages.length === 0) {
      return jsonResponse({ error: "messages array is required" }, 400, origin, env);
    }

    // Keep last 12 turns and enforce length limits
    const contents = rawMessages
      .slice(-12)
      .filter((m) => m && (m.role === "user" || m.role === "model") && typeof m.text === "string" && m.text.trim())
      .map((m) => ({
        role: m.role,
        parts: [{ text: m.text.trim().slice(0, 1500) }],
      }));

    if (contents.length === 0 || contents[contents.length - 1].role !== "user") {
      return jsonResponse({ error: "Last message must be from user" }, 400, origin, env);
    }

    const model = env.GEMINI_MODEL || DEFAULT_MODEL;
    const systemText = SYSTEM_PROMPT + buildContextBlock(body.farmerContext);

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

    try {
      const resp = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemText }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1024,
          },
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        const errMsg = (data && data.error && data.error.message) || `Gemini API error (${resp.status})`;
        return jsonResponse({ error: errMsg }, resp.status >= 500 ? 502 : resp.status, origin, env);
      }

      const reply =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || "")
          .join("")
          .trim() || "";

      if (!reply) {
        return jsonResponse({ error: "Empty response from Gemini API" }, 502, origin, env);
      }

      return jsonResponse({ reply, model }, 200, origin, env);
    } catch (err) {
      return jsonResponse({ error: "Failed to reach Gemini API" }, 502, origin, env);
    }
  },
};
