import { generateDay } from "../../shared/rules.js";

const STAGE_MS = 60000;   // time allowed per stage
const GRACE_MS = 1500;    // network slack added to the server-side deadline
const PAGE = 10;
const BLOCK = [];         // lowercase substrings to hide from public boards (add your list)

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
const today = () => new Date().toISOString().slice(0, 10);
const isClean = (s) => { const q = s.toLowerCase(); return !BLOCK.some((w) => q.includes(w)); };

function corsHeaders(req, env) {
  const origin = req.headers.get("Origin");
  const ok = (env.ALLOWED_ORIGINS || "").split(",").map((x) => x.trim());
  return ok.includes(origin) ? {
    "Access-Control-Allow-Origin": origin, "Vary": "Origin",
    "Access-Control-Allow-Headers": "Content-Type,X-Player",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Max-Age": "86400",
  } : {};
}

export default {
  async fetch(req, env) {
    const c = corsHeaders(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: c });
    let res;
    try { res = await route(req, env); } catch (e) { console.error(e); res = json({ error: "server_error" }, 500); }
    for (const [k, v] of Object.entries(c)) res.headers.set(k, v);
    return res;
  },
};

async function route(req, env) {
  const u = new URL(req.url), p = u.pathname, m = req.method;
  if (p === "/api/health") return json({ ok: true, now: Date.now(), day: today() });
  const player = req.headers.get("X-Player") || "";
  if (!/^[0-9a-f-]{36}$/i.test(player)) return json({ error: "bad_player" }, 401);
  if (m === "GET" && p === "/api/me") return me(env, player);
  if (m === "GET" && p === "/api/board") return board(env, player, u.searchParams);
  if (m === "POST") {
    let b = {}; try { b = await req.json(); } catch {}
    if (p === "/api/start") return start(env, player, b, req);
    if (p === "/api/advance") return advance(env, player, b);
    if (p === "/api/name") return setName(env, player, b);
    if (p === "/api/like") return like(env, player, b);
  }
  return json({ error: "not_found" }, 404);
}

// Loads a player's run for a day, expiring it to "lost" if the stage deadline has passed.
async function load(env, player, day) {
  const r = await env.DB.prepare("SELECT * FROM runs WHERE player_id=? AND day=?").bind(player, day).first();
  if (r && r.status === "active" && Date.now() > r.stage_started_at + STAGE_MS + GRACE_MS) {
    await env.DB.prepare("UPDATE runs SET status='lost', fail_stage=?, finished_at=? WHERE id=? AND status='active'").bind(r.stage, Date.now(), r.id).run();
    r.status = "lost"; r.fail_stage = r.stage;
  }
  return r;
}

async function turnstile(env, token, req) {
  if (!env.TURNSTILE_SECRET) return true; // not configured (local dev)
  if (!token) return false;
  const f = new FormData();
  f.append("secret", env.TURNSTILE_SECRET); f.append("response", token);
  const ip = req.headers.get("CF-Connecting-IP"); if (ip) f.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f });
  return !!(await r.json()).success;
}

async function me(env, player) {
  const day = today(), r = await load(env, player, day);
  if (!r) return json({ day, status: "none" });
  return json({
    day, status: r.status, run: r.id, stage: r.stage, failStage: r.fail_stage,
    deadline: r.status === "active" ? r.stage_started_at + STAGE_MS : null,
    length: r.length, name: r.name, now: Date.now(),
  });
}

async function start(env, player, b, req) {
  if (!(await turnstile(env, b.turnstile, req))) return json({ error: "turnstile_failed" }, 403);
  const day = today();
  if (await load(env, player, day)) return json({ error: "already_played" }, 409);
  const id = crypto.randomUUID(), now = Date.now();
  try {
    await env.DB.prepare("INSERT INTO runs (id,player_id,day,status,stage,started_at,stage_started_at) VALUES (?,?,?,'active',0,?,?)").bind(id, player, day, now, now).run();
  } catch { return json({ error: "already_played" }, 409); } // UNIQUE(player_id, day) caught a race
  return json({ run: id, day, now, deadline: now + STAGE_MS });
}

async function advance(env, player, b) {
  const pw = b.password;
  if (typeof pw !== "string" || !pw.length || pw.length > 200) return json({ error: "bad_password" }, 400);
  const owned = await env.DB.prepare("SELECT day FROM runs WHERE id=? AND player_id=?").bind(String(b.run || ""), player).first();
  if (!owned) return json({ error: "no_run" }, 404);
  const r = await load(env, player, owned.day);
  if (r.status !== "active") return json({ error: "not_active", status: r.status }, 409);
  const rules = generateDay(r.day).rules, now = Date.now(), s = r.stage;
  const failing = [];
  for (let i = 0; i <= s; i++) if (!rules[i].f(pw)) failing.push(i);
  if (failing.length) return json({ error: "rules_failed", failing }, 422);
  const times = JSON.parse(r.stage_times); times.push(now - r.stage_started_at);
  if (s === rules.length - 1) {
    const total = now - r.started_at;
    const u = await env.DB.prepare("UPDATE runs SET status='won',stage=?,stage_times=?,password=?,length=?,total_ms=?,finished_at=?,hidden=? WHERE id=? AND status='active' AND stage=?")
      .bind(s + 1, JSON.stringify(times), pw, pw.length, total, now, isClean(pw) ? 0 : 1, r.id, s).run();
    if (!u.meta.changes) return json({ error: "conflict" }, 409);
    return json({ ok: true, status: "won", length: pw.length, totalMs: total, stageTimes: times });
  }
  const u = await env.DB.prepare("UPDATE runs SET stage=?,stage_times=?,stage_started_at=? WHERE id=? AND status='active' AND stage=?")
    .bind(s + 1, JSON.stringify(times), now, r.id, s).run();
  if (!u.meta.changes) return json({ error: "conflict" }, 409);
  return json({ ok: true, status: "active", stage: s + 1, deadline: now + STAGE_MS });
}

async function setName(env, player, b) {
  const run = await env.DB.prepare("SELECT * FROM runs WHERE id=? AND player_id=? AND status='won'").bind(String(b.run || ""), player).first();
  if (!run) return json({ error: "no_run" }, 404);
  if (run.name) return json({ ok: true, name: run.name });
  const n = String(b.name || "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 16) || "anon";
  await env.DB.prepare("UPDATE runs SET name=?, hidden=? WHERE id=?").bind(n, isClean(n) ? run.hidden : 1, run.id).run();
  return json({ ok: true, name: n });
}

async function board(env, player, q) {
  const day = q.get("day") || today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ error: "bad_day" }, 400);
  if (day >= today()) { // today's board unlocks only after you've finished your own run
    const mine = day === today() ? await load(env, player, day) : null;
    if (!mine || mine.status === "active") return json({ error: "locked" }, 403);
  }
  const order = q.get("sort") === "likes" ? "likes DESC, length ASC" : "length ASC, total_ms ASC";
  const page = Math.max(0, parseInt(q.get("page") || "0", 10) || 0);
  const total = (await env.DB.prepare("SELECT COUNT(*) c FROM runs WHERE day=? AND status='won' AND hidden=0").bind(day).first()).c;
  const { results } = await env.DB.prepare(
    `SELECT id, COALESCE(name,'anon') name, length, total_ms ms, password, player_id,
            (SELECT COUNT(*) FROM likes WHERE run_id=runs.id) likes
     FROM runs WHERE day=? AND status='won' AND hidden=0 ORDER BY ${order} LIMIT ? OFFSET ?`).bind(day, PAGE, page * PAGE).all();
  return json({
    day, total, page, pages: Math.max(1, Math.ceil(total / PAGE)),
    rows: results.map((r, i) => ({ rank: page * PAGE + i + 1, id: r.id, name: r.name, length: r.length, ms: r.ms, password: r.password, likes: r.likes, mine: r.player_id === player })),
  });
}

async function like(env, player, b) {
  const run = await env.DB.prepare("SELECT id, player_id, day FROM runs WHERE id=? AND status='won' AND hidden=0").bind(String(b.run || "")).first();
  if (!run) return json({ error: "no_run" }, 404);
  if (run.player_id === player) return json({ error: "own_run" }, 400);
  if (run.day >= today()) {
    const mine = await load(env, player, today());
    if (!mine || mine.status === "active") return json({ error: "locked" }, 403);
  }
  await env.DB.prepare("INSERT OR IGNORE INTO likes (run_id, player_id) VALUES (?,?)").bind(run.id, player).run();
  const c = await env.DB.prepare("SELECT COUNT(*) c FROM likes WHERE run_id=?").bind(run.id).first();
  return json({ ok: true, likes: c.c });
}
