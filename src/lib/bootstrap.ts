import { ensureDefaultWaveRules } from "@/modules/wave-rules/service";
import { ensureDefaultLabelTemplates } from "@/modules/label-templates/service";
import { ensureAccessControlBootstrap } from "@/modules/auth/service";

export async function ensureSystemBootstrap() {
  await ensureAccessControlBootstrap();
  await ensureDefaultWaveRules();
  await ensureDefaultLabelTemplates();
}
