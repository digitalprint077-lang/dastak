function getD1(env) {
  return env?.Dastak_binding ?? env?.DB ?? null;
}

let tableReady = false;

async function ensureSettingsTable(db) {
  if (tableReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT
      )`
    )
    .run();
  tableReady = true;
}

export async function readSiteDisabled(env) {
  const db = getD1(env);
  if (!db) return false;
  try {
    await ensureSettingsTable(db);
    const row = await db
      .prepare(`SELECT value FROM app_settings WHERE key = ?`)
      .bind("site_disabled")
      .first();
    return row?.value === "1";
  } catch {
    return false;
  }
}

export async function writeSiteDisabled(env, disabled) {
  const db = getD1(env);
  if (!db) return false;
  await ensureSettingsTable(db);
  await db
    .prepare(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    )
    .bind("site_disabled", disabled ? "1" : "0")
    .run();
  return true;
}
