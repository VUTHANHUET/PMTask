import type { SupabaseClient } from "@supabase/supabase-js";
import type { Role } from "@/lib/constants/roles";

export interface UserProfileRow {
  id: string;
  fullName: string | null;
  email: string | null;
  role: Role;
  department: string | null;
  phone: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

import { createAdminClient } from "@/lib/supabase/admin";

export async function listAllUsers(_supabase?: SupabaseClient): Promise<UserProfileRow[]> {
  const adminSupabase = createAdminClient();
  const { data, error } = await adminSupabase
    .from("profiles")
    .select("id, full_name, email, role, department, phone, avatar_url, is_active, created_at")
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  // Sort: admin -> pm -> member, then full_name
  const roleOrder: Record<Role, number> = {
    admin: 1,
    pm: 2,
    member: 3,
  };

  return data
    .map((u) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      role: (u.role || "member") as Role,
      department: u.department,
      phone: u.phone,
      avatarUrl: u.avatar_url,
      isActive: u.is_active ?? true,
      createdAt: u.created_at,
    }))
    .sort((a, b) => {
      const orderDiff = (roleOrder[a.role] || 99) - (roleOrder[b.role] || 99);
      if (orderDiff !== 0) return orderDiff;
      return (a.fullName || "").localeCompare(b.fullName || "");
    });
}

export async function updateUserRole(
  _supabase: SupabaseClient,
  userId: string,
  newRole: Role,
): Promise<{ error: string | null }> {
  const adminSupabase = createAdminClient();
  const { error } = await adminSupabase
    .from("profiles")
    .update({ role: newRole })
    .eq("id", userId);

  return { error: error?.message ?? null };
}
