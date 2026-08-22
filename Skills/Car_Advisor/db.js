const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.CAR_SKILL_DB_PATH || path.join(__dirname, 'car_advisor.db');
const LOG_PREFIX = '[CarAdvisor]';

let db = null;
let initialized = false;

// ==================== 工具函数 ====================

function log(level, message, data) {
  const ts = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
  const tag = `[${level}] ${ts}`;
  if (data !== undefined) {
    console[level === 'error' ? 'error' : 'log'](`${LOG_PREFIX} ${tag} ${message}`, data);
  } else {
    console[level === 'error' ? 'error' : 'log'](`${LOG_PREFIX} ${tag} ${message}`);
  }
}

function ensureInitialized() {
  if (initialized && db) return;
  initialized = true;
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      log('log', `数据库目录已创建: ${dir}`);
    }
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initTables();
    log('log', `数据库连接成功: ${DB_PATH}`);
  } catch (err) {
    initialized = false;
    log('error', '数据库初始化失败', err.message);
    throw err;
  }
}

function getDb() {
  ensureInitialized();
  return db;
}

// ==================== 建表 ====================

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
      current_mileage REAL,
      city TEXT,
      charging_condition TEXT,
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

    -- 索引：加速常用查询
    CREATE INDEX IF NOT EXISTS idx_conversations_created_at
      ON conversations(created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_maintenance_car_model
      ON maintenance_records(car_model);

    CREATE INDEX IF NOT EXISTS idx_maintenance_next_mileage
      ON maintenance_records(next_due_mileage ASC);
  `);

  // 向上兼容：检测并添加新增字段（current_mileage, city, charging_condition）
  try {
    const columns = d
      .prepare("SELECT name FROM pragma_table_info('user_profile')")
      .all();
    const colNames = columns.map(c => c.name);

    if (!colNames.includes('current_mileage')) {
      d.exec("ALTER TABLE user_profile ADD COLUMN current_mileage REAL");
      log('log', '已添加字段 current_mileage');
    }
    if (!colNames.includes('city')) {
      d.exec("ALTER TABLE user_profile ADD COLUMN city TEXT");
      log('log', '已添加字段 city');
    }
    if (!colNames.includes('charging_condition')) {
      d.exec("ALTER TABLE user_profile ADD COLUMN charging_condition TEXT");
      log('log', '已添加字段 charging_condition');
    }
  } catch (err) {
    log('error', '字段迁移失败（可能已存在）', err.message);
  }

  // 确保初始画像记录存在
  const profileExists = d
    .prepare('SELECT COUNT(*) as cnt FROM user_profile')
    .get();
  if (profileExists.cnt === 0) {
    d.prepare('INSERT INTO user_profile (id) VALUES (1)').run();
    log('log', '已创建初始用户画像');
  }
}

// ==================== 用户画像 ====================

function getProfile() {
  try {
    const d = getDb();
    return d.prepare('SELECT * FROM user_profile WHERE id = 1').get();
  } catch (err) {
    log('error', 'getProfile 失败', err.message);
    return null;
  }
}

function updateProfile(profile) {
  try {
    const d = getDb();
    d.prepare(`
      UPDATE user_profile SET
        family_size          = COALESCE(?, family_size),
        has_children         = COALESCE(?, has_children),
        has_elderly          = COALESCE(?, has_elderly),
        budget_min           = COALESCE(?, budget_min),
        budget_max           = COALESCE(?, budget_max),
        preferred_type       = COALESCE(?, preferred_type),
        usage_scenarios      = COALESCE(?, usage_scenarios),
        notes                = COALESCE(?, notes),
        current_mileage      = COALESCE(?, current_mileage),
        city                 = COALESCE(?, city),
        charging_condition   = COALESCE(?, charging_condition),
        updated_at           = datetime('now', 'localtime')
      WHERE id = 1
    `).run(
      profile.family_size ?? null,
      profile.has_children ?? null,
      profile.has_elderly ?? null,
      profile.budget_min ?? null,
      profile.budget_max ?? null,
      profile.preferred_type ?? null,
      profile.usage_scenarios ?? null,
      profile.notes ?? null,
      profile.current_mileage ?? null,
      profile.city ?? null,
      profile.charging_condition ?? null,
    );
    return getProfile();
  } catch (err) {
    log('error', 'updateProfile 失败', err.message);
    return null;
  }
}

function isProfileComplete(profile) {
  /**
   * 判断用户画像是否足够完整，以支持个性化推荐。
   * 核心字段：family_size / budget_min / budget_max / preferred_type
   */
  if (!profile) return false;
  return !!(
    profile.family_size &&
    profile.budget_min &&
    profile.budget_max &&
    profile.preferred_type
  );
}

// ==================== 对话历史 ====================

function addConversation(conversation) {
  try {
    const d = getDb();
    const result = d.prepare(`
      INSERT INTO conversations (topic, summary, models_discussed, recommendation)
      VALUES (?, ?, ?, ?)
    `).run(
      conversation.topic,
      conversation.summary ?? null,
      conversation.models_discussed ?? null,
      conversation.recommendation ?? null,
    );
    return { id: result.lastInsertRowid };
  } catch (err) {
    log('error', 'addConversation 失败', err.message);
    return null;
  }
}

function getConversations(limit = 50) {
  try {
    const d = getDb();
    return d
      .prepare('SELECT * FROM conversations ORDER BY created_at DESC LIMIT ?')
      .all(limit);
  } catch (err) {
    log('error', 'getConversations 失败', err.message);
    return [];
  }
}

function getRecentConversations(count = 5) {
  try {
    const d = getDb();
    return d
      .prepare('SELECT * FROM conversations ORDER BY created_at DESC LIMIT ?')
      .all(count);
  } catch (err) {
    log('error', 'getRecentConversations 失败', err.message);
    return [];
  }
}

// ==================== 收藏车型 ====================

function addFavorite(model) {
  try {
    const d = getDb();
    const result = d.prepare(`
      INSERT INTO favorites (brand, model_name, series, notes)
      VALUES (?, ?, ?, ?)
    `).run(model.brand, model.model_name, model.series ?? null, model.notes ?? null);
    return { id: result.lastInsertRowid };
  } catch (err) {
    log('error', 'addFavorite 失败', err.message);
    return null;
  }
}

function removeFavorite(favoriteId) {
  try {
    const d = getDb();
    return d.prepare('DELETE FROM favorites WHERE id = ?').run(favoriteId);
  } catch (err) {
    log('error', 'removeFavorite 失败', err.message);
    return false;
  }
}

function getFavorites() {
  try {
    const d = getDb();
    return d.prepare('SELECT * FROM favorites ORDER BY created_at DESC').all();
  } catch (err) {
    log('error', 'getFavorites 失败', err.message);
    return [];
  }
}

// ==================== 保养记录 ====================

function addMaintenanceRecord(record) {
  try {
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
      record.notes ?? null,
    );
    return { id: result.lastInsertRowid };
  } catch (err) {
    log('error', 'addMaintenanceRecord 失败', err.message);
    return null;
  }
}

function getMaintenanceRecords(carModel) {
  try {
    const d = getDb();
    if (carModel) {
      return d
        .prepare(
          'SELECT * FROM maintenance_records WHERE car_model = ? ORDER BY created_at DESC',
        )
        .all(carModel);
    }
    return d.prepare('SELECT * FROM maintenance_records ORDER BY created_at DESC').all();
  } catch (err) {
    log('error', 'getMaintenanceRecords 失败', err.message);
    return [];
  }
}

function getUpcomingMaintenance(currentMileage) {
  try {
    const d = getDb();
    return d
      .prepare(
        'SELECT * FROM maintenance_records WHERE next_due_mileage <= ? ORDER BY next_due_mileage ASC',
      )
      .all(currentMileage);
  } catch (err) {
    log('error', 'getUpcomingMaintenance 失败', err.message);
    return [];
  }
}

// ==================== 健康检查 & 数据导出 ====================

function healthCheck() {
  try {
    const d = getDb();
    const tables = ['user_profile', 'conversations', 'favorites', 'maintenance_records'];
    const results = tables.map(t => {
      const count = d.prepare(`SELECT COUNT(*) as cnt FROM ${t}`).get();
      return { table: t, rows: count.cnt };
    });
    return { ok: true, tables: results };
  } catch (err) {
    log('error', 'healthCheck 失败', err.message);
    return { ok: false, error: err.message };
  }
}

function exportData() {
  try {
    const d = getDb();
    return {
      profile: d.prepare('SELECT * FROM user_profile WHERE id = 1').get(),
      favorites: d.prepare('SELECT * FROM favorites ORDER BY created_at DESC').all(),
      maintenance: d
        .prepare('SELECT * FROM maintenance_records ORDER BY created_at DESC')
        .all(),
      conversations: d
        .prepare('SELECT * FROM conversations ORDER BY created_at DESC')
        .all(),
      exported_at: new Date().toISOString(),
    };
  } catch (err) {
    log('error', 'exportData 失败', err.message);
    return null;
  }
}

// ==================== 导出 ====================

module.exports = {
  // 数据库
  getDb,
  healthCheck,
  exportData,

  // 用户画像
  getProfile,
  updateProfile,
  isProfileComplete,

  // 对话历史
  addConversation,
  getConversations,
  getRecentConversations,

  // 收藏车型
  addFavorite,
  removeFavorite,
  getFavorites,

  // 保养记录
  addMaintenanceRecord,
  getMaintenanceRecords,
  getUpcomingMaintenance,
};
