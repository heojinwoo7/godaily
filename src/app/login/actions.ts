"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AUTH_COOKIE, authToken } from "@/lib/auth";

// 네 자리 비밀번호를 마구 넣어 뚫지 못하게 막는다.
const LIMIT_15_MIN = 5;
const LIMIT_DAY = 20;
const BLOCKED = "시도가 너무 많아요. 잠시 뒤에 다시 해주세요.";

export async function login(_prev: string, formData: FormData): Promise<string> {
  const supabase = await createClient();

  const countAttempts = async () => {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from("login_attempts")
      .select("created_at")
      .gte("created_at", since);
    if (error) throw new Error(error.message);
    const recent = Date.now() - 15 * 60 * 1000;
    return {
      day: data.length,
      quarter: data.filter((r) => Date.parse(r.created_at) >= recent).length,
    };
  };

  const before = await countAttempts();
  if (before.quarter >= LIMIT_15_MIN || before.day >= LIMIT_DAY) return BLOCKED;

  const { error } = await supabase.from("login_attempts").insert({});
  if (error) throw new Error(error.message);

  // 한꺼번에 여러 번 보내는 것도 막는다.
  const after = await countAttempts();
  if (after.quarter > LIMIT_15_MIN || after.day > LIMIT_DAY) return BLOCKED;

  const token = authToken();
  if (!token || formData.get("password") !== process.env.SITE_PASSWORD) {
    return "비밀번호가 맞지 않아요.";
  }

  (await cookies()).set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect("/");
}
