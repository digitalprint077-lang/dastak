/**
 * Local /api mock for Next.js dev. Does not modify Cloudflare Worker/functions.
 * Port 5179 — Next rewrites /api/* here during `next dev`.
 */
import http from "node:http";
import { URL } from "node:url";

const PORT = Number(process.env.DASTAK_API_PORT || 5180);
const ADMIN_KEY = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || process.env.VITE_ADMIN_PASSWORD || "dastak-admin";

const store = {
  siteDisabled: false,
  recordsDisabled: false,
  certificates: new Map(),
  permits: new Map(),
  rta: new Map(),
  renewals: new Map(),
  arms: new Map(),
  loginLocations: [],
  scanEvents: [],
};

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, X-Admin-Sync-Key",
    "Access-Control-Allow-Methods": "GET,PUT,POST,DELETE,OPTIONS",
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function requireAdmin(req, res) {
  if (req.headers["x-admin-sync-key"] !== ADMIN_KEY) {
    json(res, 401, { error: "Unauthorized" });
    return false;
  }
  return true;
}

function listFrom(map) {
  return [...map.values()];
}

function findIn(map, slug) {
  if (map.has(slug)) return map.get(slug);
  return (
    [...map.values()].find((row) => {
      const values = row.values || {};
      return Object.values(values).some((value) => String(value).trim() === slug);
    }) || null
  );
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
  const path = url.pathname;
  const method = req.method || "GET";

  if (method === "OPTIONS") {
    json(res, 204, {});
    return;
  }

  if (path === "/api/site-status") {
    if (method === "GET") {
      json(res, 200, { disabled: store.siteDisabled, recordsDisabled: store.recordsDisabled });
      return;
    }
    if (method === "PUT") {
      if (!requireAdmin(req, res)) return;
      const body = JSON.parse((await readBody(req)) || "{}");
      if (typeof body.disabled === "boolean") store.siteDisabled = body.disabled;
      if (typeof body.recordsDisabled === "boolean") store.recordsDisabled = body.recordsDisabled;
      json(res, 200, { disabled: store.siteDisabled, recordsDisabled: store.recordsDisabled });
      return;
    }
  }

  if (path === "/api/login-locations") {
    if (!requireAdmin(req, res)) return;
    if (method === "GET") {
      json(res, 200, { items: store.loginLocations });
      return;
    }
    if (method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}");
      const row = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...body };
      store.loginLocations.unshift(row);
      json(res, 200, row);
      return;
    }
    if (method === "DELETE") {
      const id = url.searchParams.get("id");
      store.loginLocations = store.loginLocations.filter((row) => row.id !== id);
      json(res, 200, { ok: true });
      return;
    }
  }

  if (path === "/api/scan-events") {
    if (method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}");
      const row = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...body };
      store.scanEvents.unshift(row);
      json(res, 200, row);
      return;
    }
    if (!requireAdmin(req, res)) return;
    if (method === "GET") {
      json(res, 200, { items: store.scanEvents });
      return;
    }
    if (method === "DELETE") {
      const id = url.searchParams.get("id");
      store.scanEvents = store.scanEvents.filter((row) => row.id !== id);
      json(res, 200, { ok: true });
      return;
    }
  }

  if (path === "/api/certificates" && method === "GET") {
    if (!requireAdmin(req, res)) return;
    json(res, 200, { items: listFrom(store.certificates) });
    return;
  }

  let m = path.match(/^\/api\/certificate\/([^/]+)$/);
  if (m) {
    const slug = decodeURIComponent(m[1]);
    if (method === "GET") {
      const row = findIn(store.certificates, slug);
      if (!row) {
        json(res, 404, { error: "Not found" });
        return;
      }
      json(res, 200, row);
      return;
    }
    if (method === "PUT") {
      if (!requireAdmin(req, res)) return;
      const body = JSON.parse((await readBody(req)) || "{}");
      const token = body.token || slug;
      const row = { ...body, token };
      store.certificates.set(token, row);
      json(res, 200, row);
      return;
    }
    if (method === "DELETE") {
      if (!requireAdmin(req, res)) return;
      store.certificates.delete(slug);
      json(res, 200, { ok: true });
      return;
    }
  }

  const collections = [
    ["permits", "permit", store.permits],
    ["rta-permits", "rta-permit", store.rta],
    ["pta-renewals", "pta-renewal", store.renewals],
    ["arms-licenses", "arms-license", store.arms],
  ];

  for (const [listPath, itemPath, map] of collections) {
    if (path === `/api/${listPath}` && method === "GET") {
      if (!requireAdmin(req, res)) return;
      json(res, 200, { items: listFrom(map) });
      return;
    }
    m = path.match(new RegExp(`^/api/${itemPath}/([^/]+)$`));
    if (m) {
      const slug = decodeURIComponent(m[1]);
      if (method === "GET") {
        const row = findIn(map, slug);
        if (!row) {
          json(res, 404, { error: "Not found" });
          return;
        }
        json(res, 200, row);
        return;
      }
      if (method === "PUT") {
        if (!requireAdmin(req, res)) return;
        const body = JSON.parse((await readBody(req)) || "{}");
        const token = body.token || slug;
        const row = { ...body, token };
        map.set(token, row);
        json(res, 200, row);
        return;
      }
      if (method === "DELETE") {
        if (!requireAdmin(req, res)) return;
        map.delete(slug);
        json(res, 200, { ok: true });
        return;
      }
    }
  }

  if (path === "/api/publish-health") {
    json(res, 200, { ok: true, d1: false, local: true });
    return;
  }

  json(res, 404, { error: "Not found", path });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[dastak local-api] http://127.0.0.1:${PORT}`);
});
