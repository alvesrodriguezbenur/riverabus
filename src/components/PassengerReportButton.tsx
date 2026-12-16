"use client";

import { useEffect, useState } from "react";
import { RIVERA_ROUTES, TransitCategory } from "@/data/riveraTransitData";
import { publishLiveBusPing } from "@/lib/supabase";
import {
  Bus,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export type PassengerReportType = "on_board" | "just_passed";

export interface PassengerReport {
  id: string;
  type: PassengerReportType;
  busId?: string;
  routeId?: string;
  routeCode?: string;
  routeName?: string;
  lat: number | null;
  lng: number | null;
  accuracyMeters: number | null;
  locationSource: "gps" | "approximate";
  createdAt: string;
  syncedToLive?: boolean;
}

export interface PassengerReportButtonProps {
  busId?: string;
  routeId?: string;
  routeCode?: string;
  routeName?: string;
  company?: string;
  category?: TransitCategory;
  direction?: string;
  fallbackLat?: number;
  fallbackLng?: number;
  lang?: "es" | "pt";
  compact?: boolean;
  onReportSubmitted?: (report: PassengerReport) => void;
}

const COOLDOWN_SECONDS = 60;
const REPORTS_STORAGE_KEY = "riverabus_passenger_reports_v1";

function getCooldownStorageKey(busId?: string, routeId?: string): string {
  const scope = busId || routeId || "global";
  return `riverabus_passenger_report_cooldown_${scope}`;
}

function readRemainingCooldown(storageKey: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return 0;
    const expiresAt = Number(raw);
    if (!Number.isFinite(expiresAt)) return 0;
    const diffSec = Math.ceil((expiresAt - Date.now()) / 1000);
    return diffSec > 0 ? diffSec : 0;
  } catch {
    return 0;
  }
}

function saveReportToLocalStorage(report: PassengerReport): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(REPORTS_STORAGE_KEY);
    const prev: PassengerReport[] = raw ? JSON.parse(raw) : [];
    const next = [report, ...(Array.isArray(prev) ? prev : [])].slice(0, 50);
    window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function tryGetCurrentCoords(): Promise<{
  lat: number | null;
  lng: number | null;
  accuracyMeters: number | null;
  locationSource: "gps" | "approximate";
}> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve({
        lat: null,
        lng: null,
        accuracyMeters: null,
        locationSource: "approximate",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round(pos.coords.accuracy),
          locationSource: "gps",
        });
      },
      () => {
        resolve({
          lat: null,
          lng: null,
          accuracyMeters: null,
          locationSource: "approximate",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 2500,
        maximumAge: 15000,
      }
    );
  });
}

export function PassengerReportButton({
  busId,
  routeId,
  routeCode,
  routeName,
  company,
  category,
  direction,
  fallbackLat,
  fallbackLng,
  lang = "es",
  compact = false,
  onReportSubmitted,
}: PassengerReportButtonProps) {
  const storageKey = getCooldownStorageKey(busId, routeId);

  const [cooldownLeft, setCooldownLeft] = useState<number>(0);
  const [submittingType, setSubmittingType] =
    useState<PassengerReportType | null>(null);
  const [lastReport, setLastReport] = useState<PassengerReport | null>(null);

  // Sync cooldown on mount or when target bus/route changes
  useEffect(() => {
    setCooldownLeft(readRemainingCooldown(storageKey));
    setLastReport(null);
  }, [storageKey]);

  // Countdown tick
  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      const remaining = readRemainingCooldown(storageKey);
      setCooldownLeft(remaining);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownLeft, storageKey]);

  const handleReport = async (type: PassengerReportType) => {
    if (cooldownLeft > 0 || submittingType !== null) return;

    setSubmittingType(type);

    const coords = await tryGetCurrentCoords();
    const nowIso = new Date().toISOString();

    const matchedRoute = routeId
      ? RIVERA_ROUTES.find((r) => r.id === routeId)
      : undefined;

    const isInUruguayBounds = (lat: number, lng: number) =>
      lat >= -36 && lat <= -29 && lng >= -59 && lng <= -52;

    let pingLat: number | null = null;
    let pingLng: number | null = null;

    if (
      coords.lat !== null &&
      coords.lng !== null &&
      isInUruguayBounds(coords.lat, coords.lng)
    ) {
      pingLat = coords.lat;
      pingLng = coords.lng;
    } else if (
      typeof fallbackLat === "number" &&
      typeof fallbackLng === "number" &&
      isInUruguayBounds(fallbackLat, fallbackLng)
    ) {
      pingLat = fallbackLat;
      pingLng = fallbackLng;
    } else if (matchedRoute && matchedRoute.coordinates.length > 0) {
      const mid =
        matchedRoute.coordinates[Math.floor(matchedRoute.coordinates.length / 2)];
      if (isInUruguayBounds(mid[1], mid[0])) {
        pingLat = mid[1];
        pingLng = mid[0];
      }
    }

    let syncedToLive = false;
    if (pingLat !== null && pingLng !== null) {
      const resolvedLineId = routeId || matchedRoute?.id || busId || "rivera-crowd";
      const resolvedLineCode = routeCode || matchedRoute?.code || "BUS";
      const resolvedLineName = routeName || matchedRoute?.name || "Reporte comunitario";
      const resolvedCompany = company || matchedRoute?.operator || "Comunidad RiveraBus";
      const resolvedCategory: TransitCategory =
        category || matchedRoute?.category || "urbano";

      const pubRes = await publishLiveBusPing({
        vehicle_id: `crowd-${resolvedLineId}`,
        line_id: resolvedLineId,
        line_code: resolvedLineCode,
        line_name: resolvedLineName,
        company: resolvedCompany,
        category: resolvedCategory,
        direction: direction || "Ida",
        source: "crowdsourcing",
        lat: pingLat,
        lng: pingLng,
        speed_kmh: type === "on_board" ? 26 : 18,
        heading: 0,
        is_offline_sync: false,
        recorded_at: nowIso,
      });
      syncedToLive = pubRes.ok;
    }

    const report: PassengerReport = {
      id: `crowd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      busId,
      routeId,
      routeCode,
      routeName,
      lat: pingLat ?? coords.lat,
      lng: pingLng ?? coords.lng,
      accuracyMeters: coords.accuracyMeters,
      locationSource:
        coords.locationSource === "gps" && coords.lat !== null
          ? "gps"
          : "approximate",
      createdAt: nowIso,
      syncedToLive,
    };

    saveReportToLocalStorage(report);

    try {
      window.localStorage.setItem(
        storageKey,
        String(Date.now() + COOLDOWN_SECONDS * 1000)
      );
    } catch {
      // Ignore storage errors
    }

    setLastReport(report);
    setCooldownLeft(COOLDOWN_SECONDS);
    setSubmittingType(null);
    onReportSubmitted?.(report);
  };

  const isDisabled = cooldownLeft > 0 || submittingType !== null;
  const cooldownProgressPct = Math.round(
    ((COOLDOWN_SECONDS - cooldownLeft) / COOLDOWN_SECONDS) * 100
  );

  return (
    <div
      className={`rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/60 ${
        compact ? "p-3" : "p-3.5"
      } shadow-sm`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-100 text-amber-700 shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-slate-900 leading-tight truncate">
              {lang === "es"
                ? "Reporte comunitario en vivo"
                : "Relato comunitário ao vivo"}
            </h3>
            <p className="text-[11px] text-slate-600 leading-tight">
              {lang === "es"
                ? "Ayuda a otros pasajeros a ubicar el coche"
                : "Ajude outros passageiros a localizar o ônibus"}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
          <ShieldCheck className="w-3 h-3" />
          {lang === "es" ? "Anónimo" : "Anônimo"}
        </span>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          disabled={isDisabled}
          onClick={() => handleReport("on_board")}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-[0.98] border ${
            isDisabled
              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
              : "bg-amber-500 hover:bg-amber-600 text-white border-amber-600 shadow-sm"
          }`}
        >
          <Bus className="w-4 h-4 shrink-0" />
          <span>
            {submittingType === "on_board"
              ? lang === "es"
                ? "Enviando..."
                : "Enviando..."
              : lang === "es"
              ? "Estoy en este ómnibus"
              : "Estou neste ônibus"}
          </span>
        </button>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => handleReport("just_passed")}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-[0.98] border ${
            isDisabled
              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
              : "bg-white hover:bg-amber-50 text-amber-900 border-amber-300 shadow-sm"
          }`}
        >
          <Eye className="w-4 h-4 shrink-0" />
          <span>
            {submittingType === "just_passed"
              ? lang === "es"
                ? "Enviando..."
                : "Enviando..."
              : lang === "es"
              ? "Acaba de pasar por aquí"
              : "Acabou de passar por aqui"}
          </span>
        </button>
      </div>

      {/* Immediate confirmation feedback */}
      {lastReport && (
        <div
          role="status"
          aria-live="polite"
          className="mt-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 animate-fadeIn"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs leading-snug min-w-0">
              <p className="font-bold">
                {lastReport.type === "on_board"
                  ? lang === "es"
                    ? "¡Gracias! Confirmaste viaje a bordo"
                    : "Obrigado! Você confirmou viagem a bordo"
                  : lang === "es"
                  ? "¡Gracias! Avistamiento registrado"
                  : "Obrigado! Avistamento registrado"}
                {routeCode ? ` (${routeCode})` : ""}.
              </p>
              <p className="text-[11px] text-emerald-800 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {lastReport.locationSource === "gps" &&
                  lastReport.lat !== null &&
                  lastReport.lng !== null
                    ? `${lastReport.lat.toFixed(4)}, ${lastReport.lng.toFixed(4)}`
                    : lang === "es"
                    ? "Ubicación aproximada de ruta"
                    : "Localização aproximada da rota"}
                </span>
                <span>•</span>
                <span>
                  {new Date(lastReport.createdAt).toLocaleTimeString("es-UY", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
                {lastReport.syncedToLive && (
                  <>
                    <span>•</span>
                    <span className="font-bold text-emerald-700">
                      {lang === "es" ? "En vivo en el mapa" : "Ao vivo no mapa"}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Anti-spam 60s cooldown bar */}
      {cooldownLeft > 0 && (
        <div className="mt-2.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              {lang === "es"
                ? `Protección anti-spam: espera ${cooldownLeft}s`
                : `Proteção anti-spam: aguarde ${cooldownLeft}s`}
            </span>
            <span className="font-bold text-amber-800">{cooldownLeft}s</span>
          </div>
          <div className="w-full h-1.5 bg-amber-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${Math.min(100, Math.max(4, cooldownProgressPct))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default PassengerReportButton;
