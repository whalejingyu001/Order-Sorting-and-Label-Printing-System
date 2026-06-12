import { prisma } from "@/lib/prisma";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { ActionLink, DataTable, ProgressText, Section, StatusPill } from "@/components/ui";

export default async function WavesPage() {
  await ensureSystemBootstrap();
  const waveGroups = await prisma.waveGroup.findMany({
    orderBy: { createdAt: "asc" }
  });

  return (
    <Section title="波次组列表页" description="展示五类波次组的总数、完成数和当前状态。">
      <DataTable
        headers={["波次组名称", "总订单数", "已完成", "未完成", "完成率", "状态", "操作"]}
        rows={waveGroups.map((group: (typeof waveGroups)[number]) => [
          group.name,
          group.totalOrders,
          group.completedOrders,
          Math.max(group.totalOrders - group.completedOrders, 0),
          <ProgressText key={`${group.id}-progress`} completed={group.completedOrders} total={group.totalOrders} />,
          <StatusPill key={`${group.id}-status`}>{group.status}</StatusPill>,
          <ActionLink key={`${group.id}-action`} href={`/waves/${group.id}`}>
            查看
          </ActionLink>
        ])}
      />
    </Section>
  );
}
