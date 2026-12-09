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

async function readSetting(env, key) {
  const db = getD1(env);
  if (!db) return false;
  try {
    await ensureSettingsTable(db);
    const row = await db.prepare(`SELECT value FROM app_settings WHERE key = ?`).bind(key).first();
    return row?.value === "1";
  } catch {
    return false;
  }
}

async function writeSetting(env, key, on) {
  const db = getD1(env);
  if (!db) return false;
  await ensureSettingsTable(db);
  await db
    .prepare(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    )
    .bind(key, on ? "1" : "0")
    .run();
  return true;
}

export async function readSiteStatus(env) {
  return {
    disabled: await readSetting(env, "site_disabled"),
    recordsDisabled: await readSetting(env, "records_disabled"),
  };
}

export async function writeSiteStatus(env, patch) {
  if (typeof patch?.disabled === "boolean") {
    const saved = await writeSetting(env, "site_disabled", patch.disabled);
    if (!saved) return null;
  }
  if (typeof patch?.recordsDisabled === "boolean") {
    const saved = await writeSetting(env, "records_disabled", patch.recordsDisabled);
    if (!saved) return null;
  }
  return readSiteStatus(env);
}
