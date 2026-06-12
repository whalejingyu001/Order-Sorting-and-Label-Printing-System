import { WaveGroupType } from "@prisma/client";

export const WAVE_GROUP_DEFINITIONS: Record<
  WaveGroupType,
  { name: string; type: WaveGroupType }
> = {
  CBT: { name: "CBT 订单", type: "CBT" },
  MIXED_CHANNEL: { name: "混合渠道订单", type: "MIXED_CHANNEL" },
  USPS_MULTI_SKU: { name: "USPS 混合 SKU 订单", type: "USPS_MULTI_SKU" },
  USPS_MULTI_QTY: { name: "USPS 多品订单", type: "USPS_MULTI_QTY" },
  USPS_SINGLE: { name: "USPS 单品订单", type: "USPS_SINGLE" }
};

export const REQUIRED_ORDER_FIELDS = [
  "order_id",
  "sku",
  "quantity",
  "tracking_number",
  "label_id",
  "shipping_channel"
] as const;

export const DEFAULT_WAVE_RULES = [
  {
    name: "CBT 订单",
    code: "default-cbt",
    priority: 10,
    enabled: true,
    conditionJson: {
      labelHasCbt: true
    },
    targetWaveType: "CBT" as WaveGroupType,
    targetWaveName: "CBT 订单"
  },
  {
    name: "混合渠道订单",
    code: "default-mixed-channel",
    priority: 20,
    enabled: true,
    conditionJson: {
      shippingChannelNot: "USPS",
      labelHasCbt: false
    },
    targetWaveType: "MIXED_CHANNEL" as WaveGroupType,
    targetWaveName: "混合渠道订单"
  },
  {
    name: "USPS 混合 SKU 订单",
    code: "default-usps-multi-sku",
    priority: 30,
    enabled: true,
    conditionJson: {
      shippingChannelIs: "USPS",
      minSkuKinds: 2
    },
    targetWaveType: "USPS_MULTI_SKU" as WaveGroupType,
    targetWaveName: "USPS 混合 SKU 订单"
  },
  {
    name: "USPS 多品订单",
    code: "default-usps-multi-qty",
    priority: 40,
    enabled: true,
    conditionJson: {
      shippingChannelIs: "USPS",
      exactSkuKinds: 1,
      minTotalQuantity: 2
    },
    targetWaveType: "USPS_MULTI_QTY" as WaveGroupType,
    targetWaveName: "USPS 多品订单"
  },
  {
    name: "USPS 单品订单",
    code: "default-usps-single",
    priority: 50,
    enabled: true,
    conditionJson: {
      shippingChannelIs: "USPS",
      exactSkuKinds: 1,
      exactTotalQuantity: 1
    },
    targetWaveType: "USPS_SINGLE" as WaveGroupType,
    targetWaveName: "USPS 单品订单"
  }
] as const;

export const DEFAULT_HERMES_MODE = "advisory";
