"use client";

import {
  CATEGORY_META,
  TRACKING_SOURCE_META,
} from "@/data/riveraTransitData";
import { ActiveBus } from "@/lib/hybridTracker";
import {
  ArrowLeft,
  Bus,
  Clock,
  Gauge,
  Navigation,
  Radio,
} from "lucide-react";
import { PassengerReportButton } from "@/components/PassengerReportButton";

interface BusDetailCardProps {
  bus: ActiveBus;
  lang: "es" | "pt";
  onBack: () => void;
  onSelectNextStop: (stopId: string) => void;
}

export function BusDetailCard({
  bus,
  lang,
  onBack,
  onSelectNextStop,
}: BusDetailCardProps) {
  const sourceMeta = TRACKING_SOURCE_META[bus.trackingSource];
  const catMeta = CATEGORY_META[bus.category];

  return (
    <div className="flex flex-col h-full">
      <div className="pb-3 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900 mb-2"
        >
          <ArrowLeft className="w-4 h-4" />
          {lang === "es" ? "Volver al listado" : "Voltar à lista"}
        </button>

        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-sm shadow-md shrink-0"
            style={{ backgroundColor: bus.color }}
          >
            {bus.routeCode}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 leading-tight">
              {bus.routeName}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">{bus.operator}</p>
          </div>
        </div>

        {/* Tracking signal badge */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${sourceMeta.pillClass}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${sourceMeta.dotColor} ${
                sourceMeta.isLive ? "animate-pulse" : ""
              }`}
            />
            {sourceMeta.isLive ? (
              <Radio className="w-3.5 h-3.5" />
            ) : (
              <Clock className="w-3.5 h-3.5" />
            )}
            {lang === "es" ? sourceMeta.labelEs : sourceMeta.labelPt}
          </span>
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${catMeta.badgeBg} ${catMeta.badgeText}`}
          >
            {lang === "es" ? catMeta.labelEs : catMeta.labelPt}
          </span>
        </div>
      </div>

      {/* Telemetry Grid */}
      <div className="py-4 space-y-3 flex-1 overflow-y-auto custom-scroll">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-blue-600" />
              {lang === "es" ? "Velocidad" : "Velocidade"}
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-1">
              {bus.speedKmh} <span className="text-xs font-medium">km/h</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5 text-emerald-600" />
              {lang === "es" ? "Destino" : "Destino"}
            </div>
            <div className="text-sm font-bold text-slate-900 mt-1 truncate">
              {bus.destination}
            </div>
          </div>
        </div>

        {/* Next Stop Card */}
        <button
          type="button"
          onClick={() => onSelectNextStop(bus.nextStopId)}
          className="w-full text-left p-3.5 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100/80 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-blue-700">
              {lang === "es" ? "Próxima parada" : "Próxima parada"}
            </span>
            <span className="text-sm font-extrabold text-blue-900">
              ~{bus.etaToNextStopMin} min
            </span>
          </div>
          <p className="text-base font-bold text-slate-900 mt-1">
            {bus.nextStopName}
          </p>
          <p className="text-xs text-blue-700 mt-1">
            {lang === "es"
              ? "Toca para ver todos los horarios de esta parada →"
              : "Toque para ver todos os horários desta parada →"}
          </p>
        </button>

        {/* Progress bar */}
        <div className="p-3.5 rounded-xl bg-white border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
            <span className="flex items-center gap-1 font-medium">
              <Bus className="w-3.5 h-3.5 text-slate-400" />
              {lang === "es" ? "Avance del recorrido" : "Progresso da rota"}
            </span>
            <span className="font-bold text-slate-900">
              {Math.round(bus.progress * 100)}%
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${Math.max(5, Math.round(bus.progress * 100))}%`,
                backgroundColor: bus.color,
              }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {lang === "es" ? "Actualización:" : "Atualização:"}{" "}
            <strong className="text-slate-700">{bus.lastUpdatedLabel}</strong>
          </p>
        </div>

        {/* Community Crowdsourcing Report */}
        <PassengerReportButton
          busId={bus.id}
          routeId={bus.routeId}
          routeCode={bus.routeCode}
          routeName={bus.routeName}
          company={bus.operator}
          category={bus.category}
          direction={bus.direction === "ida" ? "Ida" : "Vuelta"}
          fallbackLat={bus.lat}
          fallbackLng={bus.lng}
          lang={lang}
          compact
        />
      </div>
    </div>
  );
}
