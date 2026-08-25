import type { SupabaseClient } from "@supabase/supabase-js";
import { listDocumentTemplates } from "@/lib/data/document-templates";
import { listProjectTemplates } from "@/lib/data/project-templates";
import { sanitizeData } from "../security/sanitize";

export async function getDocumentTemplates(supabase: SupabaseClient) {
  const templates = await listDocumentTemplates(supabase);
  return sanitizeData(
    templates.map((t) => ({
      id: t.id,
      name: t.name,
      fileName: t.fileName,
      category: t.category,
      description: t.description,
    })),
  );
}

export async function getWorkflowProjectTemplates(supabase: SupabaseClient) {
  const projectTemplates = await listProjectTemplates(supabase);
  return sanitizeData(
    projectTemplates.map((pt) => ({
      id: pt.id,
      name: pt.name,
      description: pt.description,
      isDefault: pt.isDefault,
      phaseCount: pt.phaseCount,
      taskCount: pt.taskCount,
    })),
  );
}
