import Papa from "papaparse";
import * as XLSX from "xlsx";
import { safeTrim } from "@/lib/utils";
import { OrderFieldMapping, ParsedOrderRow } from "./types";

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
) {
  if (fileName.endsWith(".csv")) {
    const csv = fileBuffer.toString("utf-8");
    const result = Papa.parse<Record<string, unknown>>(csv, {
      header: true,
      skipEmptyLines: true
    });

    return normalizeRows(result.data, mapping);
  }

  const workbook = XLSX.read(fileBuffer, { type: "buffer" });
  const firstSheet = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheet];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: ""
  });

  return normalizeRows(rows, mapping);
}
