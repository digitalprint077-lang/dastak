import { resolveAdminSyncKey } from "../_lib/env-bindings.js";
import { readSiteDisabled, writeSiteDisabled } from "../_lib/site-status.js";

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
  const disabled = await readSiteDisabled(context.env);
  return json({ disabled });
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
  const disabled = Boolean(body?.disabled);
  const saved = await writeSiteDisabled(context.env, disabled);
  if (!saved) return json({ error: "no-store" }, 503);
  return json({ disabled });
}
