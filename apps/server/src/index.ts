import "./config/load-env.js";
import { createServer } from "node:http";
import {
  readMeterBasicSnapshot,
  readMeterInfoSnapshot,
  readMeterInstantSnapshot,
  readMeterMainStatusSnapshot,
} from "./meter/client.js";
import { checkMeterPortAndDevice } from "./meter/port-check.js";

const port = Number(process.env.PORT ?? 3001);
let lastMeterCheckJson = JSON.stringify({
  ok: false,
  details: "Meter check has not been run yet.",
});

const server = createServer(async (req, res) => {
  const url = req.url ?? "/";
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (url === "/health" && req.method === "GET") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }

  if (url === "/meter/check" && req.method === "GET") {
    const check = await checkMeterPortAndDevice();
    lastMeterCheckJson = JSON.stringify(check);
    res.writeHead(check.ok ? 200 : 503, {
      "content-type": "application/json; charset=utf-8",
    });
    res.end(lastMeterCheckJson);
    return;
  }

  if (url === "/meter/check/last" && req.method === "GET") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    res.end(lastMeterCheckJson);
    return;
  }

  if (url === "/meter/read/basic" && req.method === "GET") {
    try {
      const snapshot = await readMeterBasicSnapshot();
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, snapshot }));
    } catch (error) {
      res.writeHead(503, { "content-type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
    return;
  }

  if (url === "/meter/instant" && req.method === "GET") {
    try {
      const snapshot = await readMeterInstantSnapshot();
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, snapshot }));
    } catch (error) {
      res.writeHead(503, { "content-type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
    return;
  }

  if (url === "/meter/info" && req.method === "GET") {
    try {
      const snapshot = await readMeterInfoSnapshot();
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, snapshot }));
    } catch (error) {
      res.writeHead(503, { "content-type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
    return;
  }

  if (url === "/meter/main-status" && req.method === "GET") {
    try {
      const snapshot = await readMeterMainStatusSnapshot();
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, snapshot }));
    } catch (error) {
      res.writeHead(503, { "content-type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
    return;
  }

  res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
  res.end(
    JSON.stringify({
      status: "ok",
      message: "Server is running",
      endpoints: [
        "/health",
        "/meter/check",
        "/meter/check/last",
        "/meter/read/basic",
        "/meter/instant",
        "/meter/info",
        "/meter/main-status",
      ],
    }),
  );
});

server.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
  console.log("Run meter check: GET /meter/check");
});
