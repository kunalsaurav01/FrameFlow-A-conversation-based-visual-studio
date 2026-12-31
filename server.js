// Local-only HTTP server. Browser code never receives the API key.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createService } from "./service.js";

const port = Number(process.env.PORT || 3000);
const host = "127.0.0.1:" + port;
const live = process.env.MODE === "live";
let agent;
if (live) {
  if (!process.env.FAL_KEY?.trim())
    throw Error("Add FAL_KEY in .env or switch MODE to practice.");
  const { createFalClient } = await import("@fal-ai/client");
  agent = createFalClient({ credentials: process.env.FAL_KEY }).agent;
}
const run = createService(agent);
const files = {
  "/": "text/html",
  "/style.css": "text/css",
  "/app.js": "text/javascript",
  "/art.js": "text/javascript",
};
let writes = [];
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' https: data:; media-src https:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );
  function json(code, data) {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  }
  if (req.headers.host !== host)
    return json(403, { error: "Use http://" + host });
  try {
    if (req.method === "GET" && Object.hasOwn(files, req.url)) {
      const file = req.url === "/" ? "/index.html" : req.url;
      const buffer = await readFile(
        new URL("./public" + file, import.meta.url),
      );
      res.writeHead(200, {
        "Content-Type": files[req.url] + "; charset=utf-8",
      });
      return res.end(buffer);
    }
    if (req.url === "/mode" && req.method === "GET") return json(200, { live });
    if (req.method !== "POST" || req.url !== "/agent")
      return json(404, { error: "Unknown path" });
    if (
      req.headers.origin !== "http://" + host ||
      req.headers["content-type"] !== "application/json"
    )
      return json(403, { error: "Open the local app again." });
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 64000)
        return json(413, { error: "Please shorten the request." });
    }
    const input = JSON.parse(raw);
    if (input?.live !== live)
      return json(409, {
        error: "Mode changed. Reload the page before continuing.",
      });
    if (input?.action !== "check") {
      writes = writes.filter((t) => Date.now() - t < 60000);
      if (writes.length >= 12)
        return json(429, { error: "Wait a minute before continuing." });
      writes.push(Date.now());
    }
    json(200, await run(input));
  } catch (e) {
    if (e.publicMessage || e instanceof SyntaxError)
      return json(400, { error: e.publicMessage || "Invalid JSON." });
    const code = e.status || e.statusCode;
    console.error("Request failed:", code || e.name);
    const error = {
      401: "Check FAL_KEY and restart.",
      403: "Check the AGENT permission.",
      402: "Check your fal balance.",
      429: "Rate limit reached. Wait a minute.",
      404: "Response unavailable. Check the account or retention period.",
    }[code];
    json(502, {
      error:
        error ||
        "Could not confirm the result. Check your connection and fal activity before generating again.",
    });
  }
}).listen(port, "127.0.0.1", () =>
  console.log(
    "FrameFlow | " + (live ? "LIVE • paid" : "Practice") + " | http://" + host,
  ),
);
