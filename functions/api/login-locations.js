import { resolveAdminSyncKey } from "../_lib/env-bindings.js";
import { addLoginLocation, deleteLoginLocation, listLoginLocations } from "../_lib/login-locations.js";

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
  const items = await listLoginLocations(context.env);
  return json({ items });
}

export async function onRequestPost(context) {
  if (!authorized(context.request, context.env)) {
    return new Response("Unauthorized", { status: 401 });
  }
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const saved = await addLoginLocation(context.env, {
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
  if (!saved) return json({ error: "no-store" }, 503);
  return json({ ok: true, location: saved }, 201);
}

export async function onRequestDelete(context) {
  if (!authorized(context.request, context.env)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const id = new URL(context.request.url).searchParams.get("id");
  const ok = await deleteLoginLocation(context.env, id);
  if (!ok) return json({ error: "not-found" }, 404);
  return json({ ok: true });
}
