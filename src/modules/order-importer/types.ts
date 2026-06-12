export type OrderFieldMapping = {
  orderId: string;
  sku: string;
  quantity: string;
  trackingNumber?: string;
  labelId?: string;
  shippingChannel?: string;
};

export type ParsedOrderRow = {
  orderId: string;
  sku: string;
  quantity: number;
  trackingNumber?: string;
  labelId?: string;
  shippingChannel?: string;
};
