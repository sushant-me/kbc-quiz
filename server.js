/* ============================================================
   Ko Bancha Crorepati? — lightweight server + shared leaderboard
   No dependencies. Serves the static files and a JSON API.
   Run:  node server.js   (or PORT=3000 node server.js)
   ============================================================ */

const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, "scores.json");
const MAX_SCORES = 200;

function readScores() {
  try {
    const arr = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeScores(scores) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(scores, null, 2), "utf8");
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function sendJSON(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(parsed.pathname);

  // ---- GET /api/scores -> sorted leaderboard ----
  if (pathname === "/api/scores" && req.method === "GET") {
    const scores = readScores().sort((a, b) => b.score - a.score);
    sendJSON(res, 200, scores);
    return;
  }

  // ---- POST /api/scores -> save a player ----
  if (pathname === "/api/scores" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 10000) { req.destroy(); }
    });
    req.on("end", () => {
      try {
        const data = JSON.parse(body || "{}");
        const name = String(data.name || "").trim().slice(0, 24);
        const score = Math.max(0, Math.floor(Number(data.score) || 0));
        if (!name) return sendJSON(res, 400, { error: "name required" });

        const entry = { name, score, date: new Date().toISOString() };
        const scores = readScores();
        scores.push(entry);
        scores.sort((a, b) => b.score - a.score);
        const trimmed = scores.slice(0, MAX_SCORES);
        writeScores(trimmed);
        sendJSON(res, 200, trimmed);
      } catch {
        sendJSON(res, 400, { error: "invalid payload" });
      }
    });
    return;
  }

  // ---- static files ----
  let rel = pathname === "/" ? "/index.html" : pathname;
  rel = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
  const full = path.join(ROOT, rel);
  if (!full.startsWith(ROOT)) {
    res.writeHead(403); res.end("Forbidden"); return;
  }
  fs.readFile(full, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log("==============================================");
  console.log("  Ko Bancha Crorepati?  quiz is running");
  console.log(`  Open in your browser:  http://localhost:${PORT}`);
  console.log("==============================================");
});
