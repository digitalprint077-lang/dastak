import { defineConfig, loadEnv } from "vite";
import fs from "node:fs";
import path from "node:path";
import { readMergedPublishedBundle, writeCertificateToPublic } from "./scripts/lib/publish-files.mjs";

function mergePublishedCertificatesPlugin() {
  return {
    name: "merge-published-certificates",
    transformIndexHtml(html) {
      const bundle = readMergedPublishedBundle();
      const lite = {
        version: 1,
        updatedAt: bundle.updatedAt,
        count: Object.keys(bundle.certificates || {}).length,
        certificates: {},
      };
      const json = JSON.stringify(lite).replace(/</g, "\\u003c");
      const tag = `<script type="application/json" id="dastak-published-bootstrap">${json}</script>`;
      return html.replace("</head>", `${tag}\n</head>`);
    },
    closeBundle() {
      const outPath = path.join(process.cwd(), "dist", "published-certificates.json");
      const bundle = readMergedPublishedBundle();
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, `${JSON.stringify(bundle, null, 2)}\n`);
    },
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      const adminKey = env.VITE_ADMIN_PASSWORD || "dastak-admin";

      const readBody = (req) =>
        new Promise((resolve, reject) => {
          const chunks = [];
          req.on("data", (chunk) => chunks.push(chunk));
          req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
          req.on("error", reject);
        });

      const localPermits = new Map();
      const localRtaPermits = new Map();
      const localPtaRenewals = new Map();
      const localArmsLicenses = new Map();
      let siteDisabled = false;
      let recordsDisabled = false;
      const loginLocations = [];
      const scanEvents = [];
      const SCAN_KINDS = new Set(["certificate", "permit", "rta_permit", "pta_renewal", "arms_license"]);

      const permitListPayload = (store) =>
        [...store.values()].map((row) => ({
          token: row.token,
          status: row.status,
          holder: row.values?.["Permit Holder"] || "—",
          permitNo: row.values?.["Route Permit No"] || "—",
          registration: row.values?.["Vehicle Registration No"] || "—",
          trackingId: row.values?.["Tracking ID"] || "",
          district: row.values?.District || "",
          issueDate: row.values?.["Issue Date"] || "",
          expiryDate: row.values?.["Expiry Date"] || "",
          updatedAt: new Date().toISOString(),
        }));

      const findStoredPermit = (store, slug) =>
        store.get(slug) ||
        [...store.values()].find(
          (row) =>
            row.values?.["Tracking ID"] === slug ||
            row.values?.["Route Permit No"] === slug ||
            row.values?.["Vehicle Registration No"] === slug
        );

      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0] || "";
        if (url === "/api/login-locations" && (req.method === "GET" || req.method === "POST" || req.method === "DELETE")) {
          if (req.headers["x-admin-sync-key"] !== adminKey) {
            res.statusCode = 401;
            res.end("Unauthorized");
            return;
          }
          if (req.method === "GET") {
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "no-store");
            res.end(JSON.stringify({ items: loginLocations }));
            return;
          }
          if (req.method === "DELETE") {
            const id = Number(new URL(req.url, "http://localhost").searchParams.get("id"));
            const index = loginLocations.findIndex((row) => Number(row.id) === id);
            if (index < 0) {
              res.statusCode = 404;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ error: "not-found" }));
              return;
            }
            loginLocations.splice(index, 1);
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "no-store");
            res.end(JSON.stringify({ ok: true }));
            return;
          }
          let body = {};
          try {
            body = JSON.parse((await readBody(req)) || "{}");
          } catch {
            res.statusCode = 400;
            res.end("Bad request");
            return;
          }
          const latitude = Number(body.latitude);
          const longitude = Number(body.longitude);
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            res.statusCode = 400;
            res.end("Bad request");
            return;
          }
          const accuracy = Number(body.accuracy);
          const clean = (value, max = 160) => {
            const text = String(value ?? "").trim().replace(/\s+/g, " ");
            return text ? text.slice(0, max) : null;
          };
          loginLocations.unshift({
            id: Date.now(),
            latitude,
            longitude,
            accuracy: Number.isFinite(accuracy) ? accuracy : null,
            capturedAt: new Date().toISOString(),
            browser: clean(body.browser, 80),
            os: clean(body.os, 80),
            deviceType: clean(body.deviceType, 40),
            language: clean(body.language, 40),
            screen: clean(body.screen, 40),
            userAgent: clean(body.userAgent, 240),
          });
          loginLocations.splice(30);
          res.statusCode = 201;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify({ ok: true }));
          return;
        }
        if (url === "/api/scan-events" && (req.method === "GET" || req.method === "POST" || req.method === "DELETE")) {
          const clean = (value, max = 160) => {
            const text = String(value ?? "").trim().replace(/\s+/g, " ");
            return text ? text.slice(0, max) : null;
          };
          if (req.method === "GET") {
            if (req.headers["x-admin-sync-key"] !== adminKey) {
              res.statusCode = 401;
              res.end("Unauthorized");
              return;
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "no-store");
            res.end(JSON.stringify({ items: scanEvents }));
            return;
          }
          if (req.method === "DELETE") {
            if (req.headers["x-admin-sync-key"] !== adminKey) {
              res.statusCode = 401;
              res.end("Unauthorized");
              return;
            }
            const id = Number(new URL(req.url, "http://localhost").searchParams.get("id"));
            const index = scanEvents.findIndex((row) => Number(row.id) === id);
            if (index < 0) {
              res.statusCode = 404;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ error: "not-found" }));
              return;
            }
            scanEvents.splice(index, 1);
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "no-store");
            res.end(JSON.stringify({ ok: true }));
            return;
          }
          let body = {};
          try {
            body = JSON.parse((await readBody(req)) || "{}");
          } catch {
            res.statusCode = 400;
            res.end("Bad request");
            return;
          }
          const kind = clean(body.kind, 40);
          const token = clean(body.token, 120);
          if (!kind || !token || !SCAN_KINDS.has(kind)) {
            res.statusCode = 400;
            res.end("Bad request");
            return;
          }
          const latitude = Number(body.latitude);
          const longitude = Number(body.longitude);
          const hasLocation =
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= -90 &&
            latitude <= 90 &&
            longitude >= -180 &&
            longitude <= 180;
          const accuracy = Number(body.accuracy);
          scanEvents.unshift({
            id: Date.now(),
            kind,
            token,
            label: clean(body.label, 160),
            trackingId: clean(body.trackingId, 120),
            latitude: hasLocation ? latitude : null,
            longitude: hasLocation ? longitude : null,
            accuracy: hasLocation && Number.isFinite(accuracy) ? accuracy : null,
            capturedAt: new Date().toISOString(),
            browser: clean(body.browser, 80),
            os: clean(body.os, 80),
            deviceType: clean(body.deviceType, 40),
            language: clean(body.language, 40),
            screen: clean(body.screen, 40),
            userAgent: clean(body.userAgent, 240),
          });
          scanEvents.splice(40);
          res.statusCode = 201;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify({ ok: true }));
          return;
        }
        if (url === "/api/site-status" && req.method === "GET") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify({ disabled: siteDisabled, recordsDisabled }));
          return;
        }
        if (url === "/api/site-status" && req.method === "PUT") {
          if (req.headers["x-admin-sync-key"] !== adminKey) {
            res.statusCode = 401;
            res.end("Unauthorized");
            return;
          }
          let body = {};
          try {
            body = JSON.parse((await readBody(req)) || "{}");
          } catch {
            res.statusCode = 400;
            res.end("Bad request");
            return;
          }
          if (typeof body.disabled !== "boolean" && typeof body.recordsDisabled !== "boolean") {
            res.statusCode = 400;
            res.end("Bad request");
            return;
          }
          if (typeof body.disabled === "boolean") siteDisabled = body.disabled;
          if (typeof body.recordsDisabled === "boolean") recordsDisabled = body.recordsDisabled;
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify({ disabled: siteDisabled, recordsDisabled }));
          return;
        }
        if (url === "/api/permits" && req.method === "GET") {
          const items = [...localPermits.values()].map((row) => ({
            token: row.token,
            status: row.status,
            holder: row.values?.["Permit Holder"] || "—",
            permitNo: row.values?.["Route Permit No"] || "—",
            registration: row.values?.["Vehicle Registration No"] || "—",
            trackingId: row.values?.["Tracking ID"] || "",
            district: row.values?.District || "",
            issueDate: row.values?.["Issue Date"] || "",
            expiryDate: row.values?.["Expiry Date"] || "",
            updatedAt: new Date().toISOString(),
          }));
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ version: 1, items }));
          return;
        }
        if (url.startsWith("/api/permit/")) {
          const slug = decodeURIComponent(url.replace(/^\/api\/permit\//, "").split("?")[0]);
          if (req.method === "GET") {
            const hit =
              localPermits.get(slug) ||
              [...localPermits.values()].find(
                (row) =>
                  row.values?.["Tracking ID"] === slug ||
                  row.values?.["Route Permit No"] === slug ||
                  row.values?.["Vehicle Registration No"] === slug
              );
            if (!hit) {
              res.statusCode = 404;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ error: "not_found" }));
              return;
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(hit));
            return;
          }
          if (req.method === "PUT") {
            if (req.headers["x-admin-sync-key"] !== adminKey) {
              res.statusCode = 401;
              res.end("Unauthorized");
              return;
            }
            try {
              const incoming = JSON.parse(await readBody(req));
              localPermits.set(slug, {
                token: slug,
                status: incoming.status || "Issued",
                values: incoming.values || {},
              });
              res.statusCode = 204;
              res.setHeader("X-Publish-Via", "local");
              res.end();
            } catch (err) {
              res.statusCode = 500;
              res.end(String(err?.message || err));
            }
            return;
          }
          if (req.method === "DELETE") {
            localPermits.delete(slug);
            res.statusCode = 204;
            res.end();
            return;
          }
        }
        if (url === "/api/rta-permits" && req.method === "GET") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ version: 1, items: permitListPayload(localRtaPermits) }));
          return;
        }
        if (url.startsWith("/api/rta-permit/")) {
          const slug = decodeURIComponent(url.replace(/^\/api\/rta-permit\//, "").split("?")[0]);
          if (req.method === "GET") {
            const hit = findStoredPermit(localRtaPermits, slug);
            if (!hit) {
              res.statusCode = 404;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ error: "not_found" }));
              return;
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(hit));
            return;
          }
          if (req.method === "PUT") {
            if (req.headers["x-admin-sync-key"] !== adminKey) {
              res.statusCode = 401;
              res.end("Unauthorized");
              return;
            }
            try {
              const incoming = JSON.parse(await readBody(req));
              localRtaPermits.set(slug, {
                token: slug,
                status: incoming.status || "Issued",
                values: incoming.values || {},
              });
              res.statusCode = 204;
              res.setHeader("X-Publish-Via", "local");
              res.end();
            } catch (err) {
              res.statusCode = 500;
              res.end(String(err?.message || err));
            }
            return;
          }
          if (req.method === "DELETE") {
            localRtaPermits.delete(slug);
            res.statusCode = 204;
            res.end();
            return;
          }
        }
        if (url === "/api/pta-renewals" && req.method === "GET") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ version: 1, items: permitListPayload(localPtaRenewals) }));
          return;
        }
        if (url.startsWith("/api/pta-renewal/")) {
          const slug = decodeURIComponent(url.replace(/^\/api\/pta-renewal\//, "").split("?")[0]);
          if (req.method === "GET") {
            const hit = findStoredPermit(localPtaRenewals, slug);
            if (!hit) {
              res.statusCode = 404;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ error: "not_found" }));
              return;
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(hit));
            return;
          }
          if (req.method === "PUT") {
            if (req.headers["x-admin-sync-key"] !== adminKey) {
              res.statusCode = 401;
              res.end("Unauthorized");
              return;
            }
            try {
              const incoming = JSON.parse(await readBody(req));
              localPtaRenewals.set(slug, {
                token: slug,
                status: incoming.status || "Issued",
                values: incoming.values || {},
              });
              res.statusCode = 204;
              res.setHeader("X-Publish-Via", "local");
              res.end();
            } catch (err) {
              res.statusCode = 500;
              res.end(String(err?.message || err));
            }
            return;
          }
          if (req.method === "DELETE") {
            localPtaRenewals.delete(slug);
            res.statusCode = 204;
            res.end();
            return;
          }
        }
        if (url === "/api/arms-licenses" && req.method === "GET") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              version: 1,
              items: [...localArmsLicenses.values()].map((row) => ({
                token: row.token,
                status: row.status,
                holder: row.values?.Name || "—",
                licenseNo: row.values?.["License No"] || "—",
                trackingId: row.values?.["Tracking ID"] || "",
                district: row.values?.District || "",
                issueDate: row.values?.["Issue Date"] || "",
                expiryDate: row.values?.["Expiry Date"] || "",
                updatedAt: new Date().toISOString(),
              })),
            })
          );
          return;
        }
        if (url.startsWith("/api/arms-license/")) {
          const slug = decodeURIComponent(url.replace(/^\/api\/arms-license\//, "").split("?")[0]);
          const findArms = (id) =>
            localArmsLicenses.get(id) ||
            [...localArmsLicenses.values()].find(
              (row) =>
                row.values?.["Tracking ID"] === id ||
                row.values?.["License No"] === id ||
                String(row.values?.CNIC ?? "").replace(/\D/g, "") === String(id).replace(/\D/g, "")
            );
          if (req.method === "GET") {
            const hit = findArms(slug);
            if (!hit) {
              res.statusCode = 404;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ error: "not_found" }));
              return;
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(hit));
            return;
          }
          if (req.method === "PUT") {
            if (req.headers["x-admin-sync-key"] !== adminKey) {
              res.statusCode = 401;
              res.end("Unauthorized");
              return;
            }
            try {
              const incoming = JSON.parse(await readBody(req));
              localArmsLicenses.set(slug, {
                token: slug,
                status: incoming.status || "Issued",
                values: incoming.values || {},
              });
              res.statusCode = 204;
              res.setHeader("X-Publish-Via", "local");
              res.end();
            } catch (err) {
              res.statusCode = 500;
              res.end(String(err?.message || err));
            }
            return;
          }
          if (req.method === "DELETE") {
            localArmsLicenses.delete(slug);
            res.statusCode = 204;
            res.end();
            return;
          }
        }
        next();
      });

      server.middlewares.use(async (req, res, next) => {
        if (req.method !== "PUT" || !req.url?.startsWith("/api/certificate/")) {
          next();
          return;
        }
        if (req.headers["x-admin-sync-key"] !== adminKey) {
          res.statusCode = 401;
          res.end("Unauthorized");
          return;
        }
        const slug = decodeURIComponent(req.url.replace(/^\/api\/certificate\//, "").split("?")[0]);
        if (!slug) {
          res.statusCode = 400;
          res.end("Bad request");
          return;
        }
        try {
          const incoming = JSON.parse(await readBody(req));
          writeCertificateToPublic(process.cwd(), slug, {
            status: incoming.status || "Issued",
            values: incoming.values || {},
          });
          res.statusCode = 204;
          res.setHeader("X-Publish-Via", "local");
          res.end();
        } catch (err) {
          res.statusCode = 500;
          res.end(String(err?.message || err));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [mergePublishedCertificatesPlugin()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 5173,
    strictPort: true,
  },
});
