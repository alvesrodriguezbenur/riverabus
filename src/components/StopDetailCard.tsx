"use client";

import {
  CATEGORY_META,
  TRACKING_SOURCE_META,
  TransitStop,
} from "@/data/riveraTransitData";
import { StopArrival } from "@/lib/hybridTracker";
import {
  ArrowLeft,
  Bus,
  Clock,
  MapPin,
  Radio,
  ShieldCheck,
  Umbrella,
} from "lucide-react";

interface StopDetailCardProps {
  stop: TransitStop;
  arrivals: StopArrival[];
  lang: "es" | "pt";
  onBack: () => void;
  onSelectBus: (busId: string) => void;
}

export function StopDetailCard({
  stop,
  arrivals,
  lang,
  onBack,
  onSelectBus,
}: StopDetailCardProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="pb-3 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900 mb-2 focus:outline-none focus:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          {lang === "es" ? "Volver a paradas" : "Voltar às paradas"}
        </button>

        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 leading-snug">
              {stop.name}
            </h2>
            <p className="text-sm text-slate-600 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {stop.locality}
            </p>
          </div>
          <span
            className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${
              stop.zone === "ciudad"
                ? "bg-blue-100 text-blue-800"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {stop.zone === "ciudad"
              ? lang === "es"
                ? "Ciudad"
                : "Cidade"
              : lang === "es"
              ? "Interior"
              : "Interior"}
          </span>
        </div>

        {stop.landmarks && (
          <p className="text-xs text-slate-500 mt-1.5">{stop.landmarks}</p>
        )}

        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {stop.hasShelter && (
            <span className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium">
              <Umbrella className="w-3 h-3 text-teal-600" />
              {lang === "es" ? "Con refugio / techo" : "Com abrigo / teto"}
            </span>
          )}
          {stop.isCitizenReported && (
            <span className="inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md font-medium">
              <ShieldCheck className="w-3 h-3" />
              {lang === "es" ? "Mapeada por vecinos" : "Mapeada por cidadãos"}
            </span>
          )}
          {stop.categories.map((cat) => (
            <span
              key={cat}
              className={`text-xs px-2 py-0.5 rounded-md font-medium ${CATEGORY_META[cat].badgeBg} ${CATEGORY_META[cat].badgeText}`}
            >
              {lang === "es"
                ? CATEGORY_META[cat].shortEs
                : CATEGORY_META[cat].labelPt}
            </span>
          ))}
        </div>
      </div>

      {/* Upcoming Buses List */}
      <div className="pt-3 flex-1 overflow-y-auto custom-scroll space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {lang === "es" ? "Próximos ómnibus" : "Próximos ônibus"}
          </h3>
          <span className="text-xs text-slate-400">
            {arrivals.length}{" "}
            {lang === "es" ? "servicios" : "serviços"}
          </span>
        </div>

        {arrivals.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-sm text-slate-600">
            {lang === "es"
              ? "Esta parada ciudadana aún no tiene líneas asignadas. ¡Gracias por mapearla!"
              : "Esta parada cidadã ainda não tem linhas atribuídas. Obrigado por mapeá-la!"}
          </div>
        ) : (
          arrivals.map((item) => {
            const sourceMeta = TRACKING_SOURCE_META[item.trackingSource];
            return (
              <button
                key={`${item.busId}-${item.destination}`}
                type="button"
                onClick={() => onSelectBus(item.busId)}
                className="w-full text-left p-3 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="shrink-0 inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-xs font-extrabold text-white shadow-sm"
                      style={{ backgroundColor: item.color }}
                    >
                      {item.routeCode}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {lang === "es" ? "Hacia" : "Para"} {item.destination}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {item.operator}
                      </p>
                    </div>
                  </div>

                  {/* ETA Countdown */}
                  <div className="text-right shrink-0">
                    <div
                      className={`text-lg font-extrabold leading-none ${
                        item.etaMinutes <= 5
                          ? "text-emerald-600"
                          : "text-slate-900"
                      }`}
                    >
                      {item.etaMinutes} min
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-end gap-0.5">
                      <Clock className="w-3 h-3" />
                      {item.scheduledTime}
                    </div>
                  </div>
                </div>

                {/* Live vs Estimated Clear Badge */}
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${sourceMeta.pillClass}`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${sourceMeta.dotColor} ${
                        sourceMeta.isLive ? "animate-pulse" : ""
                      }`}
                    />
                    {sourceMeta.isLive ? (
                      <Radio className="w-3 h-3" />
                    ) : (
                      <Bus className="w-3 h-3" />
                    )}
                    {lang === "es" ? sourceMeta.labelEs : sourceMeta.labelPt}
                  </span>
                  <span className="text-[11px] font-medium text-blue-600">
                    {lang === "es" ? "Ver en mapa →" : "Ver no mapa →"}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
