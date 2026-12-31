import { resolveAdminSyncKey } from "../_lib/env-bindings.js";
import { addScanEvent, deleteScanEvent, listScanEvents, updateScanLocation } from "../_lib/scan-events.js";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function authorized(request, env) {
  const expected = resolveAdminSyncKey(env) || "dastak-admin";
  return request.headers.get("X-Admin-Sync-Key") === expected;
}

export async function onRequestGet(context) {
  if (!authorized(context.request, context.env)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const items = await listScanEvents(context.env);
  return json({ items });
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const saved = await addScanEvent(context.env, {
    kind: body?.kind,
    token: body?.token,
    label: body?.label,
    trackingId: body?.trackingId,
    latitude: body?.latitude,
    longitude: body?.longitude,
    accuracy: body?.accuracy,
    browser: body?.browser,
    os: body?.os,
    deviceType: body?.deviceType,
    language: body?.language,
    screen: body?.screen,
    userAgent: body?.userAgent,
    capturedAt: new Date().toISOString(),
  });
  if (!saved) return json({ error: "invalid" }, 400);
  return json({ ok: true, scan: saved }, 201);
}

export async function onRequestPatch(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const ok = await updateScanLocation(context.env, {
    id: body?.id,
    kind: body?.kind,
    token: body?.token,
    latitude: body?.latitude,
    longitude: body?.longitude,
    accuracy: body?.accuracy,
  });
  if (!ok) return json({ error: "invalid" }, 400);
  return json({ ok: true });
}

export async function onRequestDelete(context) {
  if (!authorized(context.request, context.env)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const id = new URL(context.request.url).searchParams.get("id");
  const ok = await deleteScanEvent(context.env, id);
  if (!ok) return json({ error: "not-found" }, 404);
  return json({ ok: true });
}
