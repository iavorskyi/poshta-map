"use client";

import { useState, useTransition } from "react";
import { login, requestEmailCode, verifyEmailCode } from "./actions";
import { useGlobalPending } from "@/components/RouteProgress";
import { Spinner } from "@/components/Spinner";

type Mode = "password" | "email";

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<Mode>("password");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-md bg-elevated p-1 text-sm">
        <TabButton active={mode === "password"} onClick={() => setMode("password")}>
          Пароль
        </TabButton>
        <TabButton active={mode === "email"} onClick={() => setMode("email")}>
          Код на пошту
        </TabButton>
      </div>
      {mode === "password" ? (
        <PasswordForm next={next} />
      ) : (
        <EmailCodeForm next={next} />
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        "rounded px-2 py-1.5 font-medium transition-colors " +
        (active ? "bg-surface shadow-sm" : "text-fg-muted hover:text-fg")
      }
    >
      {children}
    </button>
  );
}

function PasswordForm({ next }: { next: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  useGlobalPending(isPending);

  const onSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await login(formData);
      if (res && "error" in res && res.error) {
        setError(res.error);
      }
    });
  };

  return (
    <form action={onSubmit} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-fg-muted">Логін</span>
        <input
          name="username"
          autoComplete="username"
          className="input"
          required
          autoFocus
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-fg-muted">Пароль</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          className="input"
          required
        />
      </label>
      {error && <div className="text-sm text-danger">{error}</div>}
      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="btn-primary w-full"
      >
        {isPending && <Spinner />}
        {isPending ? "Вхід…" : "Увійти"}
      </button>
    </form>
  );
}

function EmailCodeForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  useGlobalPending(isPending);

  const sendCode = () => {
    setError(null);
    setInfo(null);
    const fd = new FormData();
    fd.set("email", email);
    startTransition(async () => {
      const res = await requestEmailCode(fd);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setInfo(res.message);
      setStep("code");
    });
  };

  const onVerify = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await verifyEmailCode(formData);
      if (res && "error" in res && res.error) {
        setError(res.error);
      }
    });
  };

  if (step === "email") {
    return (
      <form action={sendCode} className="space-y-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-fg-muted">Пошта</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </label>
        <p className="text-xs text-fg-muted">
          Надішлемо одноразовий код на пошту, прив&apos;язану до вашого акаунта.
        </p>
        {error && <div className="text-sm text-danger">{error}</div>}
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="btn-primary w-full"
        >
          {isPending && <Spinner />}
          {isPending ? "Надсилаємо…" : "Надіслати код"}
        </button>
      </form>
    );
  }

  return (
    <form action={onVerify} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="email" value={email} />
      {info && <div className="text-sm text-fg-muted">{info}</div>}
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-fg-muted">Код з листа</span>
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          className="input tracking-widest font-mono"
          required
          autoFocus
        />
      </label>
      {error && <div className="text-sm text-danger">{error}</div>}
      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="btn-primary w-full"
      >
        {isPending && <Spinner />}
        {isPending ? "Вхід…" : "Увійти"}
      </button>
      <div className="flex justify-between text-xs">
        <button
          type="button"
          className="link"
          onClick={() => {
            setStep("email");
            setError(null);
            setInfo(null);
          }}
        >
          Інша пошта
        </button>
        <button
          type="button"
          className="link"
          disabled={isPending}
          onClick={sendCode}
        >
          Надіслати ще раз
        </button>
      </div>
    </form>
  );
}
