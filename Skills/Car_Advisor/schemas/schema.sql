-- 用户画像（单用户模式，id 固定为 1）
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
  -- 扩展字段（v1.1 新增）
  current_mileage REAL,
  city TEXT,
  charging_condition TEXT,
  created_at TEXT DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 对话历史
CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic TEXT NOT NULL,
  summary TEXT,
  models_discussed TEXT,
  recommendation TEXT,
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_conversations_created_at
  ON conversations(created_at DESC);

-- 收藏车型
CREATE TABLE IF NOT EXISTS favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand TEXT NOT NULL,
  model_name TEXT NOT NULL,
  series TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 保养记录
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
CREATE INDEX IF NOT EXISTS idx_maintenance_car_model
  ON maintenance_records(car_model);
CREATE INDEX IF NOT EXISTS idx_maintenance_next_mileage
  ON maintenance_records(next_due_mileage ASC);
