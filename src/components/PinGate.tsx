"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Lock, LogOut, ShieldCheck } from "lucide-react";

interface PinGateProps {
  role: "chofer" | "admin";
  title: string;
  subtitle: string;
  children: ReactNode;
}

const DEFAULT_PINS: Record<"chofer" | "admin", string> = {
  chofer: process.env.NEXT_PUBLIC_DRIVER_PIN?.trim() || "2026",
  admin: process.env.NEXT_PUBLIC_ADMIN_PIN?.trim() || "4000",
};

export default function PinGate({
  role,
  title,
  subtitle,
  children,
}: PinGateProps) {
  const storageKey = `riverabus_pin_unlocked_${role}_v1`;
  const expectedPin = DEFAULT_PINS[role];

  const [unlocked, setUnlocked] = useState(false);
  const [checkedStorage, setCheckedStorage] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved === expectedPin) {
        setUnlocked(true);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setCheckedStorage(true);
    }
  }, [storageKey, expectedPin]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === expectedPin) {
      try {
        window.sessionStorage.setItem(storageKey, expectedPin);
      } catch {
        // Ignore storage errors
      }
      setUnlocked(true);
      setErrorMsg(null);
      setPinInput("");
    } else {
      setErrorMsg("PIN incorrecto. Intentá nuevamente.");
      setPinInput("");
    }
  };

  const handleLock = () => {
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
    setUnlocked(false);
  };

  if (!checkedStorage) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-slate-950 text-slate-200 text-sm">
        Verificando acceso...
      </div>
    );
  }

  if (unlocked) {
    return (
      <div className="relative">
        {children}
        <button
          type="button"
          onClick={handleLock}
          title="Bloquear acceso con PIN"
          className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-1.5 rounded-full bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white shadow-lg ring-1 ring-white/15 backdrop-blur hover:bg-slate-800 transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          Bloquear
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4 text-slate-100">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900/90 p-6 shadow-2xl backdrop-blur">
        <div className="flex items-center justify-between mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al mapa
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            RiveraBus
          </span>
        </div>

        <div className="flex flex-col items-center text-center mb-6">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/30">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-white">{title}</h1>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="riverabus-pin"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Ingresá el PIN de acceso
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="riverabus-pin"
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={8}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="••••"
                className="w-full rounded-xl border border-white/15 bg-slate-950/80 py-3 pl-10 pr-4 text-center font-mono text-lg tracking-[0.4em] text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-xs font-medium text-rose-300">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={!pinInput.trim()}
            className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-40 transition"
          >
            Ingresar
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] text-slate-500">
          Acceso restringido para mantener los datos reales de Rivera limpios y confiables.
        </p>
      </div>
    </div>
  );
}
