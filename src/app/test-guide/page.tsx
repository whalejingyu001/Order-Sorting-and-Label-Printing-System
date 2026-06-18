import { ActionLink, DataTable, Section } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { hasPermission, requirePagePermission } from "@/modules/auth/service";

export default async function TestGuidePage() {
  await ensureSystemBootstrap();
  const currentUser = await requirePagePermission(PERMISSIONS.DASHBOARD_READ, "/test-guide");

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Section title="测试流程引导页" description="按下面步骤操作，非技术人员也可以完整跑一遍浏览器测试流程。">
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {hasPermission(currentUser, PERMISSIONS.UPLOADS_MANAGE) ? <ActionLink href="/uploads">第一步：去上传页</ActionLink> : null}
          <ActionLink href="/waves">第三步：查看波次组</ActionLink>
          {hasPermission(currentUser, PERMISSIONS.EXCEPTIONS_MANAGE) ? <ActionLink href="/exceptions">第七步：看异常</ActionLink> : null}
          {hasPermission(currentUser, PERMISSIONS.SETTINGS_MANAGE) ? <ActionLink href="/settings">第七步：看系统日志</ActionLink> : null}
        </div>
      </Section>

      <Section title="操作步骤" description="建议严格按顺序点，第一次测试最省心。">
        <DataTable
          headers={["步骤", "操作", "页面", "说明"]}
          rows={[
            ["1", "上传订单 CSV", "/uploads", "使用 sample-data/sample-orders.csv"],
            ["2", "上传面单 PDF", "/uploads", "使用 sample-data/sample-labels.pdf"],
            ["3", "查看波次组", "/waves", "确认已生成五类波次和数量"],
            ["4", "进入波次扫描页", "/waves/[id]/scan", "从波次详情点“开始作业”进入"],
            ["5", "输入或扫描 SKU", "/waves/[id]/scan", "支持手输后回车，也支持扫码枪回车"],
            ["6", "确认打印面单", "/waves/[id]/scan", "点击打印后即视为完成出库"],
            ["7", "查看出库日志 / 异常日志", "/settings /exceptions", "核对通知、Hermes、异常和出库留痕"]
          ]}
        />
      </Section>

      <Section title="样例文件与测试 SKU" description="下面这几组最适合第一次做浏览器测试。">
        <DataTable
          headers={["文件/输入", "用途", "预期结果"]}
          rows={[
            ["sample-data/sample-orders.csv", "上传订单文件", "导入 5 个有效订单"],
            ["sample-data/sample-labels.pdf", "上传面单 PDF", "匹配 5 页，1 页进入异常"],
            ["CBT-SKU", "扫描 CBT 波次", "进入 CBT 订单并完成打印"],
            ["UPS-SKU", "扫描混合渠道波次", "进入 UPS/FedEx 混合渠道订单"],
            ["USPS-ONE", "扫描 USPS 单品波次", "进入单品订单并完成出库"],
            ["USPS-MULTI", "扫描 USPS 多品波次", "进入数量大于 1 的订单"],
            ["MIX-A / MIX-B", "扫描 USPS 混合 SKU 波次", "匹配同一多 SKU 订单"]
          ]}
        />
      </Section>
    </div>
  );
}
