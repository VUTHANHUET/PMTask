#!/usr/bin/env bash
# Sinh lại src/types/database.types.ts từ schema Supabase đã link.
# Yêu cầu: đã chạy `npx supabase login` và `npx supabase link --project-ref <ref>` trước đó.
set -euo pipefail
npx supabase gen types typescript --linked > src/types/database.types.ts
echo "Đã sinh lại src/types/database.types.ts"
