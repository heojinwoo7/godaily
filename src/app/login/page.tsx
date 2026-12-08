"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [message, action, pending] = useActionState(login, "");

  return (
    <main className="animate-fade-in-up mx-auto flex min-h-screen max-w-xs flex-col justify-center px-5">
      <h1 className="mb-6 text-center text-2xl font-extrabold tracking-tight text-foreground">
        Godaily
      </h1>
      <form action={action} className="flex flex-col gap-3">
        <input
          type="password"
          name="password"
          inputMode="numeric"
          autoComplete="current-password"
          autoFocus
          required
          aria-label="비밀번호"
          placeholder="비밀번호"
          className="h-12 rounded-xl border border-border bg-card px-4 text-center text-base text-foreground placeholder:text-muted/60 focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-12 rounded-xl bg-brand text-sm font-semibold text-brand-foreground shadow-sm transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
        >
          {pending ? "확인 중..." : "열기"}
        </button>
        <p role="alert" className="min-h-5 text-center text-sm text-red-400">
          {message}
        </p>
      </form>
    </main>
  );
}
