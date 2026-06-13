import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const sampleDir = path.join(rootDir, "sample-data");

const csvContent = `order_id,sku,quantity,tracking_number,label_id,shipping_channel
ORD-CBT-1001,CBT-SKU,1,9400100000000000000001,LBL-CBT-1001,USPS
ORD-UPS-1002,UPS-SKU,1,1Z999AA10123456784,LBL-UPS-1002,UPS
ORD-USPS-SINGLE-1003,USPS-ONE,1,9400100000000000000003,LBL-USPS-1003,USPS
ORD-USPS-MULTI-1004,USPS-MULTI,3,9400100000000000000004,LBL-USPS-1004,USPS
ORD-USPS-MIX-1005,MIX-A,1,9400100000000000000005,LBL-USPS-1005,USPS
ORD-USPS-MIX-1005,MIX-B,1,9400100000000000000005,LBL-USPS-1005,USPS
`;

const labels = [
  {
    title: "CBT Label",
    lines: [
      "ORDER ID: ORD-CBT-1001",
      "TRACKING NUMBER: 9400100000000000000001",
      "LABEL ID: LBL-CBT-1001",
      "USPS",
      "CBT"
    ]
  },
  {
    title: "UPS Mixed Channel Label",
    lines: [
      "ORDER ID: ORD-UPS-1002",
      "TRACKING NUMBER: 1Z999AA10123456784",
      "LABEL ID: LBL-UPS-1002",
      "UPS"
    ]
  },
  {
    title: "USPS Single Item Label",
    lines: [
      "ORDER ID: ORD-USPS-SINGLE-1003",
      "TRACKING NUMBER: 9400100000000000000003",
      "LABEL ID: LBL-USPS-1003",
      "USPS"
    ]
  },
  {
    title: "USPS Multi Qty Label",
    lines: [
      "ORDER ID: ORD-USPS-MULTI-1004",
      "TRACKING NUMBER: 9400100000000000000004",
      "LABEL ID: LBL-USPS-1004",
      "USPS"
    ]
  },
  {
    title: "USPS Multi SKU Label",
    lines: [
      "ORDER ID: ORD-USPS-MIX-1005",
      "TRACKING NUMBER: 9400100000000000000005",
      "LABEL ID: LBL-USPS-1005",
      "USPS"
    ]
  },
  {
    title: "Unmatched Label",
    lines: [
      "ORDER ID: ORD-NOT-FOUND-9999",
      "TRACKING NUMBER: 9400100000000000099999",
      "LABEL ID: LBL-NOT-FOUND-9999",
      "FedEx"
    ]
  }
];

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function writeCsv() {
  await fs.writeFile(path.join(sampleDir, "sample-orders.csv"), csvContent, "utf8");
}

async function writePdf() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const label of labels) {
    const page = pdfDoc.addPage([612, 792]);
    page.drawRectangle({
      x: 36,
      y: 36,
      width: 540,
      height: 720,
      borderColor: rgb(0.45, 0.33, 0.18),
      borderWidth: 1.5
    });
    page.drawText(label.title, {
      x: 56,
      y: 720,
      size: 20,
      font,
      color: rgb(0.35, 0.22, 0.1)
    });

    label.lines.forEach((line, index) => {
      page.drawText(line, {
        x: 56,
        y: 660 - index * 34,
        size: 16,
        font,
        color: rgb(0.1, 0.1, 0.1)
      });
    });
  }

  const bytes = await pdfDoc.save();
  await fs.writeFile(path.join(sampleDir, "sample-labels.pdf"), bytes);
}

async function writeReadme() {
  const content = `sample-orders.csv
- 用于上传订单数据

sample-labels.pdf
- 用于上传面单 PDF

建议测试 SKU
- CBT-SKU
- UPS-SKU
- USPS-ONE
- USPS-MULTI
- MIX-A
- MIX-B
`;
  await fs.writeFile(path.join(sampleDir, "README.txt"), content, "utf8");
}

await ensureDir(sampleDir);
await writeCsv();
await writePdf();
await writeReadme();

console.log(`Sample data generated in ${sampleDir}`);
