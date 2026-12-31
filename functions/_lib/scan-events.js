function getD1(env) {
  return env?.Dastak_binding ?? env?.DB ?? null;
}

let tableReady = false;

const KINDS = new Set(["certificate", "permit", "rta_permit", "pta_renewal", "arms_license"]);

async function ensureScanEventsTable(db) {
  if (tableReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS scan_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL,
        token TEXT NOT NULL,
        label TEXT,
        tracking_id TEXT,
        latitude REAL,
        longitude REAL,
        accuracy REAL,
        captured_at TEXT NOT NULL,
        browser TEXT,
        os TEXT,
        device_type TEXT,
        language TEXT,
        screen TEXT,
        user_agent TEXT
      )`
    )
    .run();
  tableReady = true;
}

function cleanText(value, max = 160) {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!text) return null;
  return text.slice(0, max);
}

function deviceFromUserAgent(userAgent) {
  const ua = String(userAgent || "");
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "Tablet";
  if (/Android|iPhone|iPod|Mobile/i.test(ua)) return "Phone";
  return ua ? "Desktop" : null;
}

function readLocation(input) {
  const latitude = Number(input?.latitude);
  const longitude = Number(input?.longitude);
  const hasLocation =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;
  const accuracy = Number(input?.accuracy);
  return {
    latitude: hasLocation ? latitude : null,
    longitude: hasLocation ? longitude : null,
    accuracy: hasLocation && Number.isFinite(accuracy) ? accuracy : null,
    hasLocation,
  };
}

function cleanScan(input) {
  const kind = cleanText(input?.kind, 40);
  const token = cleanText(input?.token, 120);
  if (!kind || !KINDS.has(kind) || !token) return null;

  const location = readLocation(input);
  const userAgent = cleanText(input?.userAgent ?? input?.user_agent, 240);
  const deviceType =
    cleanText(input?.deviceType ?? input?.device_type ?? input?.deviceLabel, 40) || deviceFromUserAgent(userAgent);

  return {
    kind,
    token,
    label: cleanText(input?.label, 160),
    trackingId: cleanText(input?.trackingId ?? input?.tracking_id, 120),
    latitude: location.latitude,
    longitude: location.longitude,
    accuracy: location.accuracy,
    capturedAt: String(input?.capturedAt || new Date().toISOString()),
    browser: cleanText(input?.browser, 80),
    os: cleanText(input?.os, 80),
    deviceType,
    language: cleanText(input?.language, 40),
    screen: cleanText(input?.screen, 40),
    userAgent,
  };
}

function normalizeRow(row) {
  if (!row || typeof row !== "object") return row;
  return {
    id: row.id,
    kind: row.kind,
    token: row.token,
    label: row.label ?? null,
    trackingId: row.trackingId ?? row.tracking_id ?? null,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracy: row.accuracy,
    capturedAt: row.capturedAt ?? row.captured_at,
    browser: row.browser ?? null,
    os: row.os ?? null,
    deviceType: row.deviceType ?? row.device_type ?? deviceFromUserAgent(row.userAgent ?? row.user_agent) ?? null,
    language: row.language ?? null,
    screen: row.screen ?? null,
    userAgent: row.userAgent ?? row.user_agent ?? null,
  };
}

export async function addScanEvent(env, input) {
  const scan = cleanScan(input);
  const db = getD1(env);
  if (!scan || !db) return null;
  await ensureScanEventsTable(db);
  const result = await db
    .prepare(
      `INSERT INTO scan_events (
        kind, token, label, tracking_id,
        latitude, longitude, accuracy, captured_at,
        browser, os, device_type, language, screen, user_agent
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      scan.kind,
      scan.token,
      scan.label,
      scan.trackingId,
      scan.latitude,
      scan.longitude,
      scan.accuracy,
      scan.capturedAt,
      scan.browser,
      scan.os,
      scan.deviceType,
      scan.language,
      scan.screen,
      scan.userAgent
    )
    .run();
  return { ...scan, id: result?.meta?.last_row_id ?? null };
}

export async function updateScanLocation(env, input) {
  const rowId = Number(input?.id);
  const kind = cleanText(input?.kind, 40);
  const token = cleanText(input?.token, 120);
  const location = readLocation(input);
  const db = getD1(env);
  if (!db || !Number.isFinite(rowId) || rowId <= 0 || !kind || !KINDS.has(kind) || !token || !location.hasLocation) {
    return false;
  }
  try {
    await ensureScanEventsTable(db);
    const result = await db
      .prepare(
        `UPDATE scan_events
         SET latitude = ?, longitude = ?, accuracy = ?
         WHERE id = ? AND kind = ? AND token = ?`
      )
      .bind(location.latitude, location.longitude, location.accuracy, rowId, kind, token)
      .run();
    return Number(result?.meta?.changes ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function deleteScanEvent(env, id) {
  const rowId = Number(id);
  const db = getD1(env);
  if (!db || !Number.isFinite(rowId) || rowId <= 0) return false;
  try {
    await ensureScanEventsTable(db);
    const result = await db.prepare(`DELETE FROM scan_events WHERE id = ?`).bind(rowId).run();
    return Number(result?.meta?.changes ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function listScanEvents(env, limit = 40) {
  const db = getD1(env);
  if (!db) return [];
  try {
    await ensureScanEventsTable(db);
    const result = await db
      .prepare(
        `SELECT
          id, kind, token, label,
          tracking_id AS trackingId,
          latitude, longitude, accuracy,
          captured_at AS capturedAt,
          browser, os,
          device_type AS deviceType,
          language, screen,
          user_agent AS userAgent
         FROM scan_events
         ORDER BY id DESC
         LIMIT ?`
      )
      .bind(Math.min(Math.max(Number(limit) || 40, 1), 100))
      .all();
    return (result?.results ?? []).map(normalizeRow);
  } catch {
    return [];
  }
}
