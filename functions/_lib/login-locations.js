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
        captured_at TEXT NOT NULL
      )`
    )
    .run();
  tableReady = true;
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
  };
}

export async function addLoginLocation(env, input) {
  const location = cleanLocation(input);
  const db = getD1(env);
  if (!location || !db) return null;
  await ensureLocationsTable(db);
  await db
    .prepare(
      `INSERT INTO login_locations (latitude, longitude, accuracy, captured_at)
       VALUES (?, ?, ?, ?)`
    )
    .bind(location.latitude, location.longitude, location.accuracy, location.capturedAt)
    .run();
  return location;
}

export async function listLoginLocations(env, limit = 30) {
  const db = getD1(env);
  if (!db) return [];
  try {
    await ensureLocationsTable(db);
    const result = await db
      .prepare(
        `SELECT id, latitude, longitude, accuracy, captured_at AS capturedAt
         FROM login_locations
         ORDER BY id DESC
         LIMIT ?`
      )
      .bind(Math.min(Math.max(Number(limit) || 30, 1), 100))
      .all();
    return result?.results ?? [];
  } catch {
    return [];
  }
}
