import fs from "node:fs/promises";
import path from "node:path";
import pdf from "pdf-parse";
import { PDFDocument } from "pdf-lib";
import { buildFileHash, normalizeToken } from "@/lib/utils";
import { ParsedLabelPage } from "./types";

export async function splitPdfLabels(
  fileBuffer: Buffer,
  targetDir: string
): Promise<Array<{ pageNumber: number; filePath: string; bytes: Uint8Array }>> {
  const sourcePdf = await PDFDocument.load(fileBuffer);
  const pages = sourcePdf.getPageCount();
  const outputs: Array<{ pageNumber: number; filePath: string; bytes: Uint8Array }> = [];

  await fs.mkdir(targetDir, { recursive: true });

  for (let index = 0; index < pages; index += 1) {
    const pdfDoc = await PDFDocument.create();
    const [page] = await pdfDoc.copyPages(sourcePdf, [index]);
    pdfDoc.addPage(page);
    const bytes = await pdfDoc.save();
    const filePath = path.join(targetDir, `label-page-${index + 1}.pdf`);
    await fs.writeFile(filePath, bytes);
    outputs.push({ pageNumber: index + 1, filePath, bytes });
  }

  return outputs;
}

export async function parsePdfText(fileBuffer: Buffer) {
  const data = await pdf(fileBuffer);
  return data.text ?? "";
}

export function detectCBT(rawText: string) {
  return rawText.toUpperCase().includes("CBT");
}

export function detectShippingChannel(rawText: string) {
  const upper = rawText.toUpperCase();

  if (upper.includes("USPS")) return "USPS";
  if (upper.includes("UPS")) return "UPS";
  if (upper.includes("FEDEX")) return "FedEx";
  if (upper.includes("DHL")) return "DHL";

  return undefined;
}

export function extractTrackingNumber(rawText: string) {
  const patterns = [
    /TRACKING(?:\s+NUMBER)?[:#\s]*([A-Z0-9-]{8,})/i,
    /\b(9[2345][0-9]{20,25})\b/,
    /\b(1Z[0-9A-Z]{16})\b/i
  ];

  for (const pattern of patterns) {
    const match = rawText.match(pattern);
    if (match?.[1]) {
      return normalizeToken(match[1]);
    }
  }

  return undefined;
}

export function extractOrderId(rawText: string) {
  const match = rawText.match(/ORDER(?:\s+ID)?[:#\s]*([A-Z0-9-]{4,})/i);
  return match?.[1] ? normalizeToken(match[1]) : undefined;
}

export function extractLabelId(rawText: string) {
  const match = rawText.match(/LABEL(?:\s+ID)?[:#\s]*([A-Z0-9-]{4,})/i);
  return match?.[1] ? normalizeToken(match[1]) : undefined;
}

export async function fallbackOCR() {
  return {
    supported: false,
    message: "该 PDF 页无可识别文字，需要后续 OCR 模块支持。"
  };
}

export async function parseLabelPages(
  sourceBuffer: Buffer,
  targetDir: string
): Promise<ParsedLabelPage[]> {
  const pages = await splitPdfLabels(sourceBuffer, targetDir);
  const results: ParsedLabelPage[] = [];

  for (const page of pages) {
    const rawText = (await parsePdfText(Buffer.from(page.bytes))).trim();
    if (!rawText) {
      results.push({
        pageNumber: page.pageNumber,
        filePath: page.filePath,
        fileHash: buildFileHash(Buffer.from(page.bytes)),
        rawText,
        hasCbt: false,
        parseStatus: "OCR_REQUIRED"
      });
      continue;
    }

    results.push({
      pageNumber: page.pageNumber,
      filePath: page.filePath,
      fileHash: buildFileHash(Buffer.from(page.bytes)),
      rawText,
      hasCbt: detectCBT(rawText),
      shippingChannel: detectShippingChannel(rawText),
      trackingNumber: extractTrackingNumber(rawText),
      orderId: extractOrderId(rawText),
      labelId: extractLabelId(rawText),
      parseStatus: "PARSED"
    });
  }

  return results;
}
