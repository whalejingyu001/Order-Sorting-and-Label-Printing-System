import { ensureDefaultWaveRules } from "@/modules/wave-rules/service";
import { ensureDefaultLabelTemplates } from "@/modules/label-templates/service";

export async function ensureSystemBootstrap() {
  await ensureDefaultWaveRules();
  await ensureDefaultLabelTemplates();
}
