function getD1(env) {
  return env?.Dastak_binding ?? env?.DB ?? null;
}

let tableReady = false;

async function ensureLocationsTable(db) {
  if (tableReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS login_locations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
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
  const columns = [
    ["browser", "TEXT"],
    ["os", "TEXT"],
    ["device_type", "TEXT"],
    ["language", "TEXT"],
    ["screen", "TEXT"],
    ["user_agent", "TEXT"],
  ];
  for (const [name, type] of columns) {
    try {
      await db.prepare(`ALTER TABLE login_locations ADD COLUMN ${name} ${type}`).run();
    } catch {
      /* column already exists */
    }
  }
  tableReady = true;
}

function cleanText(value, max = 160) {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!text) return null;
  return text.slice(0, max);
}

function cleanLocation(input) {
  const latitude = Number(input?.latitude);
  const longitude = Number(input?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  const accuracy = Number(input?.accuracy);
  const capturedAt = String(input?.capturedAt || new Date().toISOString());
  return {
    latitude,
    longitude,
    accuracy: Number.isFinite(accuracy) ? accuracy : null,
    capturedAt,
    browser: cleanText(input?.browser ?? input?.Browser, 80),
    os: cleanText(input?.os ?? input?.OS, 80),
    deviceType: cleanText(input?.deviceType ?? input?.device_type, 40),
    language: cleanText(input?.language, 40),
    screen: cleanText(input?.screen, 40),
    userAgent: cleanText(input?.userAgent ?? input?.user_agent, 240),
  };
}

function normalizeRow(row) {
  if (!row || typeof row !== "object") return row;
  return {
    id: row.id,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracy: row.accuracy,
    capturedAt: row.capturedAt ?? row.captured_at,
    browser: row.browser ?? null,
    os: row.os ?? null,
    deviceType: row.deviceType ?? row.device_type ?? null,
    language: row.language ?? null,
    screen: row.screen ?? null,
    userAgent: row.userAgent ?? row.user_agent ?? null,
  };
}

export async function addLoginLocation(env, input) {
  const location = cleanLocation(input);
  const db = getD1(env);
  if (!location || !db) return null;
  await ensureLocationsTable(db);
  try {
    await db
      .prepare(
        `INSERT INTO login_locations (
          latitude, longitude, accuracy, captured_at,
          browser, os, device_type, language, screen, user_agent
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        location.latitude,
        location.longitude,
        location.accuracy,
        location.capturedAt,
        location.browser,
        location.os,
        location.deviceType,
        location.language,
        location.screen,
        location.userAgent
      )
      .run();
  } catch {
    tableReady = false;
    await ensureLocationsTable(db);
    await db
      .prepare(
        `INSERT INTO login_locations (
          latitude, longitude, accuracy, captured_at,
          browser, os, device_type, language, screen, user_agent
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        location.latitude,
        location.longitude,
        location.accuracy,
        location.capturedAt,
        location.browser,
        location.os,
        location.deviceType,
        location.language,
        location.screen,
        location.userAgent
      )
      .run();
  }
  return location;
}

export async function deleteLoginLocation(env, id) {
  const rowId = Number(id);
  const db = getD1(env);
  if (!db || !Number.isFinite(rowId) || rowId <= 0) return false;
  try {
    await ensureLocationsTable(db);
    const result = await db.prepare(`DELETE FROM login_locations WHERE id = ?`).bind(rowId).run();
    return Number(result?.meta?.changes ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function listLoginLocations(env, limit = 30) {
  const db = getD1(env);
  if (!db) return [];
  try {
    await ensureLocationsTable(db);
    let result;
    try {
      result = await db
        .prepare(
          `SELECT
            id,
            latitude,
            longitude,
            accuracy,
            captured_at AS capturedAt,
            browser,
            os,
            device_type AS deviceType,
            language,
            screen,
            user_agent AS userAgent
           FROM login_locations
           ORDER BY id DESC
           LIMIT ?`
        )
        .bind(Math.min(Math.max(Number(limit) || 30, 1), 100))
        .all();
    } catch {
      result = await db
        .prepare(
          `SELECT id, latitude, longitude, accuracy, captured_at AS capturedAt
           FROM login_locations
           ORDER BY id DESC
           LIMIT ?`
        )
        .bind(Math.min(Math.max(Number(limit) || 30, 1), 100))
        .all();
    }
    return (result?.results ?? []).map(normalizeRow);
  } catch {
    return [];
  }
}
