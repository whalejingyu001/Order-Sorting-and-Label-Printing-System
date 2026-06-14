"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { confirmPrint, handleSkuScan } from "@/modules/scan-engine/service";
import { requestHermesSuggestion } from "@/modules/agent/agent-orchestrator";
import { processUploadBatch } from "@/modules/batch-service";
import {
  analyzeExceptionWithHermes,
  resolveExceptionManually,
  returnOrderToException
} from "@/modules/exception-engine/service";
import { importInventoryFile } from "@/modules/inventory/service";
import { createLabelTemplate, updateLabelTemplate } from "@/modules/label-templates/service";
import { updateWaveRule } from "@/modules/wave-rules/service";
import { prisma } from "@/lib/prisma";

export async function uploadBatchAction(formData: FormData) {
  await ensureSystemBootstrap();
  const batchName = String(formData.get("batchName") || "").trim();
  const orderFile = formData.get("orderFile");
  const labelFile = formData.get("labelFile");

  if (!(orderFile instanceof File) || !(labelFile instanceof File)) {
    throw new Error("请上传订单文件和面单 PDF。");
  }

  await processUploadBatch({
    batchName: batchName || `批次-${new Date().toISOString()}`,
    orderFile,
    labelFile,
    mapping: {
      orderId: String(formData.get("mapOrderId") || "order_id"),
      sku: String(formData.get("mapSku") || "sku"),
      quantity: String(formData.get("mapQuantity") || "quantity"),
      trackingNumber: String(formData.get("mapTrackingNumber") || "tracking_number"),
      labelId: String(formData.get("mapLabelId") || "label_id"),
      shippingChannel: String(formData.get("mapShippingChannel") || "shipping_channel")
    }
  });

  revalidatePath("/");
  revalidatePath("/uploads");
  revalidatePath("/waves");
  revalidatePath("/exceptions");
}

export async function scanSkuAction(formData: FormData) {
  await ensureSystemBootstrap();
  const waveGroupId = String(formData.get("waveGroupId") || "");
  const sku = String(formData.get("sku") || "").trim().toUpperCase();
  const workstationId = String(formData.get("workstationId") || "").trim() || undefined;

  if (!waveGroupId || !sku) {
    throw new Error("请提供波次组和 SKU。");
  }

  const result = await handleSkuScan(waveGroupId, sku, workstationId);
  revalidatePath(`/waves/${waveGroupId}/scan`);
  revalidatePath(`/waves/${waveGroupId}`);
  revalidatePath("/waves");
  revalidatePath("/");

  if (!result.success || !result.order) {
    redirect(
      `/waves/${waveGroupId}/scan?error=${encodeURIComponent(result.message ?? "SKU 匹配失败")}`
    );
  }

  redirect(`/waves/${waveGroupId}/scan?orderPk=${result.order.id}`);
}

export async function printLabelAction(formData: FormData) {
  await ensureSystemBootstrap();
  const orderPk = String(formData.get("orderPk") || "");
  const sku = String(formData.get("sku") || "").trim().toUpperCase();
  const waveGroupId = String(formData.get("waveGroupId") || "");
  const workstationId = String(formData.get("workstationId") || "").trim() || undefined;

  await confirmPrint(orderPk, sku, workstationId);
  revalidatePath("/waves");
  revalidatePath("/");
  revalidatePath("/exceptions");
  revalidatePath("/settings");
  redirect(`/waves/${waveGroupId}/scan?printed=1`);
}

export async function updateWaveRuleAction(formData: FormData) {
  const id = String(formData.get("id") || "");
  const priority = Number(formData.get("priority") || 0);
  const enabled = String(formData.get("enabled") || "") === "on";
  const conditionJson = String(formData.get("conditionJson") || "{}");

  await updateWaveRule({
    id,
    priority,
    enabled,
    conditionJson
  });

  revalidatePath("/rules");
  revalidatePath("/waves");
}

export async function requestHermesDailyReportAction() {
  await requestHermesSuggestion("DAILY_REPORT", {
    requestedAt: new Date().toISOString()
  });
  revalidatePath("/");
  revalidatePath("/settings");
}

export async function requestHermesRuleSuggestionAction() {
  await requestHermesSuggestion("RULE_OPTIMIZATION", {
    requestedAt: new Date().toISOString()
  });
  revalidatePath("/rules");
  revalidatePath("/settings");
}

export async function requestHermesExceptionAnalysisAction() {
  await requestHermesSuggestion("EXCEPTION_ANALYSIS", {
    requestedAt: new Date().toISOString()
  });
  revalidatePath("/exceptions");
  revalidatePath("/settings");
}

export async function requestHermesExceptionItemAction(formData: FormData) {
  await ensureSystemBootstrap();

  await analyzeExceptionWithHermes(String(formData.get("exceptionId") || ""));

  revalidatePath("/exceptions");
  revalidatePath("/settings");
}

export async function requestHermesExceptionByIdAction(exceptionId: string) {
  await ensureSystemBootstrap();

  await analyzeExceptionWithHermes(exceptionId);

  revalidatePath("/exceptions");
  revalidatePath("/settings");
}

export async function createLabelTemplateAction(formData: FormData) {
  await ensureSystemBootstrap();
  const sampleFile = formData.get("sampleFile");

  await createLabelTemplate({
    name: String(formData.get("name") || "").trim(),
    code: String(formData.get("code") || "").trim(),
    priority: Number(formData.get("priority") || 100),
    enabled: String(formData.get("enabled") || "") === "on",
    carrier: String(formData.get("carrier") || "").trim(),
    fixedChannel: String(formData.get("fixedChannel") || "").trim(),
    matchKeywordsText: String(formData.get("matchKeywordsText") || ""),
    trackingPatternsText: String(formData.get("trackingPatternsText") || ""),
    cbtKeywordsText: String(formData.get("cbtKeywordsText") || ""),
    sampleFile: sampleFile instanceof File ? sampleFile : null,
    samplePageNumber: Number(formData.get("samplePageNumber") || 1),
    trackingRegionJson: String(formData.get("trackingRegionJson") || ""),
    channelRegionJson: String(formData.get("channelRegionJson") || ""),
    cbtRegionJson: String(formData.get("cbtRegionJson") || "")
  });

  revalidatePath("/label-templates");
}

export async function updateLabelTemplateAction(formData: FormData) {
  await ensureSystemBootstrap();
  const sampleFile = formData.get("sampleFile");

  await updateLabelTemplate({
    id: String(formData.get("id") || ""),
    name: String(formData.get("name") || "").trim(),
    priority: Number(formData.get("priority") || 100),
    enabled: String(formData.get("enabled") || "") === "on",
    carrier: String(formData.get("carrier") || "").trim(),
    fixedChannel: String(formData.get("fixedChannel") || "").trim(),
    matchKeywordsText: String(formData.get("matchKeywordsText") || ""),
    trackingPatternsText: String(formData.get("trackingPatternsText") || ""),
    cbtKeywordsText: String(formData.get("cbtKeywordsText") || ""),
    sampleFile: sampleFile instanceof File ? sampleFile : null,
    samplePageNumber: Number(formData.get("samplePageNumber") || 1),
    trackingRegionJson: String(formData.get("trackingRegionJson") || ""),
    channelRegionJson: String(formData.get("channelRegionJson") || ""),
    cbtRegionJson: String(formData.get("cbtRegionJson") || "")
  });

  revalidatePath("/label-templates");
}

export async function resolveExceptionAction(formData: FormData) {
  await ensureSystemBootstrap();

  const result = await resolveExceptionManually({
    exceptionId: String(formData.get("exceptionId") || ""),
    trackingNumber: String(formData.get("trackingNumber") || "").trim(),
    shippingChannel: String(formData.get("shippingChannel") || "").trim(),
    hasCbt: String(formData.get("hasCbt") || "") === "on",
    note: String(formData.get("note") || "").trim()
  });

  revalidatePath("/exceptions");
  revalidatePath("/waves");
  revalidatePath("/");

  if (result.resolved && result.waveGroupId) {
    redirect(`/waves/${result.waveGroupId}?resolved=1`);
  }

  redirect("/exceptions?resolved=0");
}

export async function clearWaveDataAction() {
  await ensureSystemBootstrap();

  await prisma.$transaction(async (tx) => {
    await tx.scanLog.deleteMany();
    await tx.outboundLog.deleteMany();
    await tx.order.updateMany({
      data: {
        waveGroupId: null,
        status: "PENDING"
      }
    });
    await tx.waveGroup.deleteMany();
  });

  revalidatePath("/waves");
  revalidatePath("/");
}

export async function clearExceptionDataAction() {
  await ensureSystemBootstrap();

  await prisma.exception.deleteMany();

  revalidatePath("/exceptions");
  revalidatePath("/");
}

export async function returnOrderToExceptionAction(formData: FormData) {
  await ensureSystemBootstrap();

  await returnOrderToException({
    orderPk: String(formData.get("orderPk") || ""),
    note: String(formData.get("note") || "").trim()
  });

  revalidatePath("/waves");
  revalidatePath("/exceptions");
  revalidatePath("/");
  redirect("/exceptions");
}

export async function importInventoryAction(formData: FormData) {
  await ensureSystemBootstrap();

  const inventoryFile = formData.get("inventoryFile");
  if (!(inventoryFile instanceof File)) {
    throw new Error("请上传库存文件。");
  }

  await importInventoryFile(inventoryFile);

  revalidatePath("/settings");
  revalidatePath("/waves");
}
