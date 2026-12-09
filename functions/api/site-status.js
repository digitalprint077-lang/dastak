import { resolveAdminSyncKey } from "../_lib/env-bindings.js";
import { readSiteStatus, writeSiteStatus } from "../_lib/site-status.js";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export async function onRequestGet(context) {
  return json(await readSiteStatus(context.env));
}

export async function onRequestPut(context) {
  const expected = resolveAdminSyncKey(context.env) || "dastak-admin";
  if (context.request.headers.get("X-Admin-Sync-Key") !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const patch = {};
  if (typeof body?.disabled === "boolean") patch.disabled = body.disabled;
  if (typeof body?.recordsDisabled === "boolean") patch.recordsDisabled = body.recordsDisabled;
  if (!Object.keys(patch).length) return json({ error: "empty" }, 400);
  const saved = await writeSiteStatus(context.env, patch);
  if (!saved) return json({ error: "no-store" }, 503);
  return json(saved);
}
