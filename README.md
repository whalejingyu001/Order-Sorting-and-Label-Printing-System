# WMS Order Picking System

一个基于 `Next.js + TypeScript + Prisma Client + SQLite` 的海外仓订单分拣、波次打单、异常追踪系统。

当前这版的重点不是继续堆功能，而是先把本地前端测试入口整理清楚，让非技术人员也能直接在浏览器里跑完整流程。

## 最快开始

如果你在 Mac 上，直接运行：

```bash
./scripts/setup-local.sh
./scripts/start-local.sh
```

然后打开：

- [http://localhost:3000](http://localhost:3000)
- 推荐先打开 [http://localhost:3000/test-guide](http://localhost:3000/test-guide)

## 已准备好的测试文件

仓库里已经生成了最小测试数据：

- [sample-data/sample-orders.csv](/Users/bh/Desktop/拣单出库系统/sample-data/sample-orders.csv)
- [sample-data/sample-labels.pdf](/Users/bh/Desktop/拣单出库系统/sample-data/sample-labels.pdf)
- [sample-data/README.txt](/Users/bh/Desktop/拣单出库系统/sample-data/README.txt)

这组数据覆盖：

- 一个 CBT
- 一个 UPS 混合渠道
- 一个 USPS 单品
- 一个 USPS 多品
- 一个 USPS 混合 SKU
- 一个无法匹配的异常面单

## Mac 启动方式

### 方式一：一键脚本

```bash
./scripts/setup-local.sh
./scripts/start-local.sh
```

### 方式二：手动启动

```bash
npm install
./node_modules/.bin/prisma generate --schema ./prisma/schema.prisma
mkdir -p /Users/bh/.codex-data/wms-order-picking-system
sqlite3 /Users/bh/.codex-data/wms-order-picking-system/dev.db < prisma/init.sql
npm run sample-data
npm run dev
```

打开：

- `http://localhost:3000`

## Windows 启动方式

Windows 没法直接运行 `.sh`，请在 PowerShell 里按下面顺序执行：

```powershell
npm install
.\node_modules\.bin\prisma.cmd generate --schema .\prisma\schema.prisma
New-Item -ItemType Directory -Force "$env:USERPROFILE\.codex-data\wms-order-picking-system"
sqlite3 "$env:USERPROFILE\.codex-data\wms-order-picking-system\dev.db" < .\prisma\init.sql
node .\scripts\generate-sample-data.mjs
npm run dev
```

如果你的 Windows 没有 `sqlite3`：

1. 先安装 SQLite 命令行工具
2. 或者用 DB Browser for SQLite 执行 [prisma/init.sql](/Users/bh/Desktop/拣单出库系统/prisma/init.sql)

启动后浏览器打开：

- `http://localhost:3000`

## Windows 扫码枪测试方式

系统扫描页已经按仓库常见 Windows 场景处理：

- 扫码枪当作键盘输入设备
- 输入框会持续自动聚焦
- 扫码后回车即可触发匹配
- 也支持手动输入 SKU 后按回车
- 重复扫描和重复打印会被拦截并记录异常

建议测试步骤：

1. 上传样例数据
2. 进入某个波次组详情
3. 点击“开始作业”
4. 保持输入框焦点
5. 扫描或手动输入 SKU
6. 确认打印面单
7. 回到异常页和系统设置页看日志

## 浏览器测试流程

推荐从 [http://localhost:3000/test-guide](http://localhost:3000/test-guide) 开始。

完整流程：

1. 打开 `/uploads`
2. 上传 `sample-data/sample-orders.csv`
3. 上传 `sample-data/sample-labels.pdf`
4. 提交后打开 `/waves`
5. 找到对应波次组并点“查看详情”
6. 在详情页点“开始作业”
7. 输入或扫描 SKU
8. 点击“打印面单”
9. 最后检查：
   - `/waves`
   - `/exceptions`
   - `/settings`

## 建议测试 SKU

第一次测试建议按下面几组来：

- `CBT-SKU`
- `UPS-SKU`
- `USPS-ONE`
- `USPS-MULTI`
- `MIX-A`
- `MIX-B`

## 预期结果

上传样例数据后，你应该看到：

- Dashboard 出现新的导入批次
- `/waves` 出现多个波次组
- `/exceptions` 至少会有 1 条无法匹配的面单异常
- 扫描成功后，订单进入待打印
- 点击打印后，订单变成已完成
- `/settings` 可以看到通知日志和 Hermes 日志入口

## Dashboard 入口

首页现在已经放了明显按钮：

- 上传订单和面单
- 查看波次组
- 规则配置
- 异常订单
- 系统设置
- 今日处理数据
- 测试流程引导

## 当前已实现

- 人工上传订单 `CSV / Excel`
- 人工上传面单 `PDF`
- 导入流程统一走 `import_batches`
- 面单 PDF 按页拆分
- 每页文字提取
- CBT / USPS / 非 USPS 识别
- `tracking_number / label_id / order_id` 匹配订单
- 五类波次自动生成
- 波次规则数据库配置
- 规则优先级与启停控制
- 波次详情与拣货单汇总
- Windows 扫码枪场景优化的扫描页
- SKU 扫描日志、打印确认、出库留痕
- 异常订单记录
- 通知日志预留
- Hermes 建议层预留与日志记录
- 测试引导页
- 一键本地启动脚本

## 当前预留但未真实对接

- OCR 识别
- 条码 / 二维码识别
- 真实打印机接入
- 企业微信 webhook 推送
- API 自动拉单 / 拉面单
- Hermes 自动导入执行
- PostgreSQL 切换

这些能力目前都做成了模块或日志落点，但不会伪装成已经完成。

## 数据库初始化方式

当前机器环境下 `prisma db push` 的 schema engine 有兼容问题，因此首版使用 SQL 初始化：

```bash
sqlite3 /Users/bh/.codex-data/wms-order-picking-system/dev.db < prisma/init.sql
```

说明：

- Prisma Client 仍然按 [prisma/schema.prisma](/Users/bh/Desktop/拣单出库系统/prisma/schema.prisma) 生成
- SQLite 仅作为初版本地运行方案
- 后续切换 PostgreSQL 时，优先保持表结构和服务层接口不变

## 环境变量说明

复制 [.env.example](/Users/bh/Desktop/拣单出库系统/.env.example) 为 `.env.local` 后按需填写：

- `HERMES_ENABLED=false`
- `HERMES_BASE_URL=`
- `HERMES_API_KEY=`
- `HERMES_MODE=advisory`

解释：

- `HERMES_ENABLED=false` 时，系统不会真正请求 Hermes，只记录 `agent_logs`
- `HERMES_MODE` 当前固定建议用 `advisory`
- Hermes 不可用时主流程仍正常运行

本地先跑通 Hermes 链路的推荐配置：

```env
HERMES_ENABLED=true
HERMES_BASE_URL=http://localhost:3000/api/hermes/mock
HERMES_API_KEY=
HERMES_MODE=advisory
```

说明：

- 以上配置会命中项目内置的本地 mock Hermes，方便先验证异常页、上传解析页、日志记录是否打通
- 后续拿到正式 Hermes 服务后，只需要把 `HERMES_BASE_URL` 替换成真实地址，`HERMES_API_KEY` 填入真实 key
- 当前 Hermes 统一请求地址约定为 `POST {HERMES_BASE_URL}/tasks`
- 推荐返回 JSON 结构如下：

```json
{
  "summary": "一句话摘要",
  "rootCause": "问题原因",
  "recommendedActions": ["建议动作1", "建议动作2"],
  "warnings": ["风险提示1"],
  "confidence": "low | medium | high"
}
```

## 关键数据记录

当前关键动作都会保留数据库记录：

- `import_batches`
- `import_files`
- `import_jobs`
- `orders`
- `order_items`
- `labels`
- `wave_groups`
- `wave_rules`
- `scan_logs`
- `outbound_logs`
- `exceptions`
- `operation_logs`
- `notification_logs`
- `agent_logs`

## 代码结构

核心目录：

- [src/modules/imports](/Users/bh/Desktop/拣单出库系统/src/modules/imports)
- [src/modules/label-parser](/Users/bh/Desktop/拣单出库系统/src/modules/label-parser)
- [src/modules/wave-rules](/Users/bh/Desktop/拣单出库系统/src/modules/wave-rules)
- [src/modules/wave-engine](/Users/bh/Desktop/拣单出库系统/src/modules/wave-engine)
- [src/modules/scan-engine](/Users/bh/Desktop/拣单出库系统/src/modules/scan-engine)
- [src/modules/notifications](/Users/bh/Desktop/拣单出库系统/src/modules/notifications)
- [src/modules/agent](/Users/bh/Desktop/拣单出库系统/src/modules/agent)
- [src/modules/operation-logs](/Users/bh/Desktop/拣单出库系统/src/modules/operation-logs)
