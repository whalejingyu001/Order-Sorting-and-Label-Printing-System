import { Prisma, WaveRule, WaveGroupType } from "@prisma/client";
import { DEFAULT_WAVE_RULES, WAVE_GROUP_DEFINITIONS } from "@/lib/constants";
import { isUsps, parseJsonInput } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { logOperation } from "../operation-logs/service";
import { WaveRuleCondition, WaveRuleContext } from "./types";
import { resolveWaveGroupType as resolveWaveGroupTypeFallback } from "../wave-engine/rules";

function evaluateCondition(context: WaveRuleContext, condition: WaveRuleCondition) {
  if (typeof condition.labelHasCbt === "boolean" && context.isCbt !== condition.labelHasCbt) {
    return false;
  }

  if (condition.shippingChannelIs) {
    const expected = condition.shippingChannelIs.toUpperCase();
    if (expected === "USPS" && !isUsps(context.shippingChannel)) {
      return false;
    }
    if (expected !== "USPS" && (context.shippingChannel ?? "").toUpperCase() !== expected) {
      return false;
    }
  }

  if (condition.shippingChannelNot) {
    const excluded = condition.shippingChannelNot.toUpperCase();
    if (excluded === "USPS" && isUsps(context.shippingChannel)) {
      return false;
    }
    if (excluded !== "USPS" && (context.shippingChannel ?? "").toUpperCase() === excluded) {
      return false;
    }
  }

  if (condition.minSkuKinds != null && context.skuKinds < condition.minSkuKinds) {
    return false;
  }
  if (condition.maxSkuKinds != null && context.skuKinds > condition.maxSkuKinds) {
    return false;
  }
  if (condition.exactSkuKinds != null && context.skuKinds !== condition.exactSkuKinds) {
    return false;
  }
  if (condition.minTotalQuantity != null && context.totalQuantity < condition.minTotalQuantity) {
    return false;
  }
  if (condition.maxTotalQuantity != null && context.totalQuantity > condition.maxTotalQuantity) {
    return false;
  }
  if (condition.exactTotalQuantity != null && context.totalQuantity !== condition.exactTotalQuantity) {
    return false;
  }

  return true;
}

export async function ensureDefaultWaveRules() {
  for (const rule of DEFAULT_WAVE_RULES) {
    await prisma.waveRule.upsert({
      where: { code: rule.code },
      update: {
        name: rule.name,
        priority: rule.priority,
        enabled: rule.enabled,
        conditionJson: rule.conditionJson as Prisma.InputJsonValue,
        targetWaveType: rule.targetWaveType,
        targetWaveName: rule.targetWaveName
      },
      create: {
        name: rule.name,
        code: rule.code,
        priority: rule.priority,
        enabled: rule.enabled,
        conditionJson: rule.conditionJson as Prisma.InputJsonValue,
        targetWaveType: rule.targetWaveType,
        targetWaveName: rule.targetWaveName
      }
    });
  }
}

export async function listWaveRules() {
  await ensureDefaultWaveRules();
  return prisma.waveRule.findMany({
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }]
  });
}

export async function resolveWaveRuleTarget(context: WaveRuleContext) {
  const rules = await prisma.waveRule.findMany({
    where: { enabled: true },
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }]
  });

  if (rules.length === 0) {
    const fallbackType = resolveWaveGroupTypeFallback(context);
    return WAVE_GROUP_DEFINITIONS[fallbackType];
  }

  for (const rule of rules) {
    const condition = parseJsonInput<WaveRuleCondition>(JSON.stringify(rule.conditionJson), {});
    if (evaluateCondition(context, condition)) {
      return {
        name: rule.targetWaveName,
        type: rule.targetWaveType
      };
    }
  }

  const fallbackType = resolveWaveGroupTypeFallback(context);
  return WAVE_GROUP_DEFINITIONS[fallbackType];
}

export async function updateWaveRule(input: {
  id: string;
  priority: number;
  enabled: boolean;
  conditionJson: string;
}) {
  const condition = parseJsonInput<Record<string, unknown>>(input.conditionJson, {});
  const updated = await prisma.waveRule.update({
    where: { id: input.id },
    data: {
      priority: input.priority,
      enabled: input.enabled,
      conditionJson: condition as Prisma.InputJsonValue
    }
  });

  await logOperation({
    action: "wave_rule.updated",
    entityType: "wave_rule",
    entityId: updated.id,
    detailJson: {
      priority: updated.priority,
      enabled: updated.enabled,
      conditionJson: updated.conditionJson
    }
  });

  return updated;
}

export async function getWaveTypeDefinitions() {
  return Object.values(WAVE_GROUP_DEFINITIONS);
}
