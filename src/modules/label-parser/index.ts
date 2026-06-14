import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { LabelRecognitionMethod } from "@prisma/client";
import pdf from "pdf-parse";
import { PDFDocument } from "pdf-lib";
import { buildFileHash, normalizeToken, normalizeTrackingNumber, normalizeVisualLatinText } from "@/lib/utils";
import { requestHermesSuggestion } from "../agent/agent-orchestrator";
import {
  parseHermesTemplateSuggestion,
  resolveTemplateMatch
} from "../label-templates/service";
import { ParsedLabelPage } from "./types";

const execFileAsync = promisify(execFile);
export const CBT_PATTERNS = [
  /\bCBT\b/i,
  /\bCBT\s*C\d{2}\b/i,
  /\bCBT[,\.\s-]*C\d{2}\b/i,
  /CBT[A-Za-z0-9_-]*Carteret/i,
  /TTCBT/i,
  /Reference\d*\s*:\s*.*CBT/i,
  /Ref\.?\s*\d*\s*:\s*.*CBT/i,
  /Key[1Il]\s*:\s*.*CBT/i
] as const;

const FIXED_LENGTH_TRACKING_PREFIXES = [
  { prefix: "GFUS", length: 18 },
  { prefix: "UUS", length: 19 },
  { prefix: "SPX", length: 18 },
  { prefix: "1LS", length: 15 },
  { prefix: "1Z", length: 18 }
] as const;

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

export function filterLabelNoise(rawText: string) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const usefulLines = lines.filter((line) => {
    const upper = line.toUpperCase();

    if (isLikelyTrackingLine(line)) {
      return true;
    }

    if (/^\d{1,4}$/.test(line)) {
      return false;
    }

    if (/^JPT\d+$/i.test(line)) {
      return false;
    }

    if (/^[A-Z0-9-]+(\*[0-9]+)+$/i.test(line)) {
      return false;
    }

    if (/^[A-Z0-9-]{2,}[-/][A-Z0-9-]{2,}(\*[0-9]+)+$/i.test(line)) {
      return false;
    }

    if (
      /^[A-Z0-9-]{3,}$/i.test(line) &&
      !/(USPS|UPS|FEDEX|DHL|CBT|TRACK|GFUS|SWX|SPX|UUS|1Z|1LSD)/i.test(upper)
    ) {
      return false;
    }

    return true;
  });

  return usefulLines.join("\n").trim();
}

export function normalizeLabelText(rawText: string) {
  return normalizeVisualLatinText(rawText).replace(/\s+/g, " ").trim();
}

export function detectCbtLabel(rawText: string) {
  const normalized = normalizeLabelText(rawText);

  for (const pattern of CBT_PATTERNS) {
    const match = normalized.match(pattern);
    if (match) {
      return {
        isCbt: true,
        matchedPattern: pattern.source,
        matchedText: match[0]
      };
    }
  }

  return {
    isCbt: false
  };
}

export function detectCBT(rawText: string) {
  return detectCbtLabel(rawText).isCbt;
}

export function detectShippingChannel(rawText: string) {
  const upper = rawText.toUpperCase();
  const trackingNumber = extractTrackingNumber(rawText);
  const trackingChannel = trackingNumber ? detectShippingChannelByTrackingNumber(trackingNumber) : undefined;

  if (trackingChannel) {
    return trackingChannel;
  }

  if (upper.includes("USPS")) return "USPS";
  if (upper.includes("UPS")) return "UPS";
  if (upper.includes("FEDEX")) return "FedEx";
  if (upper.includes("DHL")) return "DHL";
  if (upper.includes("GFUS") || upper.includes("TEMUBTG") || upper.includes("TUBT")) return "GOFO";
  if (upper.includes("SWX") || upper.includes("SWIFTX")) return "Swift X";
  if (upper.includes("SPX")) return "SpeedX";
  if (upper.includes("UUS") || upper.includes("UNIUNI")) return "UniUni";
  if (upper.includes("LASERSHIP")) return "LaserShip";

  return undefined;
}

function extractFixedLengthTrackingByPrefix(rawText: string) {
  const compactText = normalizeVisualLatinText(rawText).replace(/[^A-Z0-9]/gi, "").toUpperCase();

  for (const candidate of FIXED_LENGTH_TRACKING_PREFIXES) {
    const start = compactText.indexOf(candidate.prefix);
    if (start < 0) {
      continue;
    }

    const value = compactText.slice(start, start + candidate.length);
    if (value.length === candidate.length) {
      return value;
    }
  }

  return undefined;
}

function extractUspsTracking(rawText: string) {
  const compactText = normalizeVisualLatinText(rawText).replace(/\s+/g, " ");
  const keywordMatch = compactText.match(
    /USPS\s+TRACKING\s*#?(?:\s*USPS\s+SHIP)?[^0-9]*((?:9(?:\s*\d){21}))/i
  );
  if (keywordMatch?.[1]) {
    return normalizeTrackingNumber(keywordMatch[1]);
  }

  const normalizedDigits = normalizeVisualLatinText(rawText).replace(/[^A-Z0-9]/gi, "");
  const candidateMatch = normalizedDigits.match(/9\d{21}/);
  if (candidateMatch?.[0]) {
    return candidateMatch[0];
  }

  return undefined;
}

export function extractTrackingNumber(rawText: string) {
  const fixedLengthPrefixMatch = extractFixedLengthTrackingByPrefix(rawText);
  if (fixedLengthPrefixMatch) {
    return fixedLengthPrefixMatch;
  }

  const uspsTracking = extractUspsTracking(rawText);
  if (uspsTracking) {
    return uspsTracking;
  }

  const compactText = normalizeVisualLatinText(rawText).replace(/\s+/g, " ");
  const patterns = [
    /FEDEX\s+TRACKING\s+ID#?\s*([0-9 ]{12,20})/i,
    /\b((?:1Z\s*[0-9A-Z](?:\s*[0-9A-Z]){15}))\b/i,
    /\b(SWX[0-9A-Z]{16,18}(?:\/\d+)?)\b/i,
    /\b((?:\d\s*){12})\b/,
    /TRACKING(?:\s+NUMBER)?[:#\s]*([A-Z0-9 /-]{8,})/i
  ];

  for (const pattern of patterns) {
    const match = compactText.match(pattern);
    if (match?.[1]) {
      const normalized = normalizeTrackingNumber(match[1]);
      if (normalized) {
        return normalized;
      }
    }
  }

  return undefined;
}

export async function fallbackOCR() {
  return {
    supported: false,
    message: "该 PDF 页无可识别文字，需要后续 OCR 模块支持。"
  };
}

async function ocrPdfPages(filePaths: string[]) {
  if (process.platform !== "darwin" || filePaths.length === 0) {
    return new Map<string, string>();
  }

  try {
    const scriptPath = path.join(process.cwd(), "scripts", "ocr-pdf-pages.swift");
    const { stdout } = await execFileAsync("/usr/bin/swift", [scriptPath, ...filePaths], {
      maxBuffer: 20 * 1024 * 1024
    });
    const parsed = JSON.parse(stdout) as Record<string, string>;
    return new Map(Object.entries(parsed));
  } catch {
    return new Map<string, string>();
  }
}

function isLikelyTrackingLine(line: string) {
  const compact = normalizeToken(line);
  const patterns = [
    /^9[0-9]{21}$/,
    /^GFUS[0-9A-Z]{14}$/i,
    /^SWX[0-9A-Z]{16,18}(?:\/\d+)?$/i,
    /^UUS[0-9A-Z]{16}$/i,
    /^SPX[A-Z0-9]{15}$/i,
    /^1Z[0-9A-Z]{16}$/i,
    /^1LS[0-9A-Z]{12}$/i,
    /^[0-9]{12}$/
  ];

  return patterns.some((pattern) => pattern.test(compact));
}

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

async function buildParsedPage(input: {
  pageNumber: number;
  filePath: string;
  fileHash: string;
  sourceText: string;
  originalText: string;
  recognitionMethod: LabelRecognitionMethod;
}) {
  const combinedText = [input.sourceText, input.originalText].filter(Boolean).join("\n");
  const templateMatch = combinedText
    ? await resolveTemplateMatch({
        text: combinedText,
        recognitionMethod: input.recognitionMethod
      })
    : null;

  const trackingNumber = templateMatch?.trackingNumber ?? extractTrackingNumber(combinedText);
  const shippingChannel =
    detectShippingChannelByTrackingNumber(trackingNumber) ??
    templateMatch?.shippingChannel ??
    detectShippingChannel(combinedText);
  const hasCbt = templateMatch?.hasCbt || detectCBT(combinedText);

  if (!trackingNumber && !shippingChannel && !hasCbt) {
    return null;
  }

  return {
    pageNumber: input.pageNumber,
    filePath: input.filePath,
    fileHash: input.fileHash,
    rawText: input.sourceText,
    originalText: input.originalText,
    hasCbt,
    shippingChannel,
    trackingNumber,
    labelTemplateId: templateMatch?.templateId,
    templateCode: templateMatch?.templateCode,
    templateName: templateMatch?.templateName,
    recognitionMethod: templateMatch
      ? input.recognitionMethod === "OCR"
        ? "OCR_TEMPLATE"
        : "TEMPLATE"
      : input.recognitionMethod,
    parseStatus: "PARSED"
  } satisfies ParsedLabelPage;
}

async function resolveHermesPage(input: {
  pageNumber: number;
  filePath: string;
  fileHash: string;
  sourceText: string;
  originalText: string;
}) {
  const candidateText = [input.sourceText, input.originalText].filter(Boolean).join("\n").trim();
  if (!candidateText) {
    return null;
  }

  const result = await requestHermesSuggestion("FIELD_MAPPING_SUGGESTION", {
    source: "label_parser",
    pageNumber: input.pageNumber,
    text: candidateText
  });

  const hermesText = typeof result.responseText === "string" ? result.responseText : "";
  const suggestion = parseHermesTemplateSuggestion(hermesText);
  const trackingNumber = suggestion.trackingNumber ?? extractTrackingNumber(hermesText);
  const shippingChannel =
    detectShippingChannelByTrackingNumber(trackingNumber) ??
    suggestion.shippingChannel ??
    detectShippingChannel(hermesText);
  const hasCbt = suggestion.hasCbt || detectCBT(hermesText);

  if (!trackingNumber && !shippingChannel && !hasCbt) {
    return null;
  }

  return {
    pageNumber: input.pageNumber,
    filePath: input.filePath,
    fileHash: input.fileHash,
    rawText: input.sourceText,
    originalText: input.originalText,
    hasCbt,
    shippingChannel,
    trackingNumber,
    recognitionMethod: "HERMES",
    hermesMessage: result.message,
    parseStatus: "PARSED"
  } satisfies ParsedLabelPage;
}

export async function parseLabelPages(
  sourceBuffer: Buffer,
  targetDir: string
): Promise<ParsedLabelPage[]> {
  const pages = await splitPdfLabels(sourceBuffer, targetDir);
  const extractedPages = [];

  for (const page of pages) {
    const originalText = (await parsePdfText(Buffer.from(page.bytes))).trim();
    const filteredText = filterLabelNoise(originalText);
    extractedPages.push({
      pageNumber: page.pageNumber,
      filePath: page.filePath,
      fileHash: buildFileHash(Buffer.from(page.bytes)),
      originalText,
      filteredText
    });
  }

  const ocrCandidates = extractedPages.filter((page) => {
    if (!page.filteredText) {
      return true;
    }

    const hasCbt = detectCBT(page.filteredText);
    const shippingChannel = detectShippingChannel(page.filteredText);
    const trackingNumber = extractTrackingNumber(page.filteredText);
    return !hasCbt && !shippingChannel && !trackingNumber;
  });

  const ocrResults = await ocrPdfPages(ocrCandidates.map((page) => page.filePath));

  const parsedPages: ParsedLabelPage[] = [];

  for (const page of extractedPages) {
    const ocrText = ocrResults.get(page.filePath)?.trim() ?? "";
    const filteredOcrText = filterLabelNoise(ocrText);

    const textMatch = await buildParsedPage({
      pageNumber: page.pageNumber,
      filePath: page.filePath,
      fileHash: page.fileHash,
      sourceText: page.filteredText,
      originalText: page.originalText,
      recognitionMethod: "TEXT"
    });

    if (textMatch) {
      parsedPages.push(textMatch);
      continue;
    }

    const ocrMatch = await buildParsedPage({
      pageNumber: page.pageNumber,
      filePath: page.filePath,
      fileHash: page.fileHash,
      sourceText: filteredOcrText,
      originalText: ocrText,
      recognitionMethod: "OCR"
    });

    if (ocrMatch) {
      parsedPages.push(ocrMatch);
      continue;
    }

    const hermesMatch = await resolveHermesPage({
      pageNumber: page.pageNumber,
      filePath: page.filePath,
      fileHash: page.fileHash,
      sourceText: filteredOcrText || page.filteredText,
      originalText: ocrText || page.originalText
    });

    if (hermesMatch) {
      parsedPages.push(hermesMatch);
      continue;
    }

    parsedPages.push({
      pageNumber: page.pageNumber,
      filePath: page.filePath,
      fileHash: page.fileHash,
      rawText: page.filteredText || filteredOcrText,
      originalText: page.originalText || ocrText,
      hasCbt: false,
      recognitionMethod: "TEXT",
      parseStatus: "UNMATCHED"
    });
  }

  return parsedPages;
}
