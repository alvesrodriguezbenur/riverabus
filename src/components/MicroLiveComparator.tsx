"use client";

import { useState } from "react";
import { RIVERA_ROUTES } from "@/data/riveraTransitData";
import {
  Columns2,
  ExternalLink,
  Eye,
  EyeOff,
  PanelRightOpen,
  RefreshCw,
} from "lucide-react";

const MICRO_HASH_BY_ROUTE_ID: Record<string, string> = {
  "micro-l1": "rivera-1",
  "micro-l2": "rivera-2",
  "micro-l3": "rivera-3",
  "micro-l5": "rivera-5",
  "micro-l6": "rivera-6",
  "micro-l8": "rivera-8",
  "micro-l9": "rivera-9",
  "micro-l13": "rivera-13",
  "micro-l26": "rivera-26",
};

export default function MicroLiveComparator() {
  const [expanded, setExpanded] = useState(false);
  const [selectedRouteId, setSelectedRouteId] = useState<string>("micro-l1");
  const [reloadNonce, setReloadNonce] = useState(0);

  const hash = MICRO_HASH_BY_ROUTE_ID[selectedRouteId] ?? "rivera-1";
  const microUrl = `https://microltda.com/en-vivo#${hash}`;
  const riveraBusUrl = `/?linea=${encodeURIComponent(selectedRouteId)}`;

  const handleOpenSideWindow = () => {
    if (typeof window === "undefined") return;
    const screenW = window.screen?.availWidth || 1366;
    const screenH = window.screen?.availHeight || 768;
    const halfW = Math.max(520, Math.floor(screenW / 2));
    const left = Math.max(0, screenW - halfW);
    window.open(
      microUrl,
      "micro_ltda_live_compare",
      `width=${halfW},height=${screenH},left=${left},top=0,resizable=yes,scrollbars=yes`
    );
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-indigo-700">
            <Columns2 className="w-3.5 h-3.5" />
            Herramienta Privada de Verificación • Solo Admin
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Comparar en Vivo con Micro Ltda. (Lado a Lado)
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Elegí una línea para comparar tu mapa de RiveraBus contra{" "}
            <code className="font-mono text-slate-700">
              microltda.com/en-vivo
            </code>
            . Si Micro Ltda. bloquea el recuadro incrustado en tu navegador, usá
            el botón{" "}
            <strong className="text-slate-700">
              Abrir en ventana paralela
            </strong>{" "}
            para verla automáticamente en la mitad derecha de la pantalla.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold shadow-sm transition-colors ${
              expanded
                ? "bg-slate-900 hover:bg-slate-800 text-white"
                : "bg-indigo-600 hover:bg-indigo-700 text-white"
            }`}
          >
            {expanded ? (
              <>
                <EyeOff className="w-4 h-4" />
                Ocultar comparador
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                Abrir comparador lado a lado
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenSideWindow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-extrabold transition-colors"
          >
            <PanelRightOpen className="w-4 h-4" />
            Abrir Micro Ltda. en ventana paralela
          </button>
        </div>
      </div>

      {/* Line selector chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {RIVERA_ROUTES.map((route) => {
          const active = selectedRouteId === route.id;
          return (
            <button
              key={route.id}
              type="button"
              onClick={() => setSelectedRouteId(route.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                active
                  ? "text-white shadow-sm"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
              style={
                active
                  ? { backgroundColor: route.color, borderColor: route.color }
                  : undefined
              }
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: active ? "#ffffff" : route.color }}
              />
              <span>{route.code}</span>
              <span className="hidden sm:inline opacity-90">
                {route.destination}
              </span>
            </button>
          );
        })}

        {expanded && (
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            title="Recargar ambos mapas"
            className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Recargar
          </button>
        )}
      </div>

      {expanded && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 pt-1">
          {/* Left: RiveraBus */}
          <div className="rounded-xl border border-slate-300 overflow-hidden bg-slate-50 flex flex-col">
            <div className="px-3 py-2 bg-slate-900 text-white flex items-center justify-between text-xs font-bold">
              <span>RiveraBus (Tu simulación y paradas)</span>
              <a
                href={riveraBusUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200"
              >
                Abrir grande
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <iframe
              key={`rb-${selectedRouteId}-${reloadNonce}`}
              src={riveraBusUrl}
              title="RiveraBus Comparación"
              className="w-full h-[540px] border-0 bg-white"
            />
          </div>

          {/* Right: Micro Ltda. Live */}
          <div className="rounded-xl border border-amber-300 overflow-hidden bg-amber-50/40 flex flex-col">
            <div className="px-3 py-2 bg-amber-950 text-amber-50 flex items-center justify-between text-xs font-bold gap-2">
              <span className="truncate">
                Micro Ltda. En Vivo ({hash})
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenSideWindow}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 font-extrabold"
                >
                  <PanelRightOpen className="w-3 h-3" />
                  Ventana paralela
                </button>
                <a
                  href={microUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-amber-200 hover:text-white"
                >
                  Pestaña
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
            <div className="relative w-full h-[540px] bg-white">
              <iframe
                key={`micro-${selectedRouteId}-${reloadNonce}`}
                src={microUrl}
                title="Micro Ltda En Vivo"
                className="w-full h-full border-0"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="px-3 py-1.5 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-900">
              Si este recuadro aparece en blanco o con aviso de rechazo de
              conexión, es porque Micro Ltda. bloquea recuadros incrustados:
              tocá <strong>Ventana paralela</strong> arriba para verlo lado a
              lado.
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
