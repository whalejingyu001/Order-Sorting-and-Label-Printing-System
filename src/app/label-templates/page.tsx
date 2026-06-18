import { Section } from "@/components/ui";
import { LabelTemplateStudio } from "@/components/label-template-studio";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { requirePagePermission } from "@/modules/auth/service";
import { listLabelTemplates } from "@/modules/label-templates/service";

export default async function LabelTemplatesPage() {
  await ensureSystemBootstrap();
  await requirePagePermission(PERMISSIONS.TEMPLATES_MANAGE, "/label-templates");
  const templates = await listLabelTemplates();

  return (
    <Section
      title="面单模板"
      description="现有模板和新加模板都改成可视化管理。上传样本面单后，直接框选追踪号、渠道、CBT 区域即可锁定规则。"
    >
      <LabelTemplateStudio
        templates={templates.map((template) => ({
          id: template.id,
          name: template.name,
          code: template.code,
          enabled: template.enabled,
          priority: template.priority,
          carrier: template.carrier,
          fixedChannel: template.fixedChannel,
          sampleFileName: template.sampleFileName,
          samplePageNumber: template.samplePageNumber,
          matchKeywords: template.matchKeywords,
          trackingPatterns: template.trackingPatterns,
          cbtKeywords: template.cbtKeywords,
          trackingRegion: template.trackingRegion,
          channelRegion: template.channelRegion,
          cbtRegion: template.cbtRegion
        }))}
      />
    </Section>
  );
}
