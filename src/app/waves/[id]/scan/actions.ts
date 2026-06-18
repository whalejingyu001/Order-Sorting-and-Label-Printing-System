"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { assertActionPermission } from "@/modules/auth/service";
import { confirmPrint, handleSkuScan } from "@/modules/scan-engine/service";

export async function scanSkuAction(formData: FormData) {
  await ensureSystemBootstrap();
  await assertActionPermission(PERMISSIONS.SCAN_OPERATE);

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
  await assertActionPermission(PERMISSIONS.SCAN_OPERATE);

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
