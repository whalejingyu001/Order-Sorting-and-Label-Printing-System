import { clearWaveDataAction } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { ActionAnchor, ActionLink, DataTable, ProgressText, Section, StatusPill } from "@/components/ui";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { hasPermission, requirePagePermission } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

export default async function WavesPage() {
  await ensureSystemBootstrap();
  const currentUser = await requirePagePermission(PERMISSIONS.WAVES_READ, "/waves");
  const waveGroups = await prisma.waveGroup.findMany({
    include: {
      orders: {
        where: {
          labelFilePath: {
            not: null
          }
        },
        select: {
          id: true
        }
      }
    },
    orderBy: { createdAt: "asc" }
  });

  return (
    <Section title="波次组列表页" description="展示五类波次组的总数、完成数和当前状态。">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 18
        }}
      >
        <div style={{ color: "var(--text-muted)", maxWidth: 720 }}>
          波次组会按 CBT 优先、渠道识别和 USPS SKU 结构自动分类。这里可以直接查看分组结果并导出拣货单或面单。
        </div>
        {hasPermission(currentUser, PERMISSIONS.DATA_RESET) ? (
          <form action={clearWaveDataAction}>
            <button type="submit" style={buttonStyle}>
              清空波次数据
            </button>
          </form>
        ) : null}
      </div>
      <DataTable
        headers={["波次组名称", "总订单数", "已完成", "未完成", "完成率", "状态", "操作"]}
        rows={waveGroups.map((group: (typeof waveGroups)[number]) => [
          group.name,
          group.totalOrders,
          group.completedOrders,
          Math.max(group.totalOrders - group.completedOrders, 0),
          <ProgressText key={`${group.id}-progress`} completed={group.completedOrders} total={group.totalOrders} />,
          <StatusPill key={`${group.id}-status`}>{group.status}</StatusPill>,
          <div key={`${group.id}-actions`} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <ActionLink href={`/waves/${group.id}`}>查看</ActionLink>
            {hasPermission(currentUser, PERMISSIONS.PICK_LIST_EXPORT) ? (
              <ActionAnchor
                href={`/api/waves/${group.id}/pick-list`}
                disabled={group.totalOrders === 0}
                title={group.totalOrders === 0 ? "当前波次组暂无拣货单可导出" : undefined}
              >
                导出拣货单
              </ActionAnchor>
            ) : null}
            {hasPermission(currentUser, PERMISSIONS.LABELS_EXPORT) ? (
              <ActionAnchor
                href={`/api/waves/${group.id}/labels`}
                disabled={group.orders.length === 0}
                title={group.orders.length === 0 ? "当前波次组暂无已匹配面单可导出" : undefined}
              >
                导出面单
              </ActionAnchor>
            ) : null}
          </div>
        ])}
      />
    </Section>
  );
}

const buttonStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 999,
  border: "1px solid rgba(255,255,255,0.18)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 100%), linear-gradient(135deg, var(--danger) 0%, #9f3941 100%)",
  boxShadow: "0 18px 34px rgba(208, 86, 95, 0.18), inset 0 1px 0 rgba(255,255,255,0.26)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))",
  color: "var(--accent-contrast)",
  cursor: "pointer",
  fontWeight: 600
};
