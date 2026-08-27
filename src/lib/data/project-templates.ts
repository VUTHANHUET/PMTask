import type { SupabaseClient } from "@supabase/supabase-js";

export interface ProjectTemplateSummary {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  phaseCount: number;
  taskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskTemplateItem {
  id?: string;
  orderIndex: number;
  title: string;
  description?: string | null;
  defaultDepartment?: string | null;
  requiresApproval: boolean;
}

export interface PhaseTemplateItem {
  id?: string;
  orderIndex: number;
  name: string;
  description?: string | null;
  tasks: TaskTemplateItem[];
}

export interface ProjectTemplateDetail {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  phases: PhaseTemplateItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectTemplateInput {
  name: string;
  description?: string | null;
  isDefault?: boolean;
  phases: Array<{
    name: string;
    description?: string | null;
    tasks: Array<{
      title: string;
      description?: string | null;
      defaultDepartment?: string | null;
      requiresApproval?: boolean;
    }>;
  }>;
}

export async function listProjectTemplates(
  supabase: SupabaseClient,
): Promise<ProjectTemplateSummary[]> {
  const { data, error } = await supabase
    .from("project_templates")
    .select(`
      id,
      name,
      description,
      is_default,
      created_at,
      updated_at,
      phase_templates(
        id,
        task_templates(id)
      )
    `)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });

  if (error || !data) {
    console.error("Lỗi listProjectTemplates:", error);
    return [];
  }

  return data.map((item: any) => {
    const phases = item.phase_templates || [];
    let taskCount = 0;
    for (const ph of phases) {
      taskCount += (ph.task_templates || []).length;
    }

    return {
      id: item.id,
      name: item.name,
      description: item.description,
      isDefault: item.is_default,
      phaseCount: phases.length,
      taskCount,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    };
  });
}

export async function getProjectTemplateDetail(
  supabase: SupabaseClient,
  templateId: string,
): Promise<ProjectTemplateDetail | null> {
  const { data, error } = await supabase
    .from("project_templates")
    .select(`
      id,
      name,
      description,
      is_default,
      created_at,
      updated_at,
      phase_templates(
        id,
        order_index,
        name,
        description,
        task_templates(
          id,
          order_index,
          title,
          description,
          default_department,
          requires_approval
        )
      )
    `)
    .eq("id", templateId)
    .single();

  if (error || !data) return null;

  const rawPhases = (data.phase_templates || []).sort(
    (a: any, b: any) => a.order_index - b.order_index,
  );

  // Deduplicate phases by name just in case
  const seenPhaseNames = new Set<string>();
  const phases: PhaseTemplateItem[] = [];

  for (const ph of rawPhases) {
    const trimmedName = ph.name?.trim() || "";
    if (seenPhaseNames.has(trimmedName)) continue;
    seenPhaseNames.add(trimmedName);

    const rawTasks = (ph.task_templates || []).sort(
      (a: any, b: any) => a.order_index - b.order_index,
    );

    phases.push({
      id: ph.id,
      orderIndex: phases.length + 1,
      name: ph.name,
      description: ph.description,
      tasks: rawTasks.map((t: any, tIdx: number) => ({
        id: t.id,
        orderIndex: tIdx + 1,
        title: t.title,
        description: t.description,
        defaultDepartment: t.default_department,
        requiresApproval: t.requires_approval,
      })),
    });
  }

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    isDefault: data.is_default,
    phases,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function createProjectTemplate(
  supabase: SupabaseClient,
  input: CreateProjectTemplateInput,
  createdBy?: string,
): Promise<{ id: string } | { error: string }> {
  if (input.isDefault) {
    // Reset other defaults
    await supabase.from("project_templates").update({ is_default: false }).neq("id", "00000000-0000-0000-0000-000000000000");
  }

  const { data: newTmpl, error: tmplError } = await supabase
    .from("project_templates")
    .insert({
      name: input.name,
      description: input.description,
      is_default: input.isDefault || false,
      created_by: createdBy,
    })
    .select("id")
    .single();

  if (tmplError || !newTmpl) {
    return { error: tmplError?.message || "Lỗi tạo project template." };
  }

  // Insert phases and tasks
  for (let pIdx = 0; pIdx < input.phases.length; pIdx++) {
    const ph = input.phases[pIdx];
    const { data: newPhase, error: phError } = await supabase
      .from("phase_templates")
      .insert({
        project_template_id: newTmpl.id,
        order_index: pIdx + 1,
        name: ph.name,
        description: ph.description,
      })
      .select("id")
      .single();

    if (phError || !newPhase) continue;

    if (ph.tasks && ph.tasks.length > 0) {
      const taskInserts = ph.tasks.map((t, tIdx) => ({
        phase_template_id: newPhase.id,
        order_index: tIdx + 1,
        title: t.title,
        description: t.description,
        default_department: t.defaultDepartment,
        requires_approval: t.requiresApproval || false,
      }));

      await supabase.from("task_templates").insert(taskInserts);
    }
  }

  return { id: newTmpl.id };
}

export async function updateProjectTemplate(
  supabase: SupabaseClient,
  templateId: string,
  input: CreateProjectTemplateInput,
): Promise<{ success: boolean } | { error: string }> {
  if (input.isDefault) {
    await supabase.from("project_templates").update({ is_default: false }).neq("id", templateId);
  }

  const { error: tmplError } = await supabase
    .from("project_templates")
    .update({
      name: input.name,
      description: input.description,
      is_default: input.isDefault || false,
    })
    .eq("id", templateId);

  if (tmplError) {
    return { error: tmplError.message };
  }

  // Delete existing phase_templates (which cascades to task_templates)
  await supabase.from("phase_templates").delete().eq("project_template_id", templateId);

  // Re-insert phases & tasks
  for (let pIdx = 0; pIdx < input.phases.length; pIdx++) {
    const ph = input.phases[pIdx];
    const { data: newPhase, error: phError } = await supabase
      .from("phase_templates")
      .insert({
        project_template_id: templateId,
        order_index: pIdx + 1,
        name: ph.name,
        description: ph.description,
      })
      .select("id")
      .single();

    if (phError || !newPhase) continue;

    if (ph.tasks && ph.tasks.length > 0) {
      const taskInserts = ph.tasks.map((t, tIdx) => ({
        phase_template_id: newPhase.id,
        order_index: tIdx + 1,
        title: t.title,
        description: t.description,
        default_department: t.defaultDepartment,
        requires_approval: t.requiresApproval || false,
      }));

      await supabase.from("task_templates").insert(taskInserts);
    }
  }

  return { success: true };
}

export async function deleteProjectTemplate(
  supabase: SupabaseClient,
  templateId: string,
): Promise<{ success: boolean } | { error: string }> {
  const { data: tmpl } = await supabase
    .from("project_templates")
    .select("is_default")
    .eq("id", templateId)
    .single();

  if (tmpl?.is_default) {
    return { error: "Không thể xoá mẫu quy trình mặc định của hệ thống." };
  }

  const { error } = await supabase.from("project_templates").delete().eq("id", templateId);
  if (error) return { error: error.message };
  return { success: true };
}
