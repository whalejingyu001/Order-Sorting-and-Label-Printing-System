import { ensureDefaultWaveRules } from "@/modules/wave-rules/service";

export async function ensureSystemBootstrap() {
  await ensureDefaultWaveRules();
}
