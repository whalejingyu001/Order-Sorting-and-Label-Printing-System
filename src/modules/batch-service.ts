import path from "node:path";
import { LabelParseStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeToken } from "@/lib/utils";
import { createException } from "./exception-engine/service";
import { parseLabelPages } from "./label-parser";
import { parseOrderFile } from "./order-importer/parser";
import { OrderFieldMapping } from "./order-importer/types";
import { prepareManualImportBatch } from "./imports/manual-upload-importer";
import { markImportBatchCompleted, markImportBatchFailed } from "./imports/import-service";
import { rebuildWaveGroups } from "./wave-engine/service";
import { logOperation } from "./operation-logs/service";

type ProcessBatchInput = {
  batchName: string;
  orderFile: File;
  labelFile: File;
  mapping: OrderFieldMapping;
};

export async function processUploadBatch(input: ProcessBatchInput) {
  const prepared = await prepareManualImportBatch(input);
  const { importBatch, files } = prepared;

  const uploadBatch = await prisma.uploadBatch.create({
    data: {
      importBatchId: importBatch.id,
      name: input.batchName,
      orderFileName: input.orderFile.name,
      orderFilePath: files.order.filePath,
      labelFileName: input.labelFile.name,
      labelFilePath: files.label.filePath,
      status: "PROCESSING"
    }
  });

  try {
    const parsedOrders = await parseOrderFile(files.order.bytes, input.orderFile.name, input.mapping);

    const groupedOrders = new Map<
      string,
      {
        orderId: string;
        shippingChannel?: string;
        trackingNumber?: string;
        labelId?: string;
        items: Array<{ sku: string; quantity: number }>;
      }
    >();

    for (const row of parsedOrders) {
      const key = normalizeToken(row.orderId);
      const current = groupedOrders.get(key) ?? {
        orderId: row.orderId,
        shippingChannel: row.shippingChannel,
        trackingNumber: row.trackingNumber,
        labelId: row.labelId,
        items: []
      };
      current.items.push({ sku: row.sku, quantity: row.quantity });
      current.shippingChannel = current.shippingChannel ?? row.shippingChannel;
      current.trackingNumber = current.trackingNumber ?? row.trackingNumber;
      current.labelId = current.labelId ?? row.labelId;
      groupedOrders.set(key, current);
    }

    for (const item of groupedOrders.values()) {
      const order = await prisma.order.create({
        data: {
          batchId: uploadBatch.id,
          importBatchId: importBatch.id,
          orderId: item.orderId,
          shippingChannel: item.shippingChannel,
          trackingNumber: item.trackingNumber ? normalizeToken(item.trackingNumber) : null,
          labelId: item.labelId ? normalizeToken(item.labelId) : null,
          items: {
            create: item.items.map((orderItem) => ({
              sku: normalizeToken(orderItem.sku),
              quantity: orderItem.quantity
            }))
          }
        }
      });

      await logOperation({
        action: "order.imported",
        entityType: "order",
        entityId: order.id,
        importBatchId: importBatch.id,
        detailJson: {
          orderId: order.orderId
        }
      });
    }

    const parsedLabelPages = await parseLabelPages(
      files.label.bytes,
      path.join(process.cwd(), "storage", "uploads", importBatch.id, "labels", "split-pages")
    );

    const orders = await prisma.order.findMany({
      where: { batchId: uploadBatch.id }
    });

    for (const page of parsedLabelPages) {
      const matchedOrder = orders.find((order) => {
        const trackingMatch =
          page.trackingNumber && order.trackingNumber === normalizeToken(page.trackingNumber);
        const labelMatch = page.labelId && order.labelId === normalizeToken(page.labelId);
        const orderIdMatch = page.orderId && normalizeToken(order.orderId) === normalizeToken(page.orderId);
        return Boolean(trackingMatch || labelMatch || orderIdMatch);
      });

      const label = await prisma.label.create({
        data: {
          batchId: uploadBatch.id,
          importBatchId: importBatch.id,
          orderPk: matchedOrder?.id,
          trackingNumber: page.trackingNumber ? normalizeToken(page.trackingNumber) : null,
          labelId: page.labelId ? normalizeToken(page.labelId) : null,
          filePath: page.filePath,
          fileHash: page.fileHash,
          pageNumber: page.pageNumber,
          rawText: page.rawText,
          hasCbt: page.hasCbt,
          shippingChannel: page.shippingChannel,
          parseStatus: page.parseStatus as LabelParseStatus
        }
      });

      await logOperation({
        action: "label.parsed",
        entityType: "label",
        entityId: label.id,
        importBatchId: importBatch.id,
        detailJson: {
          pageNumber: page.pageNumber,
          hasCbt: page.hasCbt,
          shippingChannel: page.shippingChannel
        }
      });

      if (page.parseStatus === "OCR_REQUIRED") {
        await createException({
          batchId: uploadBatch.id,
          importBatchId: importBatch.id,
          labelPk: label.id,
          type: "PDF_NO_TEXT_NEEDS_OCR",
          message: `第 ${page.pageNumber} 页 PDF 无可识别文字，需要 OCR。`,
          contextJson: { pageNumber: page.pageNumber, filePath: page.filePath }
        });
        continue;
      }

      if (!matchedOrder) {
        await prisma.label.update({
          where: { id: label.id },
          data: { parseStatus: "UNMATCHED" }
        });

        await createException({
          batchId: uploadBatch.id,
          importBatchId: importBatch.id,
          labelPk: label.id,
          type: "LABEL_NOT_MATCHED",
          message: `第 ${page.pageNumber} 页面单无法关联订单。`,
          contextJson: {
            pageNumber: page.pageNumber,
            trackingNumber: page.trackingNumber,
            labelId: page.labelId,
            orderId: page.orderId
          } as Prisma.InputJsonValue
        });
        continue;
      }

      await prisma.order.update({
        where: { id: matchedOrder.id },
        data: {
          isCbt: page.hasCbt,
          shippingChannel: page.shippingChannel ?? matchedOrder.shippingChannel,
          labelFilePath: page.filePath,
          labelPageNumber: page.pageNumber
        }
      });

      await logOperation({
        action: "label.matched",
        entityType: "order",
        entityId: matchedOrder.id,
        importBatchId: importBatch.id,
        detailJson: {
          labelId: label.id,
          pageNumber: page.pageNumber
        }
      });
    }

    await rebuildWaveGroups(uploadBatch.id, importBatch.id);

    const totalOrders = await prisma.order.count({ where: { batchId: uploadBatch.id } });
    const matchedLabels = await prisma.label.count({
      where: { batchId: uploadBatch.id, orderPk: { not: null } }
    });
    const unmatchedLabels = await prisma.label.count({
      where: { batchId: uploadBatch.id, orderPk: null }
    });
    const totalLabels = await prisma.label.count({
      where: { batchId: uploadBatch.id }
    });
    const exceptionCount = await prisma.exception.count({
      where: { batchId: uploadBatch.id }
    });

    await prisma.uploadBatch.update({
      where: { id: uploadBatch.id },
      data: {
        status: "COMPLETED",
        totalOrders,
        matchedLabels,
        unmatchedLabels
      }
    });

    await markImportBatchCompleted({
      batchId: importBatch.id,
      totalOrders,
      totalLabels,
      matchedOrders: matchedLabels,
      unmatchedLabels,
      exceptionCount
    });

    return uploadBatch.id;
  } catch (error) {
    await prisma.uploadBatch.update({
      where: { id: uploadBatch.id },
      data: { status: "FAILED" }
    });
    await markImportBatchFailed(importBatch.id);
    throw error;
  }
}
