# Car Advisor Skill — 家用汽车全能顾问

一个专业的家用汽车知识 Skill，覆盖汽车百科、购车指南、维保课堂、用车知识和市场动态五大模块。

## 包含的 Skills

| Skill | 说明 |
|-------|------|
| **Car_Advisor** | 家用汽车全能顾问，提供选车、购车、用车、维保一站式咨询服务 |

## 功能模块

- **汽车百科** — 车型分类、参数解读、技术科普
- **购车指南** — 需求分析、车型对比、避坑建议
- **维保课堂** — 保养周期、故障判断、维修避坑
- **用车知识** — 驾驶技巧、保险选购、政策法规
- **市场动态** — 保值率、行情趋势、新车资讯

## 快速开始

```bash
# 安装依赖
cd Skills/Car_Advisor
npm install

# 数据库会在首次运行时自动创建
```

详细使用说明请参考 [SETUP.md](./SETUP.md)。

## 项目结构

```
car-skill/
├── README.md                          # 项目说明
├── SETUP.md                           # 安装与使用指南
├── package.json                       # 根 package.json
├── .gitignore                         # Git 忽略配置
└── Skills/
    └── Car_Advisor/
        ├── SKILL.md                   # 核心路由与系统提示
        ├── db.js                      # 数据库层
        ├── package.json               # Skill 依赖
        ├── modules/
        │   ├── CarEncyclopedia.md     # 汽车百科
        │   ├── BuyingGuide.md         # 购车指南
        │   ├── Maintenance.md         # 维保课堂
        │   ├── CarKnowledge.md        # 用车知识
        │   └── MarketTrends.md        # 市场动态
        └── schemas/
            ├── Schemas.md             # 数据模型文档
            └── schema.sql             # SQL 建表语句
```

## 技术栈

- **运行时**：Node.js >= 16
- **数据库**：SQLite（via better-sqlite3）
- **Skill 框架**：Markdown 模块化架构

## License

MIT
