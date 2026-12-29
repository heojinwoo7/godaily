"use client";

import { useEffect, useOptimistic, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { addPlan, deletePlan, movePlan, setPlanDone } from "@/lib/plan-actions";
import type { Plan, PlanSlot } from "@/types/plan";

const TODAY_MAX = 3;

const SLOTS: { value: PlanSlot; label: string }[] = [
  { value: "today", label: "오늘" },
  { value: "week", label: "이번 주" },
  { value: "later", label: "나중에" },
];

type Change = { id: string; patch: Partial<Plan> | null };

function dueLabel(due: string, today: string) {
  const days = differenceInCalendarDays(parseISO(due), parseISO(today));
  const date = format(parseISO(due), "M월 d일 (EEE)", { locale: ko });
  if (days < 0) return `${date} ${-days}일 지남`;
  if (days === 0) return `${date} 오늘까지`;
  return `${date} ${days}일 남음`;
}

export default function PlanBoard({ plans, today }: { plans: Plan[]; today: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [slot, setSlot] = useState<PlanSlot>("today");
  const [due, setDue] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [items, apply] = useOptimistic(plans, (list: Plan[], { id, patch }: Change) =>
    patch
      ? list.map((p) => (p.id === id ? { ...p, ...patch } : p))
      : list.filter((p) => p.id !== id)
  );

  // 홈 화면 앱은 켜 둔 채 날이 바뀔 수 있어, 다시 열면 새로 불러온다.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);

  const run = (work: () => Promise<void>, change?: Change) =>
    start(async () => {
      if (change) apply(change);
      try {
        await work();
      } catch (err) {
        alert("저장에 실패했습니다: " + (err as Error).message);
      }
    });

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    run(async () => {
      await addPlan(text, due ? "later" : slot, due || null);
      setText("");
      setDue("");
    });
  };

  const move = (p: Plan, to: PlanSlot, date: string | null) => {
    setOpenId(null);
    run(() => movePlan(p.id, to, date), { id: p.id, patch: { slot: to, due: date } });
  };

  const isToday = (p: Plan) => p.slot === "today" || (p.due !== null && p.due <= today);
  const open = items.filter((p) => !p.done_at);
  const rest = open.filter((p) => !isToday(p));
  const todayItems = open.filter(isToday);
  const sections = [
    { title: "오늘 할 일", list: todayItems, empty: "오늘 꼭 할 일을 3개까지만 적어 보세요." },
    {
      title: "날짜가 정해진 일",
      list: rest.filter((p) => p.due).sort((a, b) => a.due!.localeCompare(b.due!)),
      empty: "",
    },
    { title: "이번 주에 할 일", list: rest.filter((p) => !p.due && p.slot === "week"), empty: "" },
    { title: "나중에 할 일", list: rest.filter((p) => !p.due && p.slot === "later"), empty: "" },
    { title: "오늘 끝낸 일", list: items.filter((p) => p.done_at), empty: "" },
  ];

  const chip = (on: boolean) =>
    `h-10 rounded-full px-3.5 text-sm font-medium transition-colors ${
      on ? "border border-transparent bg-[var(--brand-soft)] font-semibold text-brand" : "border border-border text-muted"
    }`;

  return (
    <>
      <form onSubmit={handleAdd} className="mb-8">
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="할 일"
            placeholder="할 일을 한 줄로 적기"
            className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-3.5 text-base text-foreground placeholder:text-muted/60 focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="h-11 shrink-0 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
          >
            추가
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {SLOTS.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={!due && slot === s.value}
              onClick={() => {
                setSlot(s.value);
                setDue("");
              }}
              className={chip(!due && slot === s.value)}
            >
              {s.label}
            </button>
          ))}
          <label className={`${chip(!!due)} flex items-center gap-2`}>
            날짜
            <input
              type="date"
              value={due}
              min={today}
              onChange={(e) => setDue(e.target.value)}
              className="bg-transparent text-base"
            />
          </label>
        </div>
      </form>

      {sections.map(({ title, list, empty }) =>
        list.length === 0 && !empty ? null : (
          <section key={title} className="mb-7">
            <h2 className="mb-2.5 text-sm font-semibold text-accent">
              {title}
              {list.length > 0 && <span className="ml-1.5 text-muted">{list.length}</span>}
            </h2>
            {list.length === 0 && <p className="text-sm text-muted">{empty}</p>}
            {list === todayItems && list.length > TODAY_MAX && (
              <p className="mb-2.5 text-sm text-brand">
                {TODAY_MAX}개가 넘었어요. 덜 급한 일은 눌러서 이번 주로 옮겨 두세요.
              </p>
            )}
            <ul className="space-y-2">
              {list.map((p) => (
                <li key={p.id} className="rounded-xl border border-border bg-card">
                  <div className="flex items-center">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={!!p.done_at}
                      aria-label={`${p.text} 끝냄`}
                      onClick={() =>
                        run(() => setPlanDone(p.id, !p.done_at), {
                          id: p.id,
                          patch: { done_at: p.done_at ? null : new Date().toISOString() },
                        })
                      }
                      className="flex h-12 w-12 shrink-0 items-center justify-center"
                    >
                      <span
                        className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 ${
                          p.done_at ? "border-brand bg-brand text-brand-foreground" : "border-muted"
                        }`}
                      >
                        {p.done_at && (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={openId === p.id}
                      onClick={() => setOpenId(openId === p.id ? null : p.id)}
                      className="min-h-12 min-w-0 flex-1 py-3 pr-4 text-left"
                    >
                      <span className={`block break-words text-[15px] ${p.done_at ? "text-muted line-through" : "text-foreground"}`}>
                        {p.text}
                      </span>
                      {p.due && !p.done_at && (
                        <span className="mt-0.5 block text-xs text-muted">{dueLabel(p.due, today)}</span>
                      )}
                    </button>
                  </div>
                  {openId === p.id && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2.5">
                      {!p.done_at && (
                        <>
                          {SLOTS.map((s) => (
                            <button
                              key={s.value}
                              type="button"
                              onClick={() => move(p, s.value, s.value === "today" ? p.due : null)}
                              className={chip(false)}
                            >
                              {s.label}
                            </button>
                          ))}
                          <label className={`${chip(!!p.due)} flex items-center gap-2`}>
                            날짜
                            <input
                              type="date"
                              value={p.due ?? ""}
                              min={today}
                              onChange={(e) => e.target.value && move(p, "later", e.target.value)}
                              className="bg-transparent text-base"
                            />
                          </label>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!confirm("이 할 일을 지울까요?")) return;
                          setOpenId(null);
                          run(() => deletePlan(p.id), { id: p.id, patch: null });
                        }}
                        className="h-10 px-3 text-sm font-medium text-red-500"
                      >
                        지우기
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )
      )}
    </>
  );
}
