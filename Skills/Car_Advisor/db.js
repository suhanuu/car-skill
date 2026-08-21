const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.CAR_SKILL_DB_PATH || path.join(__dirname, 'car_advisor.db');

let db;

function getDb() {
  if (!db) {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initTables();
  }
  return db;
}

function initTables() {
  const d = getDb();

  d.exec(`
    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      family_size INTEGER,
      has_children INTEGER DEFAULT 0,
      has_elderly INTEGER DEFAULT 0,
      budget_min REAL,
      budget_max REAL,
      preferred_type TEXT,
      usage_scenarios TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic TEXT NOT NULL,
      summary TEXT,
      models_discussed TEXT,
      recommendation TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand TEXT NOT NULL,
      model_name TEXT NOT NULL,
      series TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS maintenance_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      car_model TEXT NOT NULL,
      mileage REAL,
      maintenance_type TEXT NOT NULL,
      cost REAL,
      next_due_mileage REAL,
      next_due_date TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  const profileExists = d.prepare('SELECT COUNT(*) as cnt FROM user_profile').get();
  if (profileExists.cnt === 0) {
    d.prepare('INSERT INTO user_profile (id) VALUES (1)').run();
  }
}

// ==================== 用户画像 ====================

function getProfile() {
  const d = getDb();
  return d.prepare('SELECT * FROM user_profile WHERE id = 1').get();
}

function updateProfile(profile) {
  const d = getDb();
  d.prepare(`
    UPDATE user_profile SET
      family_size = COALESCE(?, family_size),
      has_children = COALESCE(?, has_children),
      has_elderly = COALESCE(?, has_elderly),
      budget_min = COALESCE(?, budget_min),
      budget_max = COALESCE(?, budget_max),
      preferred_type = COALESCE(?, preferred_type),
      usage_scenarios = COALESCE(?, usage_scenarios),
      notes = COALESCE(?, notes),
      updated_at = datetime('now', 'localtime')
    WHERE id = 1
  `).run(
    profile.family_size ?? null,
    profile.has_children ?? null,
    profile.has_elderly ?? null,
    profile.budget_min ?? null,
    profile.budget_max ?? null,
    profile.preferred_type ?? null,
    profile.usage_scenarios ?? null,
    profile.notes ?? null
  );
  return getProfile();
}

// ==================== 对话历史 ====================

function addConversation(conversation) {
  const d = getDb();
  const result = d.prepare(`
    INSERT INTO conversations (topic, summary, models_discussed, recommendation)
    VALUES (?, ?, ?, ?)
  `).run(
    conversation.topic,
    conversation.summary ?? null,
    conversation.models_discussed ?? null,
    conversation.recommendation ?? null
  );
  return { id: result.lastInsertRowid };
}

function getConversations(limit = 50) {
  const d = getDb();
  return d.prepare('SELECT * FROM conversations ORDER BY created_at DESC LIMIT ?').all(limit);
}

function getRecentConversations(count = 5) {
  const d = getDb();
  return d.prepare('SELECT * FROM conversations ORDER BY created_at DESC LIMIT ?').all(count);
}

// ==================== 收藏车型 ====================

function addFavorite(model) {
  const d = getDb();
  const result = d.prepare(`
    INSERT INTO favorites (brand, model_name, series, notes)
    VALUES (?, ?, ?, ?)
  `).run(
    model.brand,
    model.model_name,
    model.series ?? null,
    model.notes ?? null
  );
  return { id: result.lastInsertRowid };
}

function removeFavorite(favoriteId) {
  const d = getDb();
  return d.prepare('DELETE FROM favorites WHERE id = ?').run(favoriteId);
}

function getFavorites() {
  const d = getDb();
  return d.prepare('SELECT * FROM favorites ORDER BY created_at DESC').all();
}

// ==================== 保养记录 ====================

function addMaintenanceRecord(record) {
  const d = getDb();
  const result = d.prepare(`
    INSERT INTO maintenance_records
      (car_model, mileage, maintenance_type, cost, next_due_mileage, next_due_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.car_model,
    record.mileage ?? null,
    record.maintenance_type,
    record.cost ?? null,
    record.next_due_mileage ?? null,
    record.next_due_date ?? null,
    record.notes ?? null
  );
  return { id: result.lastInsertRowid };
}

function getMaintenanceRecords(carModel) {
  const d = getDb();
  if (carModel) {
    return d.prepare(
      'SELECT * FROM maintenance_records WHERE car_model = ? ORDER BY created_at DESC'
    ).all(carModel);
  }
  return d.prepare('SELECT * FROM maintenance_records ORDER BY created_at DESC').all();
}

function getUpcomingMaintenance(currentMileage) {
  const d = getDb();
  return d.prepare(
    'SELECT * FROM maintenance_records WHERE next_due_mileage <= ? ORDER BY next_due_mileage ASC'
  ).all(currentMileage);
}

// ==================== 导出 ====================

module.exports = {
  getProfile,
  updateProfile,
  addConversation,
  getConversations,
  getRecentConversations,
  addFavorite,
  removeFavorite,
  getFavorites,
  addMaintenanceRecord,
  getMaintenanceRecords,
  getUpcomingMaintenance,
};
