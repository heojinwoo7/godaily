"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { AUTH_COOKIE, isValidToken } from "@/lib/auth";
import { createPlansClient } from "@/lib/supabase/plans";
import { koreaDate, type Plan, type PlanSlot } from "@/types/plan";

const SLOTS: PlanSlot[] = ["today", "week", "later"];

async function requireAuth() {
  if (!isValidToken((await cookies()).get(AUTH_COOKIE)?.value)) {
    throw new Error("로그인이 필요합니다");
  }
}

function checkWhen(slot: PlanSlot, due: string | null) {
  if (!SLOTS.includes(slot) || (due !== null && !/^\d{4}-\d{2}-\d{2}$/.test(due))) {
    throw new Error("날짜를 확인해 주세요");
  }
}

// 안 끝난 일 전부와 오늘 끝낸 일만 가져온다.
export async function getPlans(): Promise<Plan[]> {
  await requireAuth();
  const { data, error } = await createPlansClient()
    .from("plans")
    .select("id, text, slot, due, done_at, created_at")
    .or(`done_at.is.null,done_at.gte.${koreaDate()}T00:00:00+09:00`)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data;
}

export async function addPlan(text: string, slot: PlanSlot, due: string | null) {
  await requireAuth();
  const body = text.replace(/\s+/g, " ").trim();
  if (!body) throw new Error("할 일을 적어 주세요");
  checkWhen(slot, due);
  const { error } = await createPlansClient()
    .from("plans")
    .insert({ text: body, slot, due });
  if (error) throw new Error(error.message);
  revalidatePath("/plan");
}

export async function movePlan(id: string, slot: PlanSlot, due: string | null) {
  await requireAuth();
  checkWhen(slot, due);
  const { error } = await createPlansClient()
    .from("plans")
    .update({ slot, due })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/plan");
}

export async function setPlanDone(id: string, done: boolean) {
  await requireAuth();
  const { error } = await createPlansClient()
    .from("plans")
    .update({ done_at: done ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/plan");
}

export async function deletePlan(id: string) {
  await requireAuth();
  const { error } = await createPlansClient().from("plans").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/plan");
}
