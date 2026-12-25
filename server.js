import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { change, seed } from "./model.js";
const db = process.env.DATABASE_URL
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL })
  : null;
if (db) {
  await db.query(
    "CREATE TABLE IF NOT EXISTS foundry (id int primary key, catalog jsonb NOT NULL)",
  );
  await db.query("INSERT INTO foundry VALUES (1,$1) ON CONFLICT DO NOTHING", [
    seed(),
  ]);
}
const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript"]],
  ["/app.css", ["app.css", "text/css"]],
]);
createServer(async (req, res) => {
  function reply(status, obj) {
    res.writeHead(status, {
      "content-type": "application/json",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify(obj));
  }
  try {
    if (files.has(req.url)) {
      const [name, type] = files.get(req.url);
      const data = await readFile("dist/" + name);
      res.writeHead(200, { "content-type": type });
      return res.end(data);
    }
    if (!db || req.url !== "/api/catalog")
      return reply(404, { error: "Unavailable" });
    const { catalog } = (
      await db.query("SELECT catalog FROM foundry WHERE id=1")
    ).rows[0];
    if (req.method === "GET") return reply(200, catalog);
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json"
    )
      return reply(400, { error: "Expected a JSON POST" });
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 1000000)
        return reply(413, { error: "Request too large" });
    }
    const conflict = () =>
      reply(409, {
        error: "The catalog changed. Reload to see the latest records.",
      });
    let next;
    try {
      const command = JSON.parse(raw);
      if (command.version !== catalog.version) return conflict();
      next = change(catalog, command);
    } catch (e) {
      return reply(422, { error: e.message });
    }
    const result = await db.query(
      "UPDATE foundry SET catalog=$1 WHERE id=1 AND (catalog->>'version')::int=$2",
      [next, catalog.version],
    );
    return result.rowCount ? reply(200, next) : conflict();
  } catch {
    reply(500, { error: "Catalog unavailable" });
  }
}).listen(3000, process.env.HOST || "127.0.0.1");
