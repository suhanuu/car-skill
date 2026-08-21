# 安装与使用指南

## 环境要求

- Node.js >= 16.0.0
- npm >= 8.0.0

## 安装步骤

### 1. 安装依赖

```bash
cd Skills/Car_Advisor
npm install
```

这将安装 `better-sqlite3` 依赖，用于本地 SQLite 数据库。

### 2. 验证安装

```bash
node -e "const db = require('./db.js'); console.log(db.getProfile());"
```

如果输出了用户画像对象（所有字段为 null），说明安装成功。

## 使用方式

### 作为 Skill 使用

将 `Skills/Car_Advisor/` 目录配置为 Skill 目录，即可在对话中使用。

Skill 会自动：
1. 检测并初始化数据库
2. 引导用户完成初始画像设置
3. 根据用户问题路由到对应知识模块

### 首次使用

首次使用时，顾问会询问以下信息来建立你的画像：

1. **家庭情况** — 几口人？有小孩/老人吗？
2. **用车需求** — 通勤？接送孩子？长途自驾？
3. **预算范围** — 落地价预算多少？
4. **车型偏好** — 轿车 / SUV / MPV / 新能源？

这些信息会保存到本地数据库，后续推荐会基于你的画像个性化回答。

### 数据库管理

数据库文件 `car_advisor.db` 自动创建在 `Skills/Car_Advisor/` 目录下。

如需自定义数据库路径，设置环境变量：

```bash
export CAR_SKILL_DB_PATH=/path/to/your/car_advisor.db
```

### 重置数据

删除 `car_advisor.db` 文件即可重置所有数据：

```bash
rm Skills/Car_Advisor/car_advisor.db
```

## 常见问题

### Q: better-sqlite3 安装失败？

Windows 用户可能需要安装构建工具：

```bash
npm install --global windows-build-tools
```

或使用预编译版本：

```bash
npm install better-sqlite3 --build-from-source
```

### Q: 如何备份数据？

复制 `car_advisor.db` 文件即可完整备份所有数据。

### Q: 支持多用户吗？

当前版本为单用户模式。如需多用户支持，可以修改 `db.js` 中的 `user_profile` 表结构。
