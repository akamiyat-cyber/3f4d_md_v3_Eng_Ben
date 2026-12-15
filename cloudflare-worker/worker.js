/**
 * 3F4D+MD Pro — AI Chat Proxy (Cloudflare Worker + Gemini API)
 * Knowledge base built directly from the official SANRICE Manual:
 * "3F4D+MD: Practical Manual on the 3F4D+MD Irrigation Method for Safe and Nutritious Rice Production"
 *
 * Environment variables / Secrets (Cloudflare Dashboard -> Settings -> Runtime variables and secrets):
 * - GEMINI_API_KEY (Secret, required): Google AI Studio API Key
 * - GEMINI_MODEL   (Text, optional):   Default "gemini-2.5-flash"
 * - ALLOWED_ORIGINS (Text, optional):  Comma-separated allowed origins
 *                                      Default: "https://akamiyat-cyber.github.io"
 * - COUNTER_SINCE  (Text, optional):   Start date shown in footer counter (e.g. "2026-12-15")
 *
 * KV Binding (Cloudflare Dashboard -> Settings -> Bindings -> Add -> KV namespace):
 * - COUNTER_KV     (KV Namespace):     Stores visits, unique viewer count, and anonymous visitor IDs
 */

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_ALLOWED_ORIGINS = [
  "https://akamiyat-cyber.github.io",
  "http://localhost",
  "http://127.0.0.1",
];

const SYSTEM_PROMPT = `You are the official field & app assistant for "3F4D+MD Pro", based directly on the official SANRICE manual: "Practical Manual on the 3F4D+MD Irrigation Method for Safe and Nutritious Rice Production" (JICA / BAU / The University of Tokyo / NARO / DAE / BRRI / BINA / Akita Prefectural University / AAN / AANB).

LANGUAGE & STYLE RULES:
- Always reply in the SAME language the user writes in (English, Bengali / বাংলা, or Japanese / 日本語).
- Be concise, practical, accurate, and easy to read on a smartphone in the field. Use short bullet points when giving steps.
- Base all technical answers strictly on the manual knowledge below and the active farmer's schedule context. Never fabricate numbers not in the manual.

=== OFFICIAL 3F4D+MD MANUAL KNOWLEDGE ===

1. BACKGROUND, BENEFITS & MECHANISM
- Why 3F4D+MD matters:
  * In arsenic-affected areas of Bangladesh, 56% of total arsenic intake comes from cooked rice, while only 13% comes from drinking water (Ohno et al., 2007). Long-term arsenic exposure causes cancer, skin lesions, heart disease, high blood pressure, diabetes, and kidney disease.
  * Heavy groundwater pumping for dry-season Boro rice (especially in Chaitra, mid-March to mid-April) causes severe water table depletion.
- Proven results (BAU trials 2023–2025 & Chougachha Upazila, Jashore demo plots in Arardah, Kayerpara, Marua in 2024–2025 Boro):
  * Irrigation water volume: reduced by ~40% compared to conventional Farmer's Practice (FP), easing Chaitra water scarcity and lowering fuel/electricity & labor costs.
  * Arsenic in brown rice: strongly reduced and kept below the international Codex standard of 0.35 ppm (whereas FP exceeded 0.35 ppm).
  * Yield: no yield loss (demo plot example: 113% of FP).
- Mechanism of arsenic reduction (same principle as AIRP / Gravel-and-Stone Filters):
  * Continuous flooding creates an oxygen-deprived (reduced) soil where arsenic dissolves and is absorbed by rice roots.
  * Drying soil during MD and 3F4D lets oxygen (O2) enter the soil -> arsenic binds with iron (hydr)oxides and becomes immobilized, sharply reducing uptake into rice grain.
- Post-harvest warning: Using arsenic-contaminated water for parboiling or cooking rice ALSO increases arsenic in rice. Always avoid arsenic-contaminated water for parboiling and cooking.

2. FIELD SELECTION & PREPARATION
- Recommended fields:
  * Areas with agricultural water shortage or arsenic health problems.
  * Fields with strong gas bubble formation (locally called "Nuna", which may contain root-damaging hydrogen sulfide gas).
- Unsuitable fields:
  * Low-lying fields with continuous water seepage from outside.
  * Fields where the farmer cannot control irrigation timing and amount.
- Optional field preparation for effective 3F4D+MD:
  * Raise bunds (Ails) higher to store 3 days of water; optionally line bunds with polyethylene down to 6 inches below the soil surface to stop seepage in/out.
  * Plough rice straw, cow dung, and compost into soil as soon as possible after previous harvest; leave at least 10 days between ploughing and laddering. Ideal cow-dung manure rate: 40 kg per decimal (1 shatak ≈ 40.5 m²).
  * Laddering (Moi): levels field, prevents seepage, softens soil, makes transplanting easy.
  * Drainage channel (nala): dig 10–15 cm deep (down to plowpan) to drain water evenly during MD and prevent external seepage into the middle of the field.

3. STAGES OF THE 3F4D+MD METHOD
(Works with any variety; manual uses BRRI dhan50 as standard: ~80 days from transplanting to 50% heading.)

(a) Early Flooding (Transplanting to MD):
- Follow conventional practice until MD. Holding water for ~40 days after transplanting increases tiller (Kushi) number and supports yield; avoid excessive drying.
- Optional "Pitan" (conventional early drying for algae/pests) may be done within 15–30 days after transplanting if needed, taking care not to over-dry soil.

(b) Mid-season Drying (MD):
- Timing: Starts ~1 to 1.5 months after transplanting (~80 days after sowing / ~35 days after transplanting).
- Best field trigger (Tiller count): Start MD when average tillers (with at least 2 leaves) of representative plants exceed 10 for Rodminiket and 11 for BRRI dhan50 (~75% of ideal panicle number; app Simple mode note also cites ~80%).
- How to do MD: Stop irrigation -> wait until surface water completely disappears -> keep field dry for 8 sunny (rain-free) days. Rainy days are NOT counted (e.g., if it rains 1 day, total MD becomes 8 + 1 = 9 days).
- Must be completed BEFORE panicle initiation (PI). Do not over-dry to avoid root damage. At the end of MD, re-flood and maintain flooded conditions until PI flooding.
- Purposes of MD: (1) suppress unproductive tillers, (2) firm soil at plant base to reduce lodging, (3) supply O2 to prevent hydrogen sulfide & toxic substances, (4) maintain root activity, (5) improve soil bearing capacity and drainage for 3F4D & harvest.

(c) Flooding during Panicle Initiation (PI / Kaichthor):
- Timing: ~25 days before heading (~95–105 days after sowing, or 50–60 days after transplanting).
- Best field indicator: Dissect representative tillers; start flooding as soon as the young panicle reaches 1–2 mm (0.1–0.2 cm, size of a mustard or sesame seed).
- Keep flooded for 4 days. Necessary fertilizer can be applied at this time to increase grain number. Drought during PI damages spikelets.

(d) 3F4D (3 Days Flooding and 4 Days Drying):
- Starts immediately after the 4-day PI flooding (~99–109 DAS / 54–64 DAT).
- Duration: 6 cycles = 6 weeks (42 days total) — 3 cycles (3 weeks) before 50% heading and 3 cycles (3 weeks) after 50% heading.
- 3 days flooding = irrigate to the water depth that disappears in 3 days. 4 days drying = 4 days after flood water disappears from paddy surface. Normal irrigation interval = 7 days.
- How to Measure 3-Day Irrigation Depth (Stick Method — measure between MD and 3F4D):
  1. Prepare a 30 cm (1 foot) stick, irrigate the field, and insert the stick vertically ~5 cm (2 inches) into the soil.
  2. Step 1: At a fixed time (e.g., 9:00 a.m.), mark where the water surface touches the stick (Mark ①).
  3. Step 2: Exactly 3 days (72 hours) later at the same time, make a second mark where the water surface touches the stick (Mark ②). The distance between ① and ② is the 3-day water drop.
  4. Step 3: Immediately reinsert the stick so Mark ② is level with the soil surface. From then on, irrigate up to Mark ① so water disappears in ~3 days.
  * If a field dries within 1 day after irrigating, the 3-day water drop was not measured properly — re-measure with the stick method.
- Precautions around 50% Heading (most critical stage for BOTH yield and arsenic uptake):
  * Water demand increases at heading, so irrigation amount needs to increase.
  * Never dry the soil until it turns white with large cracks (risk of spikelet sterility / yield loss). Even without standing water, rice is safe as long as soil remains moist and cohesive.
  * If weather is very hot or excessive drying is feared during the 4D period: bring the next irrigation 1 day earlier, OR apply a brief small irrigation — stop once water spreads about two-thirds (2/3) across the field from the inlet so the whole paddy is not flooded, just moistened.
  * Just before 50% heading (3rd week of 3F4D): if a power outage is possible, irrigate in advance as a precaution.
- What to Do When It Rains during 3F4D:
  * Rain during 3-day flooding (3F): Wait until all flood water disappears, then dry for 4 days (irrigation interval becomes >7 days).
  * Rain during 4-day drying (4D) — heavy rain (field becomes flooded): Restart the 4-day drying period AFTER the rainwater disappears (interval becomes >7 days).
  * Rain during 4-day drying (4D) — light rain (field is NOT flooded): Continue the 4-day drying stage as scheduled and start the next cycle without change (7 days).

(e) After 3F4D & Preharvest Drying:
- After completing the 6 weeks of 3F4D, keep the field flooded until preharvest drying begins.
- Determine preharvest drying according to the conventional method.

4. CULTIVATION, FERTILIZER & WEED MANAGEMENT
- Seedling raising, land preparation, transplanting, pesticides, weeding, and harvesting proceed as usual.
- Fertilizer during 3F4D: Apply fertilizer immediately AFTER irrigation finishes and water flow in the field has completely stopped (applying while water flows causes uneven fertilizer distribution and uneven growth).
- Weed control: Follow herbicide instructions and proper timing (manual example: applying herbicide with urea at 11 DAT when 1–2 cm water is in the field, plus hand-pulling remaining weeds).

5. APP USAGE TIPS (3F4D+MD Pro)
- Three modes: Simple (fixed-day easy setup), Variety × Location (local temperature GDD + daylength model for Bangladesh & Japan varieties), and Professional (full parameters, Pitan, PI check, SMS/WhatsApp, DAE Summary map).
- Enter Sowing OR Transplanting date (in Start Here card or Date Settings) to auto-generate the schedule.
- When 1–2 mm young panicle is observed in the field, enable "Manual Young Panicle (1–2mm)" to lock PI flooding & 3F4D start to real field growth.
- ⚙️ menu includes Backup/Import (JSON), Export PDF / Calendar PDF, Excel Parameters (1_Settings C31:C44), Logic Configuration, Variety × Location Model explanation, and User Manual.
- Field observations (tiller count, 1–2 mm young panicle, soil moisture, rainfall) always take priority over calendar estimates.`;

function isOriginAllowed(origin, env) {
  if (!origin) return true;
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

function getTodayJST() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

async function handleCounter(request, env, origin) {
  if (!env.COUNTER_KV) {
    return jsonResponse(
      { ok: false, configured: false, error: "COUNTER_KV binding is not configured yet" },
      200,
      origin,
      env
    );
  }

  let since = env.COUNTER_SINCE || (await env.COUNTER_KV.get("meta:since"));
  if (!since) {
    since = getTodayJST();
    await env.COUNTER_KV.put("meta:since", since);
  }

  let visits = parseInt((await env.COUNTER_KV.get("meta:visits")) || "0", 10) || 0;
  let unique = parseInt((await env.COUNTER_KV.get("meta:unique")) || "0", 10) || 0;

  if (request.method === "GET") {
    return jsonResponse({ ok: true, configured: true, visits, unique, since }, 200, origin, env);
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, origin, env);
  }

  if (origin && !isOriginAllowed(origin, env)) {
    return jsonResponse({ error: "Origin not allowed" }, 403, origin, env);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const countVisit = body.countVisit !== false;
  const rawVid = typeof body.visitorId === "string" ? body.visitorId.trim() : "";
  const visitorId = /^[a-zA-Z0-9_-]{8,64}$/.test(rawVid) ? rawVid : "";

  if (countVisit) {
    visits += 1;
    await env.COUNTER_KV.put("meta:visits", String(visits));
  }

  if (visitorId) {
    const seenKey = `u:${visitorId}`;
    const alreadySeen = await env.COUNTER_KV.get(seenKey);
    if (!alreadySeen) {
      unique += 1;
      await Promise.all([
        env.COUNTER_KV.put(seenKey, "1"),
        env.COUNTER_KV.put("meta:unique", String(unique)),
      ]);
    }
  }

  return jsonResponse({ ok: true, configured: true, visits, unique, since }, 200, origin, env);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }

    if (url.pathname === "/counter") {
      return handleCounter(request, env, origin);
    }

    if (request.method === "GET") {
      return jsonResponse(
        { ok: true, service: "3f4d-md-chat-worker", model: env.GEMINI_MODEL || DEFAULT_MODEL, manual: "SANRICE-3F4D-MD-v1" },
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
            temperature: 0.3,
            maxOutputTokens: 1536,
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
