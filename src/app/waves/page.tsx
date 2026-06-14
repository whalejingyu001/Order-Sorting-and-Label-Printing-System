import { clearWaveDataAction } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { ActionAnchor, ActionLink, DataTable, ProgressText, Section, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function WavesPage() {
  await ensureSystemBootstrap();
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
      <form action={clearWaveDataAction} style={{ marginBottom: 18 }}>
        <button type="submit" style={buttonStyle}>
          清空波次数据
        </button>
      </form>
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
            <ActionAnchor
              href={`/api/waves/${group.id}/pick-list`}
              disabled={group.totalOrders === 0}
              title={group.totalOrders === 0 ? "当前波次组暂无拣货单可导出" : undefined}
            >
              导出拣货单
            </ActionAnchor>
            <ActionAnchor
              href={`/api/waves/${group.id}/labels`}
              disabled={group.orders.length === 0}
              title={group.orders.length === 0 ? "当前波次组暂无已匹配面单可导出" : undefined}
            >
              导出面单
            </ActionAnchor>
          </div>
        ])}
      />
    </Section>
  );
}

const buttonStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 14,
  border: "none",
  background: "var(--danger)",
  color: "white",
  cursor: "pointer"
};
