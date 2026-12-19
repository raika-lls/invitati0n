// Cloudflare Worker: принимает подтверждения гостей и пересылает в Telegram.
// Токен бота и chat_id хранятся ТОЛЬКО в секретах воркера (wrangler secret put),
// в браузер и в репозиторий они никогда не попадают.

const TG_API = "https://api.telegram.org";
const KEEP_SECONDS = 60 * 60 * 24 * 200; // хранить записи ~200 дней
const RATE_LIMIT_PER_HOUR = 15; // запросов с одного IP в час
const MAX_BODY_BYTES = 2048;
const MAX_GUESTS = 10;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Буквы любых алфавитов, пробел, точка, дефис, апостроф.
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function reply(body, status, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const normalizeName = (name) =>
  name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("ru");

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function formatTime(ts, tz) {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: tz,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

function renderCard(rec, tz) {
  const lines = [
    "✅ <b>Подтверждение присутствия</b>",
    "",
    `👤 <b>ФИО:</b> ${escapeHtml(rec.name)}`,
    `👥 <b>Количество гостей:</b> ${rec.guests}`,
    "",
    `🟢 <b>Актуальный ответ</b> · ${formatTime(rec.updatedAt, tz)}`,
  ];
  if (rec.version > 1) lines.push(`🔄 Изменений: ${rec.version - 1}`);
  return lines.join("\n");
}

// Вызов Telegram. Токен не попадает ни в логи, ни в ответ клиенту.
async function telegram(env, method, payload) {
  try {
    const res = await fetch(`${TG_API}/bot${env.BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, description: "network error" };
  }
}

function validate(data) {
  if (!data || typeof data !== "object") return null;
  const name =
    typeof data.name === "string" ? data.name.normalize("NFKC").trim().replace(/\s+/g, " ") : "";
  const guests = Number(data.guests);
  const clientId = typeof data.clientId === "string" ? data.clientId : "";
  if (name.length < 2 || name.length > 80 || !NAME_RE.test(name)) return null;
  if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS) return null;
  if (!UUID_RE.test(clientId)) return null;
  return { name, guests, clientId: clientId.toLowerCase() };
}

async function rateLimited(env, request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const bucket = Math.floor(Date.now() / 3_600_000);
  const key = `rl:${await sha256Hex(ip)}:${bucket}`;
  const used = Number(await env.RSVP.get(key)) || 0;
  if (used >= RATE_LIMIT_PER_HOUR) return true;
  await env.RSVP.put(key, String(used + 1), { expirationTtl: 3700 });
  return false;
}

async function handleRsvp(request, env, cors) {
  // 1. Размер и формат тела
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return reply({ error: "too_large" }, 413, cors);
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply({ error: "bad_request" }, 400, cors);
  }

  // 2. Honeypot: скрытое поле, которое заполняют только боты.
  // Отвечаем «ок», чтобы бот не понял, что его раскусили.
  if (data && typeof data.website === "string" && data.website !== "") {
    return reply({ ok: true }, 200, cors);
  }

  // 3. Лимит запросов
  if (await rateLimited(env, request)) return reply({ error: "rate_limited" }, 429, cors);

  // 4. Валидация
  const input = validate(data);
  if (!input) return reply({ error: "invalid" }, 400, cors);

  const tz = env.TIMEZONE || "Asia/Almaty";
  const chatId = env.CHAT_ID;
  const idKey = `g:${input.clientId}`;
  const nameKey = `n:${await sha256Hex(normalizeName(input.name))}`;

  // 5. Ищем предыдущий ответ: по устройству, а если нет — по имени (другой телефон).
  let rec = null;
  const byId = await env.RSVP.get(idKey, "json");
  const byName = byId ? null : await env.RSVP.get(nameKey, "json");
  const prev = byId || byName;

  const now = Date.now();

  if (prev) {
    if (prev.name === input.name && prev.guests === input.guests) {
      // Ничего не изменилось — не спамим в группу.
      return reply({ ok: true, updated: false }, 200, cors);
    }
    rec = { ...prev, name: input.name, guests: input.guests, version: prev.version + 1, updatedAt: now };

    const edited = await telegram(env, "editMessageText", {
      chat_id: chatId,
      message_id: prev.messageId,
      text: renderCard(rec, tz),
      parse_mode: "HTML",
    });

    if (edited.ok) {
      // Правка сообщения не даёт уведомления, поэтому отдельно пингуем ответом на него.
      await telegram(env, "sendMessage", {
        chat_id: chatId,
        reply_to_message_id: prev.messageId,
        allow_sending_without_reply: true,
        parse_mode: "HTML",
        text: `🔄 <b>${escapeHtml(input.name)}</b> изменил(а) ответ: гостей ${prev.guests} → <b>${input.guests}</b>`,
      });
    } else {
      // Сообщение удалили вручную или оно недоступно — отправляем заново.
      const sent = await telegram(env, "sendMessage", {
        chat_id: chatId,
        text: renderCard(rec, tz),
        parse_mode: "HTML",
      });
      if (!sent.ok) return reply({ error: "upstream" }, 502, cors);
      rec.messageId = sent.result.message_id;
    }
  } else {
    rec = {
      name: input.name,
      guests: input.guests,
      version: 1,
      updatedAt: now,
      messageId: 0,
    };
    const sent = await telegram(env, "sendMessage", {
      chat_id: chatId,
      text: renderCard(rec, tz),
      parse_mode: "HTML",
    });
    if (!sent.ok) return reply({ error: "upstream" }, 502, cors);
    rec.messageId = sent.result.message_id;
  }

  // 6. Запоминаем запись и по устройству, и по имени.
  const value = JSON.stringify(rec);
  await Promise.all([
    env.RSVP.put(idKey, value, { expirationTtl: KEEP_SECONDS }),
    env.RSVP.put(nameKey, value, { expirationTtl: KEEP_SECONDS }),
  ]);

  return reply({ ok: true, updated: rec.version > 1 }, 200, cors);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN;

    // Разрешён только ваш сайт.
    if (origin !== allowed) return reply({ error: "forbidden" }, 403);
    const cors = corsHeaders(origin);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname !== "/rsvp") return reply({ error: "not_found" }, 404, cors);
    if (request.method !== "POST") return reply({ error: "method_not_allowed" }, 405, cors);
    if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
      return reply({ error: "bad_request" }, 415, cors);
    }
    if (!env.BOT_TOKEN || !env.CHAT_ID) return reply({ error: "not_configured" }, 500, cors);

    try {
      return await handleRsvp(request, env, cors);
    } catch {
      // Без деталей: ничего лишнего (и тем более токена) наружу не уходит.
      return reply({ error: "server" }, 500, cors);
    }
  },
};
