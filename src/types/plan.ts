export type PlanSlot = "today" | "week" | "later";

export interface Plan {
  id: string;
  text: string;
  slot: PlanSlot;
  due: string | null;
  done_at: string | null;
  created_at: string;
}

// 한국 날짜 (YYYY-MM-DD)
export function koreaDate(at: Date = new Date()): string {
  return new Date(at.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
