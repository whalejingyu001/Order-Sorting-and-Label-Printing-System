import { normalizeTrackingNumber } from "@/lib/utils";

export function detectShippingChannelByTrackingNumber(trackingNumber?: string | null) {
  const normalized = normalizeTrackingNumber(trackingNumber);

  if (!normalized) {
    return undefined;
  }

  if (/^9[0-9]{21}$/.test(normalized)) return "USPS";
  if (/^GFUS[0-9A-Z]{14}$/i.test(normalized)) return "GOFO";
  if (/^UUS[0-9A-Z]{16}$/i.test(normalized)) return "UniUni";
  if (/^SWX[0-9A-Z]{16,18}$/i.test(normalized)) return "Swift X";
  if (/^1Z[0-9A-Z]{16}$/i.test(normalized)) return "UPS";
  if (/^SPX[A-Z0-9]{15}$/i.test(normalized)) return "SpeedX";
  if (/^1LS[0-9A-Z]{12}$/i.test(normalized)) return "LaserShip";
  if (/^[0-9]{12}$/.test(normalized)) return "FedEx";

  return undefined;
}
