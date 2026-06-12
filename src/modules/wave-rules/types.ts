import { Prisma, WaveGroupType } from "@prisma/client";

export type WaveRuleCondition = {
  labelHasCbt?: boolean;
  shippingChannelIs?: string;
  shippingChannelNot?: string;
  minSkuKinds?: number;
  maxSkuKinds?: number;
  exactSkuKinds?: number;
  minTotalQuantity?: number;
  maxTotalQuantity?: number;
  exactTotalQuantity?: number;
};

export type WaveRuleContext = {
  shippingChannel?: string | null;
  isCbt: boolean;
  skuKinds: number;
  totalQuantity: number;
};

export type EditableWaveRule = {
  id: string;
  name: string;
  code: string;
  priority: number;
  enabled: boolean;
  conditionJson: Prisma.JsonValue;
  targetWaveType: WaveGroupType;
  targetWaveName: string;
};
