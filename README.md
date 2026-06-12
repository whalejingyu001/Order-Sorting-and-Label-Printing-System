# WMS Order Picking System

一个基于 `Next.js + TypeScript + Prisma Client + SQLite` 的海外仓订单分拣、波次打单、异常追踪系统。

当前版本坚持两个原则：

- 主流程必须本地可运行，不用假数据伪装完成
- 外部能力未真实接入时，必须做清晰预留并落日志，不影响主流程稳定性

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

## 当前预留但未真实对接

- OCR 识别
- 条码 / 二维码识别
- 真实打印机接入
- 企业微信 webhook 推送
- API 自动拉单 / 拉面单
- Hermes 自动导入执行
- PostgreSQL 切换

这些能力目前都做成了模块或日志落点，但不会伪装成已经完成。

## 本地启动

```bash
npm install
./node_modules/.bin/prisma generate --schema ./prisma/schema.prisma
mkdir -p /Users/bh/.codex-data/wms-order-picking-system
sqlite3 /Users/bh/.codex-data/wms-order-picking-system/dev.db < prisma/init.sql
npm run dev
```

打开：

- `http://localhost:3000`

生产构建检查：

```bash
npm run build
```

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

## Windows 扫码枪使用说明

扫描页按 Windows 仓库现场设计：

- 扫码枪按键盘输入处理
- 扫描输入框会持续自动聚焦
- 支持扫码后回车直接触发
- 支持手动输入 SKU 后回车
- 输入框关闭自动大写纠错、自动拼写和中文干扰
- 扫描成功会写入 `scan_logs`
- 打印确认成功后会写入 `outbound_logs`
- 重复扫描、重复打印会被拦截并写异常

建议现场使用方式：

1. Windows 电脑浏览器打开 `/waves/[id]/scan`
2. 固定当前工作站编号
3. 直接扫描 SKU
4. 系统匹配订单后确认打印
5. 打印成功即视为出库完成

## 人工上传流程

1. 打开 `/uploads`
2. 填写批次名称
3. 上传订单文件
4. 上传面单 PDF
5. 核对字段映射
6. 提交后自动创建 `import_batch`
7. 系统执行：
   - 记录 `import_files`
   - 解析订单
   - 拆分 PDF 面单
   - 逐页提取文本
   - 匹配订单
   - 生成波次组
   - 记录异常、日志、通知预留

## 波次分组规则说明

默认五类规则仍保留：

1. CBT 订单
2. 混合渠道订单
3. USPS 混合 SKU 订单
4. USPS 多品订单
5. USPS 单品订单

但系统不再只靠硬编码判断，而是优先读取数据库 `wave_rules`：

- 支持 `priority`
- 支持 `enabled`
- 支持 `condition_json`
- 支持 `target_wave_type`
- 支持 `target_wave_name`

当前规则页：

- 查看规则
- 调整优先级
- 启用 / 停用
- 编辑 JSON 条件
- 请求 Hermes 给出规则优化建议

如果数据库规则缺失，系统会 fallback 到硬编码默认规则。

## Hermes 可选接入说明

Hermes 是领导层 / 协同层，不是主流程依赖。

当前已预留：

- 今日进度汇报请求
- 规则优化建议请求
- 异常分析建议请求
- `agent_logs` 全量记录

当前不会做的事：

- 不自动修改核心订单数据
- 不自动改规则
- 不自动删除数据
- 不自动完成出库

Hermes 建议全部视为 suggestion，仍需人工确认后执行。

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

设计原则：

- 不做定时清理
- 大文件只保存路径和 hash
- 所有关键动作尽量可追责、可复盘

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

## GitHub 部署 / 协作说明

推荐仓库名：

- `wms-order-picking-system`

当前仓库建议忽略：

- `node_modules`
- `.env`
- 本地 SQLite 文件
- 上传文件
- 临时文件

如果本机没有 `gh` 命令，可以用以下命令手动推送：

```bash
git init
git add .
git commit -m "initial runnable WMS picking and label printing system"
git branch -M main
git remote add origin git@github.com:<your-account>/wms-order-picking-system.git
git push -u origin main
```

如果你使用 HTTPS：

```bash
git remote add origin https://github.com/<your-account>/wms-order-picking-system.git
git push -u origin main
```

## 测试完整流程

1. 启动系统
2. 进入 `/uploads`
3. 上传订单文件和 PDF
4. 检查 Dashboard 是否出现 import batch
5. 进入 `/waves`
6. 打开一个波次组详情
7. 进入扫描页 `/waves/[id]/scan`
8. 扫描或手动输入 SKU
9. 确认打印
10. 到以下页面核对数据是否更新：
    - `/waves`
    - `/exceptions`
    - `/settings`

重点核对：

- `scan_logs` 是否写入
- `outbound_logs` 是否写入
- `notification_logs` 是否写入
- `operation_logs` 是否写入
- 订单状态是否变为 `COMPLETED`

## 备注

- 当前实现优先保证本地可运行和真实流程留痕
- 企微、Hermes、API 自动导入都保留了接入口，但不会伪装成已经真实接通
- 下一阶段建议优先补：
  - 示例测试数据
  - 打印机接入
  - OCR
  - API importer
