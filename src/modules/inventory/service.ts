import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { normalizeToken, safeTrim } from "@/lib/utils";

const INVENTORY_SKU_COLUMN = "sku";
const INVENTORY_LOCATION_COLUMN = "Location/库位";
const INVENTORY_WAREHOUSE_COLUMN = "Warehouse/仓库";
const INVENTORY_AVAILABLE_QTY_COLUMN = "Available Inventory/可用库存";
const INVENTORY_TOTAL_QTY_COLUMN = "Total Stock/总库存";

type InventoryRow = {
  sku: string;
  location: string;
  warehouse?: string;
  quantity: number;
};

function parseInventoryRows(fileBuffer: Buffer) {
  const workbook = XLSX.read(fileBuffer, { type: "buffer" });
  const firstSheet = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheet];

  if (!sheet) {
    throw new Error("库存文件没有可读取的工作表。");
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: ""
  });

  if (rows.length === 0) {
    throw new Error("库存文件没有可导入的数据。");
  }

  const groupedRows = new Map<string, InventoryRow>();

  for (const row of rows) {
    const rawSku = safeTrim(row[INVENTORY_SKU_COLUMN]);
    const rawLocation = safeTrim(row[INVENTORY_LOCATION_COLUMN]);
    const rawWarehouse = safeTrim(row[INVENTORY_WAREHOUSE_COLUMN]);
    const rawAvailableQty = Number(row[INVENTORY_AVAILABLE_QTY_COLUMN] || 0);
    const rawTotalQty = Number(row[INVENTORY_TOTAL_QTY_COLUMN] || 0);

    const sku = normalizeToken(rawSku);
    const location = String(rawLocation).trim();
    const warehouse = String(rawWarehouse).trim() || undefined;
    const quantity = Number.isFinite(rawAvailableQty) && rawAvailableQty > 0 ? rawAvailableQty : rawTotalQty;

    if (!sku || !location) {
      continue;
    }

    const key = `${sku}::${warehouse ?? ""}::${location}`;
    const current = groupedRows.get(key) ?? {
      sku,
      location,
      warehouse,
      quantity: 0
    };
    current.quantity += Number.isFinite(quantity) ? quantity : 0;
    groupedRows.set(key, current);
  }

  return [...groupedRows.values()];
}

export async function importInventoryFile(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const parsedRows = parseInventoryRows(bytes);

  if (parsedRows.length === 0) {
    throw new Error("库存文件中没有可用的 SKU 与库位信息。");
  }

  await prisma.$transaction(async (tx) => {
    await tx.inventory.deleteMany();
    await tx.inventory.createMany({
      data: parsedRows.map((row) => ({
        sku: row.sku,
        warehouse: row.warehouse ?? null,
        location: row.location,
        quantity: row.quantity
      }))
    });
  });

  return {
    rowCount: parsedRows.length,
    skuCount: new Set(parsedRows.map((row) => row.sku)).size
  };
}

export async function getSkuLocationMap(skus: string[]) {
  const normalizedSkus = [...new Set(skus.map((sku) => normalizeToken(sku)).filter(Boolean))];
  if (normalizedSkus.length === 0) {
    return new Map<string, string>();
  }

  const inventoryRows = await prisma.inventory.findMany({
    where: {
      sku: {
        in: normalizedSkus
      }
    },
    orderBy: [{ sku: "asc" }, { location: "asc" }]
  });

  const locationMap = new Map<string, string[]>();

  for (const row of inventoryRows) {
    if (!row.location) {
      continue;
    }

    const current = locationMap.get(row.sku) ?? [];
    if (!current.includes(row.location)) {
      current.push(row.location);
    }
    locationMap.set(row.sku, current);
  }

  return new Map(
    [...locationMap.entries()].map(([sku, locations]) => [sku, locations.join("/")])
  );
}
