import { ImportExecutionContext } from "./api-importer.interface";
import { requestHermesSuggestion } from "../agent/agent-orchestrator";

export async function triggerHermesImporter(context: ImportExecutionContext) {
  return requestHermesSuggestion("IMPORT_TRIGGER", context);
}
