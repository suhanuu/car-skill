# 车品知识库数据规范 v1.1

## 更新记录

| 版本 | 日期 | 变更说明 |
|------|------|---------|
| v1.1 | 2026-08-22 | 新增 `current_mileage`、`city`、`charging_condition` 用户画像字段 |
| v1.0 | 2025-01-15 | 初始版本 |

## 目录结构

```
knowledge/
├── vehicles/              # 车型参数数据
│   ├── sedans/            # 轿车（按级别分文件）
│   │   ├── compact.json   # 紧凑型轿车
│   │   └── midsize.json   # 中型轿车
│   ├── suvs/              # SUV
│   │   ├── compact.json   # 紧凑型SUV
│   │   └── midsize.json   # 中型SUV
│   ├── mpvs/              # MPV
│   │   └── home.json      # 家用MPV
│   └── new_energy/        # 新能源车
│       ├── compact_ev.json   # 紧凑型纯电
│       ├── midsize_ev.json   # 中型纯电
│       └── phev.json         # 插混/增程
├── maintenance/           # 维保知识
│   └── service_schedule.json  # 保养周期速查
├── faq/                   # 常见问答
│   └── general.json       # 高频问答
└── market/                # 市场数据
    └── resale_value.json  # 保值率参考
```

## 如何添加新车型

1. 确定车型所属分类（轿车/SUV/MPV/新能源）和级别（紧凑型/中型/中大型）
2. 找到对应的 JSON 文件（如 `vehicles/suvs/compact.json`）
3. 如果文件不存在，参照已有文件格式新建
4. 在 JSON 数组中追加新车型数据

**车型数据格式：**

```json
{
  "brand": "品牌名",
  "model": "车型名",
  "year": 2025,
  "segment": "级别（紧凑型/中型/中大型）",
  "body_type": "车身类型（轿车/SUV/MPV）",
  "price": {
    "guide_min": 15.98,
    "guide_max": 22.98,
    "unit": "万元"
  },
  "dimensions": {
    "length": 4680,
    "width": 1840,
    "height": 1690,
    "wheelbase": 2700,
    "unit": "mm"
  },
  "powertrain": {
    "engine": "1.5T",
    "max_power_ps": 181,
    "max_torque_nm": 275,
    "transmission": "CVT",
    "drive": "前置前驱"
  },
  "fuel": {
    "type": "汽油",
    "consumption_l100km": 6.5,
    "fuel_tank_l": 50,
    "fuel_label": "92号"
  },
  "trunk_volume_l": 450,
  "seats": 5,
  "safety_highlights": ["主动刹车", "车道保持", "6气囊"],
  "pros": ["空间大", "油耗低", "配置丰富"],
  "cons": ["隔音一般", "悬挂偏硬"],
  "data_source": "官方数据",
  "updated_at": "2025-01-15"
}
```

## 如何添加 FAQ

在 `faq/general.json` 的 `questions` 数组中追加：

```json
{
  "id": "唯一标识",
  "question": "用户可能的问题",
  "keywords": ["关键词1", "关键词2"],
  "answer": "标准答案",
  "category": "分类（购车/维保/用车/政策）",
  "updated_at": "2025-01-15"
}
```

## 数据维护原则

1. **准确第一** — 所有参数必须来自官方渠道或权威媒体，标注 `data_source`
2. **注明时效** — 每条数据标注 `updated_at`，超过 1 年的数据提醒用户核实
3. **不填猜测值** — 不确定的字段留空（null），绝不编造
4. **增量更新** — 新数据追加到数组末尾，不删除旧数据（保留历史参考）

## 数据更新检查清单

- [ ] 价格数据：每次车型改款/换代后更新
- [ ] 保值率：每半年更新一次
- [ ] 保养周期：参照厂家最新保养手册
- [ ] 政策法规：政策变动后立即更新
- [ ] FAQ：根据用户高频问题持续补充
