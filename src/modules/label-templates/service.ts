import fs from "node:fs/promises";
import path from "node:path";
import { LabelRecognitionMethod, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildFileHash, normalizeToken, parseJsonInput } from "@/lib/utils";

type LabelTemplateConfig = {
  name: string;
  code: string;
  enabled: boolean;
  priority: number;
  carrier?: string;
  fixedChannel?: string;
  matchKeywords?: string[];
  trackingPatterns?: string[];
  cbtKeywords?: string[];
};

export type TemplateRegion = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ResolvedTemplateMatch = {
  templateId: string;
  templateCode: string;
  templateName: string;
  recognitionMethod: LabelRecognitionMethod;
  trackingNumber?: string;
  shippingChannel?: string;
  hasCbt: boolean;
};

const DEFAULT_LABEL_TEMPLATES: LabelTemplateConfig[] = [
  {
    name: "GOFO CBT 模板",
    code: "gofo-cbt",
    enabled: true,
    priority: 10,
    carrier: "GOFO",
    fixedChannel: "GOFO",
    matchKeywords: ["TEMUBTG", "TUBT", "GFUS"],
    trackingPatterns: ["\\bGFUS[0-9A-Z]{14}\\b"],
    cbtKeywords: ["TEMUBTG", "CBT", "TIKTOK-CBT"]
  },
  {
    name: "FedEx eVS 模板",
    code: "fedex-evs",
    enabled: true,
    priority: 20,
    carrier: "FedEx",
    fixedChannel: "FedEx",
    matchKeywords: ["FEDEX TRACKING ID#", "FEDEX GROUND", "E-VS"],
    trackingPatterns: ["\\b[0-9]{12}\\b"],
    cbtKeywords: []
  },
  {
    name: "LaserShip 模板",
    code: "lasership",
    enabled: true,
    priority: 35,
    carrier: "LaserShip",
    fixedChannel: "LaserShip",
    matchKeywords: ["LASERSHIP", "1LS"],
    trackingPatterns: ["\\b1LS[0-9A-Z]{12}\\b"],
    cbtKeywords: []
  },
  {
    name: "SpeedX 模板",
    code: "speedx",
    enabled: true,
    priority: 40,
    carrier: "Swift X",
    fixedChannel: "Swift X",
    matchKeywords: ["SWIFTX-EXPRESS.COM", "SWX", "PRINTED AT:"],
    trackingPatterns: ["\\bSWX[0-9A-Z]{18}(?:/\\d+)?\\b"],
    cbtKeywords: []
  },
  {
    name: "SpeedX SPX 模板",
    code: "spx",
    enabled: true,
    priority: 50,
    carrier: "SpeedX",
    fixedChannel: "SpeedX",
    matchKeywords: ["SPXORH", "ORH-", "SHIP TO:"],
    trackingPatterns: ["\\bSPX[A-Z0-9]{15}\\b"],
    cbtKeywords: []
  },
  {
    name: "UniUni 模板",
    code: "uniuni",
    enabled: true,
    priority: 60,
    carrier: "UniUni",
    fixedChannel: "UniUni",
    matchKeywords: ["UUS", "UNIUNI"],
    trackingPatterns: ["\\bUUS[0-9A-Z]{16}\\b"],
    cbtKeywords: []
  },
  {
    name: "UPS Ground 模板",
    code: "ups-ground",
    enabled: true,
    priority: 30,
    carrier: "UPS",
    fixedChannel: "UPS",
    matchKeywords: ["UPS GROUND SAVER", "TRACKING #:", "1Z", "UPS"],
    trackingPatterns: ["\\b(?:1Z\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z]\\s*[0-9A-Z])\\b", "\\b1LS[0-9A-Z]{12}\\b"],
    cbtKeywords: []
  },
  {
    name: "USPS APIs 模板",
    code: "usps-apis",
    enabled: true,
    priority: 40,
    carrier: "USPS",
    fixedChannel: "USPS",
    matchKeywords: ["USPS APIs", "USPS GROUND ADVANTAGE", "USPS SHIP"],
    trackingPatterns: ["\\b9[0-9\\s]{21}\\b"],
    cbtKeywords: []
  }
];

function normalizeKeywordList(value: Prisma.JsonValue | null | undefined) {
  if (!value) {
    return [] as string[];
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return [];
}

function parsePatternList(value: Prisma.JsonValue | null | undefined) {
  return normalizeKeywordList(value).map((pattern) => {
    try {
      return new RegExp(pattern, "i");
    } catch {
      return null;
    }
  }).filter((pattern): pattern is RegExp => Boolean(pattern));
}

function extractTrackingByPatterns(patterns: RegExp[], text: string) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    const value = match?.[1] ?? match?.[0];
    if (!value) {
      continue;
    }

    return normalizeToken(value).replace(/\/\d+$/, "");
  }

  return undefined;
}

function keywordMatched(text: string, keywords: string[]) {
  const upperText = text.toUpperCase();
  return keywords.some((keyword) => upperText.includes(keyword.toUpperCase()));
}

export async function ensureDefaultLabelTemplates() {
  for (const template of DEFAULT_LABEL_TEMPLATES) {
    await prisma.labelTemplate.upsert({
      where: { code: template.code },
      update: {
        name: template.name,
        enabled: template.enabled,
        priority: template.priority,
        carrier: template.carrier,
        fixedChannel: template.fixedChannel,
        matchKeywords: template.matchKeywords,
        trackingPatterns: template.trackingPatterns,
        cbtKeywords: template.cbtKeywords
      },
      create: {
        name: template.name,
        code: template.code,
        enabled: template.enabled,
        priority: template.priority,
        carrier: template.carrier,
        fixedChannel: template.fixedChannel,
        matchKeywords: template.matchKeywords,
        trackingPatterns: template.trackingPatterns,
        cbtKeywords: template.cbtKeywords
      }
    });
  }
}

export async function listLabelTemplates() {
  const templates = await prisma.labelTemplate.findMany({
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }]
  });

  return templates.map((template) => ({
    ...template,
    matchKeywords: normalizeKeywordList(template.matchKeywords),
    trackingPatterns: normalizeKeywordList(template.trackingPatterns),
    cbtKeywords: normalizeKeywordList(template.cbtKeywords),
    trackingRegion: parseRegion(template.trackingRegion),
    channelRegion: parseRegion(template.channelRegion),
    cbtRegion: parseRegion(template.cbtRegion)
  }));
}

export async function createLabelTemplate(input: {
  name: string;
  code: string;
  priority: number;
  enabled: boolean;
  carrier?: string;
  fixedChannel?: string;
  matchKeywordsText?: string;
  trackingPatternsText?: string;
  cbtKeywordsText?: string;
  sampleFile?: File | null;
  samplePageNumber?: number;
  trackingRegionJson?: string;
  channelRegionJson?: string;
  cbtRegionJson?: string;
}) {
  const created = await prisma.labelTemplate.create({
    data: {
      name: input.name,
      code: input.code,
      priority: input.priority,
      enabled: input.enabled,
      carrier: input.carrier || null,
      fixedChannel: input.fixedChannel || null,
      matchKeywords: splitTextareaList(input.matchKeywordsText),
      trackingPatterns: splitTextareaList(input.trackingPatternsText),
      cbtKeywords: splitTextareaList(input.cbtKeywordsText),
      samplePageNumber: input.samplePageNumber ?? 1,
      trackingRegion: parseRegionInput(input.trackingRegionJson),
      channelRegion: parseRegionInput(input.channelRegionJson),
      cbtRegion: parseRegionInput(input.cbtRegionJson)
    }
  });

  if (input.sampleFile && input.sampleFile.size > 0) {
    const stored = await saveTemplateSample(created.id, input.sampleFile);
    return prisma.labelTemplate.update({
      where: { id: created.id },
      data: {
        sampleFileName: input.sampleFile.name,
        sampleFilePath: stored.filePath
      }
    });
  }

  return created;
}

export async function updateLabelTemplate(input: {
  id: string;
  name: string;
  priority: number;
  enabled: boolean;
  carrier?: string;
  fixedChannel?: string;
  matchKeywordsText?: string;
  trackingPatternsText?: string;
  cbtKeywordsText?: string;
  sampleFile?: File | null;
  samplePageNumber?: number;
  trackingRegionJson?: string;
  channelRegionJson?: string;
  cbtRegionJson?: string;
}) {
  let sampleFileName: string | null | undefined;
  let sampleFilePath: string | null | undefined;

  if (input.sampleFile && input.sampleFile.size > 0) {
    const stored = await saveTemplateSample(input.id, input.sampleFile);
    sampleFileName = input.sampleFile.name;
    sampleFilePath = stored.filePath;
  }

  return updateLabelTemplateRecord({
    id: input.id,
    name: input.name,
    priority: input.priority,
    enabled: input.enabled,
    carrier: input.carrier,
    fixedChannel: input.fixedChannel,
    matchKeywordsText: input.matchKeywordsText,
    trackingPatternsText: input.trackingPatternsText,
    cbtKeywordsText: input.cbtKeywordsText,
    sampleFileName,
    sampleFilePath,
    samplePageNumber: input.samplePageNumber,
    trackingRegionJson: input.trackingRegionJson,
    channelRegionJson: input.channelRegionJson,
    cbtRegionJson: input.cbtRegionJson
  });
}

export async function updateLabelTemplateRecord(input: {
  id: string;
  name: string;
  priority: number;
  enabled: boolean;
  carrier?: string;
  fixedChannel?: string;
  matchKeywordsText?: string;
  trackingPatternsText?: string;
  cbtKeywordsText?: string;
  sampleFileName?: string | null;
  sampleFilePath?: string | null;
  samplePageNumber?: number;
  trackingRegionJson?: string;
  channelRegionJson?: string;
  cbtRegionJson?: string;
}) {
  return prisma.labelTemplate.update({
    where: { id: input.id },
    data: {
      name: input.name,
      priority: input.priority,
      enabled: input.enabled,
      carrier: input.carrier || null,
      fixedChannel: input.fixedChannel || null,
      matchKeywords: splitTextareaList(input.matchKeywordsText),
      trackingPatterns: splitTextareaList(input.trackingPatternsText),
      cbtKeywords: splitTextareaList(input.cbtKeywordsText),
      sampleFileName: input.sampleFileName,
      sampleFilePath: input.sampleFilePath,
      samplePageNumber: input.samplePageNumber ?? 1,
      trackingRegion: parseRegionInput(input.trackingRegionJson),
      channelRegion: parseRegionInput(input.channelRegionJson),
      cbtRegion: parseRegionInput(input.cbtRegionJson)
    }
  });
}

function splitTextareaList(value?: string) {
  return (value ?? "")
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function resolveTemplateMatch(input: {
  text: string;
  recognitionMethod: LabelRecognitionMethod;
}) {
  const templates = await prisma.labelTemplate.findMany({
    where: { enabled: true },
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }]
  });

  for (const template of templates) {
    const keywords = normalizeKeywordList(template.matchKeywords);
    const patterns = parsePatternList(template.trackingPatterns);
    const cbtKeywords = normalizeKeywordList(template.cbtKeywords);
    const keywordHit = keywordMatched(input.text, keywords);
    const trackingNumber = extractTrackingByPatterns(patterns, input.text);

    if (!keywordHit) {
      continue;
    }

    return {
      templateId: template.id,
      templateCode: template.code,
      templateName: template.name,
      recognitionMethod: input.recognitionMethod,
      trackingNumber,
      shippingChannel: template.fixedChannel || template.carrier || undefined,
      hasCbt: keywordMatched(input.text, cbtKeywords)
    } satisfies ResolvedTemplateMatch;
  }

  return null;
}

export function parseTemplateListText(value: Prisma.JsonValue | null | undefined) {
  return normalizeKeywordList(value).join("\n");
}

export function parseTemplateRegionText(value: Prisma.JsonValue | null | undefined) {
  const region = parseRegion(value);
  return region ? JSON.stringify(region) : "";
}

function parseRegion(value: Prisma.JsonValue | null | undefined) {
  if (!value || Array.isArray(value) || typeof value !== "object") {
    return null;
  }

  const candidate = value as Record<string, unknown>;
  const x = Number(candidate.x);
  const y = Number(candidate.y);
  const width = Number(candidate.width);
  const height = Number(candidate.height);

  if ([x, y, width, height].some((item) => Number.isNaN(item))) {
    return null;
  }

  return { x, y, width, height } satisfies TemplateRegion;
}

function parseRegionInput(value?: string) {
  const parsed = parseJsonInput<TemplateRegion | null>(value || "", null);
  if (!parsed) {
    return Prisma.JsonNull;
  }

  return {
    x: parsed.x,
    y: parsed.y,
    width: parsed.width,
    height: parsed.height
  } satisfies Prisma.InputJsonValue;
}

async function saveTemplateSample(templateId: string, sampleFile: File) {
  const bytes = Buffer.from(await sampleFile.arrayBuffer());
  const targetDir = path.join(process.cwd(), "storage", "template-samples", templateId);
  await fs.mkdir(targetDir, { recursive: true });
  const fileName = `${buildFileHash(bytes).slice(0, 16)}-${sampleFile.name}`;
  const filePath = path.join(targetDir, fileName);
  await fs.writeFile(filePath, bytes);

  return {
    fileName,
    filePath
  };
}

export function parseHermesTemplateSuggestion(value: string) {
  const parsed = parseJsonInput<Record<string, unknown>>(value, {});
  return {
    trackingNumber:
      typeof parsed.trackingNumber === "string" ? normalizeToken(parsed.trackingNumber) : undefined,
    shippingChannel:
      typeof parsed.shippingChannel === "string" ? String(parsed.shippingChannel).trim() : undefined,
    hasCbt: typeof parsed.hasCbt === "boolean" ? parsed.hasCbt : false
  };
}
