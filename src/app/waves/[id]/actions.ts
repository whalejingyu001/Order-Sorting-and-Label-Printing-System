"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { assertActionPermission } from "@/modules/auth/service";
import { returnOrderToException } from "@/modules/exception-engine/service";

export async function returnOrderToExceptionAction(formData: FormData) {
  await ensureSystemBootstrap();
  await assertActionPermission(PERMISSIONS.EXCEPTIONS_MANAGE);

  await returnOrderToException({
    orderPk: String(formData.get("orderPk") || ""),
    note: String(formData.get("note") || "").trim()
  });

  revalidatePath("/waves");
  revalidatePath("/exceptions");
  revalidatePath("/");
  redirect("/exceptions");
}
