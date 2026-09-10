// Script cập nhật role admin cho user
// Chạy: npx tsx scripts/set-admin.ts

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";

// Load .env.local
const envPath = path.resolve(__dirname, "../.env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIdx = trimmed.indexOf("=");
  if (eqIdx === -1) continue;
  const key = trimmed.slice(0, eqIdx);
  const val = trimmed.slice(eqIdx + 1);
  process.env[key] = val;
}

const EMAIL = "thanhvd10@viettel.com.vn";

async function main() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  // Tìm user theo email
  const { data: profile, error: findErr } = await supabase
    .from("profiles")
    .select("id, email, role, full_name")
    .eq("email", EMAIL)
    .single();

  if (findErr || !profile) {
    console.error(`❌ Không tìm thấy user với email: ${EMAIL}`);
    console.error(findErr);
    process.exit(1);
  }

  console.log(`📋 User hiện tại:`);
  console.log(`   Name:  ${profile.full_name}`);
  console.log(`   Email: ${profile.email}`);
  console.log(`   Role:  ${profile.role}`);

  if (profile.role === "admin") {
    console.log(`\n✅ User đã có quyền admin rồi.`);
    return;
  }

  // Cập nhật role thành admin
  const { error: updateErr } = await supabase
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", profile.id);

  if (updateErr) {
    console.error(`❌ Lỗi cập nhật:`, updateErr);
    process.exit(1);
  }

  console.log(`\n✅ Đã cập nhật ${EMAIL} thành admin!`);
}

main();
