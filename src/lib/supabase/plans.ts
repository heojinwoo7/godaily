import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// plans 표는 이 열쇠를 함께 보낸 요청만 읽고 쓸 수 있다 (schema.sql의 정책 참고).
// 공개된 anon key만으로는 열리지 않는다.
export function createPlansClient() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET이 없습니다");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          "x-godaily-key": createHmac("sha256", secret).update("plans").digest("hex"),
        },
      },
    }
  );
}
