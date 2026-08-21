# 数据模型文档

## 概述

本 Skill 使用 SQLite 数据库（`car_advisor.db`）存储用户画像、对话历史、收藏车型和保养记录。

数据库文件在首次运行时自动创建，无需手动初始化。

## 数据表

### 1. user_profile — 用户画像

存储用户的家庭情况和购车偏好，用于个性化推荐。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 固定为 1（单用户模式） |
| family_size | INTEGER | 家庭成员数量 |
| has_children | INTEGER | 是否有小孩（0=否, 1=是） |
| has_elderly | INTEGER | 是否有老人（0=否, 1=是） |
| budget_min | REAL | 预算下限（万元） |
| budget_max | REAL | 预算上限（万元） |
| preferred_type | TEXT | 偏好车型（轿车/SUV/MPV/新能源） |
| usage_scenarios | TEXT | 主要用车场景描述 |
| notes | TEXT | 其他备注 |
| created_at | TEXT | 创建时间 |
| updated_at | TEXT | 更新时间 |

### 2. conversations — 对话历史

记录每次有价值的对话摘要，便于回顾和追踪。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 自增主键 |
| topic | TEXT | 对话主题 |
| summary | TEXT | 对话摘要 |
| models_discussed | TEXT | 讨论过的车型（JSON 数组字符串） |
| recommendation | TEXT | 给出的建议 |
| created_at | TEXT | 对话时间 |

### 3. favorites — 收藏车型

用户感兴趣的车型收藏。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 自增主键 |
| brand | TEXT | 品牌（如"丰田"） |
| model_name | TEXT | 车型名（如"凯美瑞"） |
| series | TEXT | 具体车系/配置 |
| notes | TEXT | 收藏备注 |
| created_at | TEXT | 收藏时间 |

### 4. maintenance_records — 保养记录

用户的车辆保养历史记录。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 自增主键 |
| car_model | TEXT | 车辆型号 |
| mileage | REAL | 保养时里程数（km） |
| maintenance_type | TEXT | 保养类型（如"小保养"、"更换刹车片"） |
| cost | REAL | 花费金额（元） |
| next_due_mileage | REAL | 下次保养里程（km） |
| next_due_date | TEXT | 下次保养日期 |
| notes | TEXT | 备注 |
| created_at | TEXT | 记录时间 |

## 数据库 API

所有操作通过 `db.js` 提供的函数进行：

```javascript
// 用户画像
getProfile()                    // 获取用户画像
updateProfile(profile)          // 更新用户画像

// 对话历史
addConversation(conversation)   // 添加对话记录
getConversations(limit?)        // 获取对话列表
getRecentConversations(count?)  // 获取最近 N 条对话

// 收藏车型
addFavorite(model)              // 收藏车型
removeFavorite(favoriteId)      // 取消收藏
getFavorites()                  // 获取收藏列表

// 保养记录
addMaintenanceRecord(record)    // 添加保养记录
getMaintenanceRecords(model?)   // 获取保养记录
getUpcomingMaintenance(mileage) // 获取即将到期的保养
```
