const path = require('path');
const fs = require('fs');

const TEST_DB_PATH = path.join(__dirname, 'test_car_advisor.db');
process.env.CAR_SKILL_DB_PATH = TEST_DB_PATH;

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  PASS: ${message}`);
  } else {
    failed++;
    console.error(`  FAIL: ${message}`);
  }
}

function cleanup() {
  try {
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
    if (fs.existsSync(TEST_DB_PATH + '-wal')) fs.unlinkSync(TEST_DB_PATH + '-wal');
    if (fs.existsSync(TEST_DB_PATH + '-shm')) fs.unlinkSync(TEST_DB_PATH + '-shm');
  } catch (e) { /* ignore */ }
}

// ==================== 测试开始 ====================

console.log('\n=== Car Advisor Skill 测试 ===\n');

// 1. 文件结构测试
console.log('--- 1. 文件结构验证 ---');
const requiredFiles = [
  'Skills/Car_Advisor/SKILL.md',
  'Skills/Car_Advisor/db.js',
  'Skills/Car_Advisor/package.json',
  'Skills/Car_Advisor/modules/CarEncyclopedia.md',
  'Skills/Car_Advisor/modules/BuyingGuide.md',
  'Skills/Car_Advisor/modules/Maintenance.md',
  'Skills/Car_Advisor/modules/CarKnowledge.md',
  'Skills/Car_Advisor/modules/MarketTrends.md',
  'Skills/Car_Advisor/schemas/Schemas.md',
  'Skills/Car_Advisor/schemas/schema.sql',
  'README.md',
  'SETUP.md',
  'package.json',
  '.gitignore',
];

requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  assert(fs.existsSync(filePath), `文件存在: ${file}`);
});

// 2. 数据库初始化测试
console.log('\n--- 2. 数据库初始化 ---');
cleanup();

const db = require('./Skills/Car_Advisor/db.js');

const profile = db.getProfile();
assert(profile !== undefined, 'getProfile() 返回数据');
assert(profile.id === 1, '用户画像 id = 1');
assert(profile.family_size === null, '初始 family_size 为 null');
assert(profile.has_children === 0, '初始 has_children = 0');

// 3. 用户画像更新测试
console.log('\n--- 3. 用户画像更新 ---');
const updated = db.updateProfile({
  family_size: 4,
  has_children: 1,
  has_elderly: 0,
  budget_min: 15,
  budget_max: 25,
  preferred_type: 'SUV',
  usage_scenarios: '日常通勤、周末自驾游、接送孩子',
  notes: '偏好日系品牌',
});
assert(updated.family_size === 4, 'family_size 更新成功');
assert(updated.has_children === 1, 'has_children 更新成功');
assert(updated.budget_min === 15, 'budget_min 更新成功');
assert(updated.budget_max === 25, 'budget_max 更新成功');
assert(updated.preferred_type === 'SUV', 'preferred_type 更新成功');

// 部分更新测试
const partial = db.updateProfile({ notes: '也考虑德系' });
assert(partial.family_size === 4, '部分更新不影响其他字段');
assert(partial.notes === '也考虑德系', '部分更新成功');

// 4. 对话历史测试
console.log('\n--- 4. 对话历史 ---');
const conv1 = db.addConversation({
  topic: '紧凑型SUV推荐',
  summary: '为用户推荐了3款紧凑型SUV',
  models_discussed: JSON.stringify(['本田CR-V', '丰田RAV4', '大众途岳']),
  recommendation: '综合推荐本田CR-V',
});
assert(conv1.id > 0, '添加对话记录成功');

db.addConversation({
  topic: '保养咨询',
  summary: '解答了5000公里保养项目',
});

const conversations = db.getConversations();
assert(conversations.length === 2, '获取对话列表，共 2 条');
assert(conversations.some(c => c.topic === '紧凑型SUV推荐'), '包含紧凑型SUV推荐对话');

const recent = db.getRecentConversations(1);
assert(recent.length === 1, '获取最近 1 条对话');

// 5. 收藏车型测试
console.log('\n--- 5. 收藏车型 ---');
const fav1 = db.addFavorite({
  brand: '本田',
  model_name: 'CR-V',
  series: '2024款 240TURBO CVT 两驱尊贵版',
  notes: '空间大，省油',
});
assert(fav1.id > 0, '添加收藏成功');

db.addFavorite({
  brand: '丰田',
  model_name: 'RAV4',
  series: '2024款 2.0L CVT 风尚Plus版',
});

const favorites = db.getFavorites();
assert(favorites.length === 2, '获取收藏列表，共 2 条');

db.removeFavorite(fav1.id);
const afterRemove = db.getFavorites();
assert(afterRemove.length === 1, '取消收藏成功');
assert(afterRemove[0].model_name === 'RAV4', '删除了正确的收藏');

// 6. 保养记录测试
console.log('\n--- 6. 保养记录 ---');
const maint1 = db.addMaintenanceRecord({
  car_model: '本田CR-V',
  mileage: 5000,
  maintenance_type: '小保养（机油+机滤）',
  cost: 580,
  next_due_mileage: 10000,
  next_due_date: '2025-06-01',
  notes: '4S店保养',
});
assert(maint1.id > 0, '添加保养记录成功');

db.addMaintenanceRecord({
  car_model: '本田CR-V',
  mileage: 10000,
  maintenance_type: '小保养（机油+机滤）+ 空滤',
  cost: 720,
  next_due_mileage: 15000,
  next_due_date: '2025-12-01',
});

db.addMaintenanceRecord({
  car_model: '丰田RAV4',
  mileage: 30000,
  maintenance_type: '大保养',
  cost: 1500,
  next_due_mileage: 35000,
  next_due_date: '2025-09-01',
});

const allRecords = db.getMaintenanceRecords();
assert(allRecords.length === 3, '获取所有保养记录，共 3 条');

const hondaRecords = db.getMaintenanceRecords('本田CR-V');
assert(hondaRecords.length === 2, '按车型筛选保养记录，共 2 条');

const upcoming = db.getUpcomingMaintenance(12000);
assert(upcoming.length === 1, '查询即将到期保养（12000km），1 条');
assert(upcoming[0].next_due_mileage === 10000, '到期保养项目正确');

// 7. SKILL.md 内容验证
console.log('\n--- 7. SKILL.md 内容验证 ---');
const skillContent = fs.readFileSync(path.join(__dirname, 'Skills/Car_Advisor/SKILL.md'), 'utf-8');
assert(skillContent.includes('name: Car_Advisor'), 'SKILL.md 包含 name 字段');
assert(skillContent.includes('version: 1.0.0'), 'SKILL.md 包含 version 字段');
assert(skillContent.includes('家用汽车全能顾问'), 'SKILL.md 包含角色设定');
assert(skillContent.includes('绝对聚焦'), 'SKILL.md 包含边界限制');
assert(skillContent.includes('严禁虚构'), 'SKILL.md 包含严禁虚构');
assert(skillContent.includes('CarEncyclopedia.md'), 'SKILL.md 引用汽车百科模块');
assert(skillContent.includes('BuyingGuide.md'), 'SKILL.md 引用购车指南模块');
assert(skillContent.includes('Maintenance.md'), 'SKILL.md 引用维保课堂模块');
assert(skillContent.includes('CarKnowledge.md'), 'SKILL.md 引用用车知识模块');
assert(skillContent.includes('MarketTrends.md'), 'SKILL.md 引用市场动态模块');
assert(skillContent.includes('db.getProfile'), 'SKILL.md 包含数据库 API');

// 8. 模块文件内容验证
console.log('\n--- 8. 模块文件内容验证 ---');

const encyclopedia = fs.readFileSync(path.join(__dirname, 'Skills/Car_Advisor/modules/CarEncyclopedia.md'), 'utf-8');
assert(encyclopedia.includes('汽车百科'), 'CarEncyclopedia.md 标题正确');
assert(encyclopedia.includes('严禁虚构参数'), 'CarEncyclopedia.md 包含禁止虚构规则');

const buying = fs.readFileSync(path.join(__dirname, 'Skills/Car_Advisor/modules/BuyingGuide.md'), 'utf-8');
assert(buying.includes('购车指南'), 'BuyingGuide.md 标题正确');
assert(buying.includes('表格'), 'BuyingGuide.md 包含对比表格格式');

const maintenance = fs.readFileSync(path.join(__dirname, 'Skills/Car_Advisor/modules/Maintenance.md'), 'utf-8');
assert(maintenance.includes('维保课堂'), 'Maintenance.md 标题正确');
assert(maintenance.includes('避坑'), 'Maintenance.md 包含避坑指南');

const knowledge = fs.readFileSync(path.join(__dirname, 'Skills/Car_Advisor/modules/CarKnowledge.md'), 'utf-8');
assert(knowledge.includes('用车知识'), 'CarKnowledge.md 标题正确');
assert(knowledge.includes('保险'), 'CarKnowledge.md 包含保险内容');

const market = fs.readFileSync(path.join(__dirname, 'Skills/Car_Advisor/modules/MarketTrends.md'), 'utf-8');
assert(market.includes('市场动态'), 'MarketTrends.md 标题正确');
assert(market.includes('保值率'), 'MarketTrends.md 包含保值率内容');

// ==================== 清理 & 汇总 ====================

cleanup();

console.log(`\n=== 测试结果 ===`);
console.log(`通过: ${passed}`);
console.log(`失败: ${failed}`);
console.log(`总计: ${passed + failed}`);
console.log(`状态: ${failed === 0 ? 'ALL PASSED' : 'SOME FAILED'}\n`);

process.exit(failed > 0 ? 1 : 0);
