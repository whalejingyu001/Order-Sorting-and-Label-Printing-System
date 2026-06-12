export type ParsedLabelPage = {
  pageNumber: number;
  filePath: string;
  fileHash: string;
  rawText: string;
  hasCbt: boolean;
  shippingChannel?: string;
  trackingNumber?: string;
  orderId?: string;
  labelId?: string;
  parseStatus: "PARSED" | "UNMATCHED" | "OCR_REQUIRED";
};
