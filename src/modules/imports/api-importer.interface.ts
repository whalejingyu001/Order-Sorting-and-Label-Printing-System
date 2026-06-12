export type ImportExecutionContext = {
  batchId: string;
  sourceName: string;
};

export interface ApiImporter {
  pullOrders(context: ImportExecutionContext): Promise<void>;
  pullLabels(context: ImportExecutionContext): Promise<void>;
}
