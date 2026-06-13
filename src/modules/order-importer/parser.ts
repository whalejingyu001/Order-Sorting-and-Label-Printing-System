import Papa from "papaparse";
import * as XLSX from "xlsx";
import { safeTrim } from "@/lib/utils";
import { OrderFieldMapping, ParsedOrderFileResult, ParsedOrderRow } from "./types";

const WMS_OUTBOUND_SHEET_NAME = "出库单";
const WMS_ORDER_ID_COLUMN = "Outbound Order No/出库单号";
const WMS_REFERENCE_ORDER_COLUMN = "Reference order No./参考单号";
const WMS_TRACKING_COLUMN = "Package 1\nTracking No./物流跟踪号";
const WMS_CARRIER_COLUMN = "Shipping Carrier/物流承运商";
const WMS_SERVICE_COLUMN = "Shipping service/物流渠道";

function extractSkuColumns(headers: string[]) {
  const columns: Array<{ skuKey: string; quantityKey: string }> = [];

  for (const header of headers) {
    const skuMatch = header.match(/^SKU\s+(\d+)\nSKU$/);
    if (!skuMatch?.[1]) {
      continue;
    }

    const slot = skuMatch[1];
    const quantityKey = `SKU ${slot}\nOutbound Qty/出库数量`;
    if (headers.includes(quantityKey)) {
      columns.push({
        skuKey: header,
        quantityKey
      });
    }
  }

  return columns;
}

function parseWmsOutboundRows(rows: Record<string, unknown>[], sheetName: string): ParsedOrderFileResult {
  const headers = Object.keys(rows[0] ?? {});
  const skuColumns = extractSkuColumns(headers);

  const parsedRows = rows.flatMap<ParsedOrderRow>((row) => {
    const orderId = safeTrim(row[WMS_ORDER_ID_COLUMN]);
    if (!orderId) {
      return [];
    }

    const referenceOrder = safeTrim(row[WMS_REFERENCE_ORDER_COLUMN]);
    const trackingNumber = safeTrim(row[WMS_TRACKING_COLUMN]);
    const shippingCarrier = safeTrim(row[WMS_CARRIER_COLUMN]);
    const shippingService = safeTrim(row[WMS_SERVICE_COLUMN]);
    const shippingChannel = shippingCarrier || shippingService;

    return skuColumns
      .map<ParsedOrderRow | null>((column) => {
        const sku = safeTrim(row[column.skuKey]);
        const quantityRaw = safeTrim(row[column.quantityKey]);

        if (!sku || !quantityRaw) {
          return null;
        }

        const quantity = Number(quantityRaw);
        if (Number.isNaN(quantity) || quantity <= 0) {
          return null;
        }

        return {
          orderId,
          sku,
          quantity,
          trackingNumber,
          // 当前系统没有独立 reference_order_no 字段，先临时复用 labelId 保留该值
          labelId: referenceOrder || undefined,
          shippingChannel
        };
      })
      .filter((item): item is ParsedOrderRow => Boolean(item));
  });

  return {
    rows: parsedRows,
    template: "wms-outbound-export",
    sheetName
  };
}

function normalizeRows(rows: Record<string, unknown>[], mapping: OrderFieldMapping) {
  return rows
    .map<ParsedOrderRow | null>((row) => {
      const orderId = safeTrim(row[mapping.orderId]);
      const sku = safeTrim(row[mapping.sku]);
      const quantityRaw = safeTrim(row[mapping.quantity]);

      if (!orderId || !sku || !quantityRaw) {
        return null;
      }

      const quantity = Number(quantityRaw);
      if (Number.isNaN(quantity) || quantity <= 0) {
        return null;
      }

      return {
        orderId,
        sku,
        quantity,
        trackingNumber: mapping.trackingNumber ? safeTrim(row[mapping.trackingNumber]) : undefined,
        labelId: mapping.labelId ? safeTrim(row[mapping.labelId]) : undefined,
        shippingChannel: mapping.shippingChannel ? safeTrim(row[mapping.shippingChannel]) : undefined
      };
    })
    .filter((row): row is ParsedOrderRow => Boolean(row));
}

export async function parseOrderFile(
  fileBuffer: Buffer,
  fileName: string,
  mapping: OrderFieldMapping
): Promise<ParsedOrderFileResult> {
  if (fileName.endsWith(".csv")) {
    const csv = fileBuffer.toString("utf-8");
    const result = Papa.parse<Record<string, unknown>>(csv, {
      header: true,
      skipEmptyLines: true
    });

    return {
      rows: normalizeRows(result.data, mapping),
      template: "generic"
    };
  }

  const workbook = XLSX.read(fileBuffer, { type: "buffer" });
  const preferredSheet = workbook.SheetNames.includes(WMS_OUTBOUND_SHEET_NAME)
    ? WMS_OUTBOUND_SHEET_NAME
    : workbook.SheetNames[0];
  const sheet = workbook.Sheets[preferredSheet];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: ""
  });

  const headers = Object.keys(rows[0] ?? {});
  const isWmsOutboundExport =
    preferredSheet === WMS_OUTBOUND_SHEET_NAME &&
    headers.includes(WMS_ORDER_ID_COLUMN) &&
    headers.includes(WMS_TRACKING_COLUMN);

  if (isWmsOutboundExport) {
    return parseWmsOutboundRows(rows, preferredSheet);
  }

  return {
    rows: normalizeRows(rows, mapping),
    template: "generic",
    sheetName: preferredSheet
  };
}
