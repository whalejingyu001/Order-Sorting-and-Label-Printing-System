PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS "UploadBatch";
DROP TABLE IF EXISTS "ImportBatch";
DROP TABLE IF EXISTS "ImportFile";
DROP TABLE IF EXISTS "ImportJob";
DROP TABLE IF EXISTS "WaveRule";
DROP TABLE IF EXISTS "Order";
DROP TABLE IF EXISTS "OrderItem";
DROP TABLE IF EXISTS "Label";
DROP TABLE IF EXISTS "LabelTemplate";
DROP TABLE IF EXISTS "WaveGroup";
DROP TABLE IF EXISTS "ScanLog";
DROP TABLE IF EXISTS "OutboundLog";
DROP TABLE IF EXISTS "Exception";
DROP TABLE IF EXISTS "OperationLog";
DROP TABLE IF EXISTS "NotificationLog";
DROP TABLE IF EXISTS "AgentLog";
DROP TABLE IF EXISTS "UserSession";
DROP TABLE IF EXISTS "UserRole";
DROP TABLE IF EXISTS "RolePermission";
DROP TABLE IF EXISTS "Permission";
DROP TABLE IF EXISTS "Role";
DROP TABLE IF EXISTS "User";
DROP TABLE IF EXISTS "Inventory";

PRAGMA foreign_keys = ON;

CREATE TABLE "ImportBatch" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "sourceType" TEXT NOT NULL,
  "sourceName" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "totalOrders" INTEGER NOT NULL DEFAULT 0,
  "totalLabels" INTEGER NOT NULL DEFAULT 0,
  "matchedOrders" INTEGER NOT NULL DEFAULT 0,
  "unmatchedLabels" INTEGER NOT NULL DEFAULT 0,
  "exceptionCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" DATETIME
);

CREATE TABLE "UploadBatch" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "importBatchId" TEXT UNIQUE,
  "name" TEXT NOT NULL,
  "orderFileName" TEXT,
  "orderFilePath" TEXT,
  "labelFileName" TEXT,
  "labelFilePath" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "totalOrders" INTEGER NOT NULL DEFAULT 0,
  "matchedLabels" INTEGER NOT NULL DEFAULT 0,
  "unmatchedLabels" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "ImportFile" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "batchId" TEXT NOT NULL,
  "fileType" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "filePath" TEXT NOT NULL,
  "fileHash" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'RECEIVED',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("batchId") REFERENCES "ImportBatch" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "ImportJob" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "batchId" TEXT,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "configJson" TEXT,
  "resultSummary" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("batchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "WaveRule" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL UNIQUE,
  "priority" INTEGER NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT 1,
  "conditionJson" TEXT NOT NULL,
  "targetWaveType" TEXT NOT NULL,
  "targetWaveName" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "WaveGroup" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "batchId" TEXT NOT NULL,
  "importBatchId" TEXT,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "totalOrders" INTEGER NOT NULL DEFAULT 0,
  "completedOrders" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'NOT_STARTED',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("batchId") REFERENCES "UploadBatch" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "WaveGroup_batchId_type_key" ON "WaveGroup" ("batchId", "type");

CREATE TABLE "Order" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "batchId" TEXT NOT NULL,
  "importBatchId" TEXT,
  "orderId" TEXT NOT NULL,
  "shippingChannel" TEXT,
  "trackingNumber" TEXT,
  "labelId" TEXT,
  "waveGroupId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "isCbt" BOOLEAN NOT NULL DEFAULT 0,
  "labelFilePath" TEXT,
  "labelPageNumber" INTEGER,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("batchId") REFERENCES "UploadBatch" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY ("waveGroupId") REFERENCES "WaveGroup" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Order_batchId_orderId_key" ON "Order" ("batchId", "orderId");

CREATE TABLE "OrderItem" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "orderPk" TEXT NOT NULL,
  "sku" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "location" TEXT,
  "warehouseBin" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("orderPk") REFERENCES "Order" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "LabelTemplate" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL UNIQUE,
  "enabled" BOOLEAN NOT NULL DEFAULT 1,
  "priority" INTEGER NOT NULL DEFAULT 100,
  "carrier" TEXT,
  "fixedChannel" TEXT,
  "sampleFileName" TEXT,
  "sampleFilePath" TEXT,
  "samplePageNumber" INTEGER NOT NULL DEFAULT 1,
  "matchKeywords" TEXT,
  "trackingPatterns" TEXT,
  "cbtKeywords" TEXT,
  "trackingRegion" TEXT,
  "channelRegion" TEXT,
  "cbtRegion" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "Label" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "batchId" TEXT NOT NULL,
  "importBatchId" TEXT,
  "orderPk" TEXT,
  "labelTemplateId" TEXT,
  "trackingNumber" TEXT,
  "labelId" TEXT,
  "filePath" TEXT NOT NULL,
  "fileHash" TEXT,
  "pageNumber" INTEGER NOT NULL,
  "rawText" TEXT,
  "hasCbt" BOOLEAN NOT NULL DEFAULT 0,
  "shippingChannel" TEXT,
  "parseStatus" TEXT NOT NULL DEFAULT 'PARSED',
  "recognitionMethod" TEXT NOT NULL DEFAULT 'TEXT',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("batchId") REFERENCES "UploadBatch" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY ("orderPk") REFERENCES "Order" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY ("labelTemplateId") REFERENCES "LabelTemplate" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "ScanLog" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "waveGroupId" TEXT NOT NULL,
  "orderPk" TEXT,
  "sku" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "result" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "workstationId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("waveGroupId") REFERENCES "WaveGroup" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("orderPk") REFERENCES "Order" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "OutboundLog" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "importBatchId" TEXT,
  "orderPk" TEXT NOT NULL,
  "waveGroupId" TEXT NOT NULL,
  "skuSummary" TEXT NOT NULL,
  "labelId" TEXT,
  "trackingNumber" TEXT,
  "operatorId" TEXT,
  "workstationId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'COMPLETED',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY ("orderPk") REFERENCES "Order" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("waveGroupId") REFERENCES "WaveGroup" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Exception" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "batchId" TEXT NOT NULL,
  "importBatchId" TEXT,
  "orderPk" TEXT,
  "labelPk" TEXT,
  "type" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "contextJson" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("batchId") REFERENCES "UploadBatch" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY ("orderPk") REFERENCES "Order" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY ("labelPk") REFERENCES "Label" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "OperationLog" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "importBatchId" TEXT,
  "operatorId" TEXT,
  "detailJson" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "NotificationLog" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "channel" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "relatedOrderPk" TEXT,
  "payloadJson" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "responseJson" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("relatedOrderPk") REFERENCES "Order" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "AgentLog" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "taskType" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "requestJson" TEXT,
  "responseJson" TEXT,
  "message" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "username" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "lastLoginAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "UserSession" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "userId" TEXT NOT NULL,
  "token" TEXT NOT NULL UNIQUE,
  "expiresAt" DATETIME NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Role" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "isSystem" BOOLEAN NOT NULL DEFAULT 1,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "UserRole" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "userId" TEXT NOT NULL,
  "roleId" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("roleId") REFERENCES "Role" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "UserRole_userId_roleId_key" ON "UserRole" ("userId", "roleId");

CREATE TABLE "Permission" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "RolePermission" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "roleId" TEXT NOT NULL,
  "permissionId" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("roleId") REFERENCES "Role" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("permissionId") REFERENCES "Permission" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "RolePermission_roleId_permissionId_key" ON "RolePermission" ("roleId", "permissionId");

CREATE TABLE "Inventory" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "sku" TEXT NOT NULL,
  "warehouse" TEXT,
  "location" TEXT,
  "quantity" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
