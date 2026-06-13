import { LabelRecognitionMethod } from "@prisma/client";

export type ParsedLabelPage = {
  pageNumber: number;
  filePath: string;
  fileHash: string;
  rawText: string;
  originalText?: string;
  hasCbt: boolean;
  shippingChannel?: string;
  trackingNumber?: string;
  labelTemplateId?: string;
  templateCode?: string;
  templateName?: string;
  recognitionMethod: LabelRecognitionMethod;
  hermesMessage?: string;
  parseStatus: "PARSED" | "UNMATCHED" | "OCR_REQUIRED";
};
