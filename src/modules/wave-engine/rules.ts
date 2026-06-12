import { WaveGroupType } from "@prisma/client";
import { isUsps } from "@/lib/utils";

export type OrderForWaveRule = {
  shippingChannel?: string | null;
  isCbt: boolean;
  skuKinds: number;
  totalQuantity: number;
};

export function resolveWaveGroupType(order: OrderForWaveRule): WaveGroupType {
  if (order.isCbt) {
    return "CBT";
  }

  if (!isUsps(order.shippingChannel)) {
    return "MIXED_CHANNEL";
  }

  if (order.skuKinds > 1) {
    return "USPS_MULTI_SKU";
  }

  if (order.totalQuantity > 1) {
    return "USPS_MULTI_QTY";
  }

  return "USPS_SINGLE";
}
