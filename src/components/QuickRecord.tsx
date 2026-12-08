"use client";

import { useState, useTransition, type FormEvent } from "react";
import { format } from "date-fns";
import { addRecord } from "@/lib/actions";

// 한 줄 적으면 그날 일기의 「일기를 위한 기록」에 시간순으로 들어간다.
export default function QuickRecord({ date }: { date: string }) {
  const [time, setTime] = useState("");
  const [text, setText] = useState("");
  const [saving, startSaving] = useTransition();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || saving) return;
    startSaving(async () => {
      try {
        await addRecord(date, time || format(new Date(), "HH:mm"), text);
        setText("");
        setTime("");
      } catch (err) {
        alert("저장에 실패했습니다: " + (err as Error).message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mb-3">
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="기록할 내용"
          placeholder="전화, 설계, 사건 등 한 줄 기록"
          className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-3.5 text-base text-foreground placeholder:text-muted/60 focus:border-primary focus:outline-none md:text-sm"
        />
        <button
          type="submit"
          disabled={saving || !text.trim()}
          className="h-11 shrink-0 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
        >
          {saving ? "저장 중" : "기록"}
        </button>
      </div>
      <label className="mt-2 flex items-center gap-2 text-xs text-muted">
        시각
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground"
        />
        비워 두면 지금 시각
      </label>
    </form>
  );
}
