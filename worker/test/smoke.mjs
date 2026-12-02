// Local smoke test: runs the Worker against an in-memory SQLite that mimics D1.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import { generateDay } from "../../shared/rules.js";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
const DB = { prepare(sql) { return { a: [], bind(...x) { this.a = x; return this; },
  async run() { const r = db.prepare(sql).run(...this.a); return { meta: { changes: Number(r.changes) } }; },
  async first() { return db.prepare(sql).get(...this.a) ?? null; },
  async all() { return { results: db.prepare(sql).all(...this.a) }; } }; } };
const env = { DB, ALLOWED_ORIGINS: "http://localhost:3000" };

const call = async (method, path, player, body) => {
  const res = await worker.fetch(new Request("http://x" + path, { method, headers: { "X-Player": player, "Content-Type": "application/json", Origin: "http://localhost:3000" }, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: res.status, body: await res.json(), res };
};
const id = () => crypto.randomUUID();
const A = id(), B = id(), C = id();
const day = new Date().toISOString().slice(0, 10);
const ref = generateDay(day).ref;

let r = await call("GET", "/api/health", A); assert.equal(r.status, 200);
assert.equal(r.res.headers.get("Access-Control-Allow-Origin"), "http://localhost:3000");
r = await call("GET", "/api/me", "nope"); assert.equal(r.status, 401);

r = await call("POST", "/api/start", A, {}); assert.equal(r.status, 200); const runA = r.body.run;
r = await call("POST", "/api/start", A, {}); assert.equal(r.status, 409, "second daily attempt is refused");
r = await call("GET", `/api/board?day=${day}`, A); assert.equal(r.status, 403, "today's board locked mid-run");

r = await call("POST", "/api/advance", A, { run: runA, password: "a" }); assert.equal(r.status, 422, "rules enforced server-side");
for (let i = 0; i < 10; i++) {
  r = await call("POST", "/api/advance", A, { run: runA, password: ref });
  assert.equal(r.status, 200, "stage " + i + " " + JSON.stringify(r.body));
}
assert.equal(r.body.status, "won");
r = await call("POST", "/api/name", A, { run: runA, name: "  Tester<b>  " }); assert.equal(r.body.name, "Testerb");
r = await call("GET", `/api/board?day=${day}`, A); assert.equal(r.status, 200); assert.equal(r.body.rows[0].password, ref); assert.equal(r.body.rows[0].mine, true);

r = await call("POST", "/api/start", B, {}); const runB = r.body.run;
db.prepare("UPDATE runs SET stage_started_at = stage_started_at - 100000 WHERE id=?").run(runB);
r = await call("POST", "/api/advance", B, { run: runB, password: ref }); assert.equal(r.status, 409, "late submission rejected");
r = await call("GET", "/api/me", B); assert.equal(r.body.status, "lost");
r = await call("GET", `/api/board?day=${day}`, B); assert.equal(r.status, 200, "board unlocks after a loss too");

r = await call("POST", "/api/like", B, { run: runA }); assert.equal(r.body.likes, 1);
r = await call("POST", "/api/like", B, { run: runA }); assert.equal(r.body.likes, 1, "likes are one per player");
r = await call("POST", "/api/like", A, { run: runA }); assert.equal(r.status, 400, "no self-likes");

db.prepare("INSERT INTO runs (id,player_id,day,status,started_at,stage_started_at,password,length,total_ms,name) VALUES ('old','p','2020-01-01','won',0,0,'abc',3,1000,'ghost')").run();
r = await call("GET", "/api/board?day=2020-01-01", C); assert.equal(r.status, 200, "past days open to everyone"); assert.equal(r.body.total, 1);
r = await call("POST", "/api/start", C, {}); r = await call("POST", "/api/advance", C, { run: r.body.run, password: "x".repeat(201) }); assert.equal(r.status, 400);
console.log("all smoke tests passed");
