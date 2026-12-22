"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CATEGORY_META,
  RIVERA_ROUTES,
  TransitCategory,
} from "@/data/riveraTransitData";
import { interpolatePolyline } from "@/lib/hybridTracker";
import { isSupabaseConfigured, publishLiveBusPing } from "@/lib/supabase";
import PinGate from "@/components/PinGate";
import {
  AlertTriangle,
  ArrowLeft,
  Bus,
  CheckCircle2,
  CloudOff,
  CloudUpload,
  Compass,
  Database,
  Gauge,
  MapPin,
  Navigation,
  Play,
  Radio,
  RefreshCw,
  Satellite,
  Signal,
  SignalZero,
  Square,
  Trash2,
} from "lucide-react";

interface TelemetryPing {
  id: string;
  routeId: string;
  routeCode: string;
  busNumber: string;
  direction: "ida" | "vuelta";
  lat: number;
  lng: number;
  speedKmh: number;
  heading: number;
  accuracyMeters: number | null;
  source: "gps_device" | "gps_simulated";
  timestamp: string;
  synced: boolean;
}

const OFFLINE_BUFFER_KEY = "riverabus_driver_offline_buffer_v1";
const LAST_SYNC_KEY = "riverabus_driver_last_sync_v1";
const LIVE_STATE_KEY = "riverabus_driver_live_ping_v1";

const CATEGORY_ORDER: TransitCategory[] = [
  "rural_interior",
  "urbano",
  "suburbano",
  "interdepartamental",
];

function loadOfflineBuffer(): TelemetryPing[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_BUFFER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflineBuffer(pings: TelemetryPing[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFLINE_BUFFER_KEY, JSON.stringify(pings));
  } catch {
    // Ignore storage quota errors
  }
}

function formatTime(iso: string | null): string {
  if (!iso) return "Sin sincronizar";
  try {
    return new Date(iso).toLocaleTimeString("es-UY", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
}

export default function ChoferPage() {
  // Default to Ruta 27 Vichadero (interior profundo) so rural buffer demo is immediately clear
  const [selectedRouteId, setSelectedRouteId] = useState<string>(
    "rural-vichadero"
  );
  const [busNumber, setBusNumber] = useState<string>("104");
  const [direction, setDirection] = useState<"ida" | "vuelta">("ida");

  // Transmission & GPS state
  const [isTransmitting, setIsTransmitting] = useState<boolean>(false);
  const [gpsMode, setGpsMode] = useState<"idle" | "gps_device" | "gps_simulated">(
    "idle"
  );
  const [forceSimulatedGps, setForceSimulatedGps] = useState<boolean>(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  // Network & rural no-signal simulator
  const [browserOnline, setBrowserOnline] = useState<boolean>(true);
  const [simulateNoSignal, setSimulateNoSignal] = useState<boolean>(false);
  const isOffline = simulateNoSignal || !browserOnline;

  // Live telemetry values
  const [currentPing, setCurrentPing] = useState<TelemetryPing | null>(null);
  const [offlineBuffer, setOfflineBuffer] = useState<TelemetryPing[]>([]);
  const [recentSynced, setRecentSynced] = useState<TelemetryPing[]>([]);
  const [lastSyncIso, setLastSyncIso] = useState<string | null>(null);
  const [totalSyncedCount, setTotalSyncedCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<{
    state: "idle" | "ok" | "error" | "not_configured";
    message: string;
  }>(() => ({
    state: isSupabaseConfigured ? "idle" : "not_configured",
    message: isSupabaseConfigured
      ? "Supabase listo • Esperando transmisión"
      : "Modo local (Supabase no configurado)",
  }));

  // Refs for intervals, watchPosition & fresh state inside callbacks
  const watchIdRef = useRef<number | null>(null);
  const simIntervalRef = useRef<number | null>(null);
  const simProgressRef = useRef<number>(0.12);
  const lastWatchEmitRef = useRef<number>(0);
  const isOfflineRef = useRef<boolean>(isOffline);

  useEffect(() => {
    isOfflineRef.current = isOffline;
  }, [isOffline]);

  const selectedRoute = useMemo(
    () =>
      RIVERA_ROUTES.find((r) => r.id === selectedRouteId) ?? RIVERA_ROUTES[0],
    [selectedRouteId]
  );

  const groupedRoutes = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => ({
      category: cat,
      label: CATEGORY_META[cat].labelEs,
      routes: RIVERA_ROUTES.filter((r) => r.category === cat),
    })).filter((g) => g.routes.length > 0);
  }, []);

  // Load persisted offline buffer & network listeners on mount
  useEffect(() => {
    setBrowserOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const stored = loadOfflineBuffer();
    if (stored.length > 0) {
      setOfflineBuffer(stored);
      setCurrentPing(stored[stored.length - 1]);
    }
    try {
      const savedSync = window.localStorage.getItem(LAST_SYNC_KEY);
      if (savedSync) setLastSyncIso(savedSync);
    } catch {
      // Ignore
    }

    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const sendPingToSupabase = useCallback(
    async (ping: TelemetryPing, isOfflineSync: boolean) => {
      if (!isSupabaseConfigured) {
        setSupabaseStatus({
          state: "not_configured",
          message: "Modo local (Supabase no configurado)",
        });
        return { ok: false, error: "Supabase no configurado" };
      }

      const routeMeta =
        RIVERA_ROUTES.find((r) => r.id === ping.routeId) ?? selectedRoute;
      const cleanBusNum = ping.busNumber.replace(/[^a-zA-Z0-9_-]/g, "") || "SN";
      const vehicleId = `chofer-${routeMeta.id}-${cleanBusNum}`;

      const result = await publishLiveBusPing({
        vehicle_id: vehicleId,
        line_id: routeMeta.id,
        line_code: routeMeta.code,
        line_name: routeMeta.name,
        company: routeMeta.operator,
        category: routeMeta.category,
        direction: ping.direction === "ida" ? "Ida" : "Vuelta",
        source: "app_chofer",
        lat: ping.lat,
        lng: ping.lng,
        speed_kmh: ping.speedKmh,
        heading: ping.heading,
        is_offline_sync: isOfflineSync,
        recorded_at: ping.timestamp,
      });

      if (result.ok) {
        setSupabaseStatus({
          state: "ok",
          message: "En vivo • Enviando a Supabase",
        });
      } else {
        const rawErr = result.error || "Error al enviar a Supabase";
        const needsMigration =
          rawErr.toLowerCase().includes("live_bus_pings") ||
          rawErr.toLowerCase().includes("does not exist") ||
          rawErr.toLowerCase().includes("schema cache");
        setSupabaseStatus({
          state: "error",
          message: needsMigration
            ? `Falta ejecutar la migración 002_live_gps_realtime.sql en Supabase (${rawErr})`
            : rawErr,
        });
      }

      return result;
    },
    [selectedRoute]
  );

  // Sync offline buffer automatically whenever signal returns
  const flushOfflineBuffer = useCallback(async () => {
    const queued = loadOfflineBuffer();
    if (queued.length === 0) return;

    setIsSyncing(true);
    setSyncBanner(null);

    const nowIso = new Date().toISOString();
    const syncedItems = queued.map((p) => ({ ...p, synced: true }));
    const latest = syncedItems[syncedItems.length - 1];

    let supaResult: { ok: boolean; error?: string } = { ok: false };
    if (latest) {
      supaResult = await sendPingToSupabase(latest, true);
    }

    saveOfflineBuffer([]);
    setOfflineBuffer([]);
    setRecentSynced((prev) => [...syncedItems.reverse(), ...prev].slice(0, 12));
    setTotalSyncedCount((c) => c + syncedItems.length);
    setLastSyncIso(nowIso);

    try {
      window.localStorage.setItem(LAST_SYNC_KEY, nowIso);
      if (latest) {
        window.localStorage.setItem(LIVE_STATE_KEY, JSON.stringify(latest));
      }
    } catch {
      // Ignore
    }

    setIsSyncing(false);
    setSyncBanner(
      `✓ ${syncedItems.length} ${
        syncedItems.length === 1
          ? "punto GPS sincronizado"
          : "puntos GPS sincronizados"
      } automáticamente al recuperar señal${
        supaResult.ok ? " y enviado a Supabase." : "."
      }`
    );
  }, [sendPingToSupabase]);

  useEffect(() => {
    if (!isOffline && offlineBuffer.length > 0 && !isSyncing) {
      flushOfflineBuffer();
    }
  }, [isOffline, offlineBuffer.length, isSyncing, flushOfflineBuffer]);

  // Process a new telemetry ping (either send immediately or queue in localStorage buffer)
  const recordPing = useCallback(
    (
      lat: number,
      lng: number,
      speedKmh: number,
      heading: number,
      accuracyMeters: number | null,
      source: "gps_device" | "gps_simulated"
    ) => {
      const nowIso = new Date().toISOString();
      const offlineNow = isOfflineRef.current;

      const ping: TelemetryPing = {
        id: `ping-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        routeId: selectedRoute.id,
        routeCode: selectedRoute.code,
        busNumber: busNumber.trim() || "S/N",
        direction,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        speedKmh: Math.max(0, Math.round(speedKmh)),
        heading: Math.round(heading),
        accuracyMeters: accuracyMeters !== null ? Math.round(accuracyMeters) : null,
        source,
        timestamp: nowIso,
        synced: !offlineNow,
      };

      setCurrentPing(ping);

      if (offlineNow) {
        setSyncBanner(null);
        setOfflineBuffer((prev) => {
          const next = [...prev, ping].slice(-500); // Retain up to 500 rural points
          saveOfflineBuffer(next);
          return next;
        });
      } else {
        setLastSyncIso(nowIso);
        setTotalSyncedCount((c) => c + 1);
        setRecentSynced((prev) => [ping, ...prev].slice(0, 12));
        try {
          window.localStorage.setItem(LAST_SYNC_KEY, nowIso);
          window.localStorage.setItem(LIVE_STATE_KEY, JSON.stringify(ping));
        } catch {
          // Ignore
        }
        void sendPingToSupabase(ping, false);
      }
    },
    [selectedRoute.id, selectedRoute.code, busNumber, direction, sendPingToSupabase]
  );

  // Stop all GPS watchers / simulators
  const stopTransmission = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (simIntervalRef.current !== null) {
      window.clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
    setIsTransmitting(false);
    setGpsMode("idle");
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (simIntervalRef.current !== null) {
        window.clearInterval(simIntervalRef.current);
      }
    };
  }, []);

  // Start simulated GPS along the selected route polyline
  const startSimulatedFallback = useCallback(
    (reason: string) => {
      if (simIntervalRef.current !== null) {
        window.clearInterval(simIntervalRef.current);
      }

      setGpsMode("gps_simulated");
      setGpsNotice(reason);

      const orderedCoords =
        direction === "ida"
          ? selectedRoute.coordinates
          : [...selectedRoute.coordinates].reverse();

      const emitSimPoint = () => {
        simProgressRef.current = (simProgressRef.current + 0.025) % 1;
        const { lat, lng, bearing } = interpolatePolyline(
          orderedCoords,
          simProgressRef.current
        );

        const baseSpeed =
          selectedRoute.category === "urbano"
            ? 28
            : selectedRoute.category === "suburbano"
            ? 38
            : selectedRoute.category === "rural_interior"
            ? 68
            : 82;
        const jitter = Math.round((Math.random() - 0.5) * 12);

        recordPing(lat, lng, baseSpeed + jitter, bearing, 8, "gps_simulated");
      };

      // Emit immediately and then every 4 seconds for responsive testing
      emitSimPoint();
      simIntervalRef.current = window.setInterval(emitSimPoint, 4000);
    },
    [direction, selectedRoute, recordPing]
  );

  const startTransmission = useCallback(() => {
    setSyncBanner(null);
    setGpsNotice(null);
    setIsTransmitting(true);
    lastWatchEmitRef.current = 0;

    if (
      forceSimulatedGps ||
      typeof navigator === "undefined" ||
      !navigator.geolocation
    ) {
      startSimulatedFallback(
        forceSimulatedGps
          ? "Modo GPS simulado activado para pruebas sobre el trazado de la línea."
          : "Geolocalización no disponible en este navegador. Usando recorrido GPS simulado."
      );
      return;
    }

    setGpsMode("gps_device");
    setGpsNotice("Esperando señal satelital del dispositivo (watchPosition)...");

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();
        // Throttle real GPS updates to every 10 seconds (first fix passes immediately)
        if (
          lastWatchEmitRef.current !== 0 &&
          now - lastWatchEmitRef.current < 10000
        ) {
          return;
        }
        lastWatchEmitRef.current = now;
        setGpsNotice("Recibiendo señal GPS real del dispositivo (cada 10s).");

        const speedMs = position.coords.speed;
        const speedKmh =
          speedMs !== null && Number.isFinite(speedMs) && speedMs >= 0
            ? speedMs * 3.6
            : 0;
        const heading =
          position.coords.heading !== null &&
          Number.isFinite(position.coords.heading)
            ? position.coords.heading
            : 0;

        recordPing(
          position.coords.latitude,
          position.coords.longitude,
          speedKmh,
          heading,
          position.coords.accuracy,
          "gps_device"
        );
      },
      (err) => {
        // Fallback seamlessly to simulated route GPS so drivers/testers can still verify telemetry & offline buffer
        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
        startSimulatedFallback(
          `GPS real no disponible (${err.message || "permiso denegado"}). Activado fallback simulado sobre ${selectedRoute.code}.`
        );
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 7000,
      }
    );
  }, [forceSimulatedGps, recordPing, selectedRoute.code, startSimulatedFallback]);

  const handleToggleTransmission = () => {
    if (isTransmitting) {
      stopTransmission();
    } else {
      startTransmission();
    }
  };

  const handleClearBuffer = () => {
    saveOfflineBuffer([]);
    setOfflineBuffer([]);
  };

  const catMeta = CATEGORY_META[selectedRoute.category];

  return (
    <PinGate
      role="chofer"
      title="Modo Chofer — RiveraBus"
      subtitle="Ingresá el PIN de choferes autorizados para transmitir ubicación GPS en vivo."
    >
    <div className="h-[100dvh] w-full overflow-y-auto custom-scroll bg-slate-950 text-slate-100">
      {/* Top Cab Header */}
      <header className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs sm:text-sm font-semibold border border-slate-700 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Mapa</span>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Bus className="w-4 h-4 text-teal-400 shrink-0" />
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                  Modo Chofer / Guarda
                </h1>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Telemetría Nivel 2 • Buffer Offline Rural
              </p>
            </div>
          </div>

          {/* Connection status pill */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 ${
              isOffline
                ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
                : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
            }`}
          >
            {isOffline ? (
              <>
                <SignalZero className="w-3.5 h-3.5 animate-pulse" />
                <span>Sin señal</span>
              </>
            ) : (
              <>
                <Signal className="w-3.5 h-3.5" />
                <span>En línea</span>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-5 pb-12">
        {/* Sync Confirmation Banner */}
        {syncBanner && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 flex items-center gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <p className="text-sm font-semibold">{syncBanner}</p>
          </div>
        )}

        {/* Section 1: Route & Bus Selector */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              1. Servicio y Unidad
            </h2>
            <span
              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
              style={{ backgroundColor: selectedRoute.color }}
            >
              {selectedRoute.code} • {catMeta.shortEs}
            </span>
          </div>

          {/* Line selector grouped by category */}
          <div className="space-y-1.5">
            <label
              htmlFor="route-select"
              className="block text-xs font-semibold text-slate-300"
            >
              Línea / Ruta asignada
            </label>
            <select
              id="route-select"
              value={selectedRouteId}
              disabled={isTransmitting}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-3 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
            >
              {groupedRoutes.map((group) => (
                <optgroup key={group.category} label={group.label}>
                  {group.routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      [{route.code}] {route.name} — {route.operator}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="text-[11px] text-slate-400">
              Recorrido: <strong className="text-slate-200">{selectedRoute.origin}</strong>{" "}
              ↔ <strong className="text-slate-200">{selectedRoute.destination}</strong>
            </p>
          </div>

          {/* Bus number & Direction */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="bus-number"
                className="block text-xs font-semibold text-slate-300"
              >
                Número de Coche / Interno
              </label>
              <input
                id="bus-number"
                type="text"
                inputMode="numeric"
                maxLength={10}
                disabled={isTransmitting}
                value={busNumber}
                onChange={(e) => setBusNumber(e.target.value)}
                placeholder="Ej: 104"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-base font-extrabold text-white tracking-wide focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {["104", "208", "315", "402"].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isTransmitting}
                    onClick={() => setBusNumber(preset)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-colors ${
                      busNumber === preset
                        ? "bg-teal-500/20 border-teal-500 text-teal-300"
                        : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
                    } disabled:opacity-50`}
                  >
                    #{preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-300">
                Sentido del viaje
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isTransmitting}
                  onClick={() => setDirection("ida")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                    direction === "ida"
                      ? "bg-teal-600 text-white border-teal-500"
                      : "bg-slate-950 text-slate-400 border-slate-700 hover:text-white"
                  } disabled:opacity-60`}
                >
                  Ida →
                </button>
                <button
                  type="button"
                  disabled={isTransmitting}
                  onClick={() => setDirection("vuelta")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                    direction === "vuelta"
                      ? "bg-teal-600 text-white border-teal-500"
                      : "bg-slate-950 text-slate-400 border-slate-700 hover:text-white"
                  } disabled:opacity-60`}
                >
                  ← Vuelta
                </button>
              </div>
              <label className="flex items-center gap-2 pt-1 text-xs text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  disabled={isTransmitting}
                  checked={forceSimulatedGps}
                  onChange={(e) => setForceSimulatedGps(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-950 text-teal-500 focus:ring-teal-500"
                />
                <span>Forzar GPS simulado (pruebas en escritorio)</span>
              </label>
            </div>
          </div>
        </section>

        {/* Section 2: Big Start / Stop GPS Button */}
        <section className="space-y-3">
          <button
            type="button"
            onClick={handleToggleTransmission}
            className={`w-full py-5 px-6 rounded-2xl font-extrabold text-lg sm:text-xl flex items-center justify-center gap-3 shadow-lg transition-all active:scale-[0.99] border-2 ${
              isTransmitting
                ? "bg-rose-600 hover:bg-rose-700 border-rose-400 text-white shadow-rose-950/50"
                : "bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white shadow-emerald-950/50"
            }`}
          >
            {isTransmitting ? (
              <>
                <Square className="w-6 h-6 fill-current" />
                <span>Detener Transmisión GPS</span>
              </>
            ) : (
              <>
                <Play className="w-6 h-6 fill-current" />
                <span>Iniciar Transmisión GPS</span>
              </>
            )}
          </button>

          {gpsNotice && (
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
              <Satellite
                className={`w-4 h-4 shrink-0 ${
                  gpsMode === "gps_device"
                    ? "text-emerald-400"
                    : "text-sky-400"
                }`}
              />
              <span>{gpsNotice}</span>
            </div>
          )}

          {/* Supabase Realtime connection status */}
          <div
            role="status"
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
              isOffline
                ? "bg-amber-500/10 border-amber-500/35 text-amber-200"
                : supabaseStatus.state === "ok"
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
                : supabaseStatus.state === "error"
                ? "bg-rose-500/15 border-rose-500/40 text-rose-200"
                : "bg-slate-900 border-slate-800 text-slate-300"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  isOffline
                    ? "bg-amber-400"
                    : supabaseStatus.state === "ok"
                    ? "bg-emerald-400 animate-pulse"
                    : supabaseStatus.state === "error"
                    ? "bg-rose-400"
                    : "bg-slate-500"
                }`}
              />
              <span className="truncate">
                {isOffline
                  ? "Sin señal • Reteniendo puntos en buffer local"
                  : supabaseStatus.message}
              </span>
            </div>
            <span className="text-[10px] uppercase tracking-wider opacity-75 shrink-0">
              {isSupabaseConfigured ? "Supabase RT" : "Local"}
            </span>
          </div>
        </section>

        {/* Section 3: Rural No-Signal Simulator & Offline Buffer */}
        <section
          className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
            isOffline
              ? "bg-amber-950/35 border-amber-500/50"
              : "bg-slate-900 border-slate-800"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isOffline
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                {isOffline ? (
                  <CloudOff className="w-5 h-5" />
                ) : (
                  <CloudUpload className="w-5 h-5 text-teal-400" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Simular zona sin señal (Ruta 27 / 44)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Retiene los pings GPS en el buffer local (`localStorage`) y los
                  sincroniza automáticamente al volver la cobertura.
                </p>
              </div>
            </div>

            {/* Accessible Toggle Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={simulateNoSignal}
              onClick={() => setSimulateNoSignal((v) => !v)}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                simulateNoSignal
                  ? "bg-amber-500 border-amber-300"
                  : "bg-slate-700 border-slate-600"
              }`}
            >
              <span className="sr-only">
                Simular zona sin señal en ruta rural
              </span>
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform ${
                  simulateNoSignal ? "translate-x-6" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {/* Buffer Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Database className="w-3.5 h-3.5 text-amber-400" />
                <span>Puntos retenidos</span>
              </div>
              <div className="text-2xl font-extrabold text-amber-300 mt-1 tabular-nums">
                {offlineBuffer.length}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Sincronizados</span>
              </div>
              <div className="text-2xl font-extrabold text-emerald-300 mt-1 tabular-nums">
                {totalSyncedCount}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <RefreshCw
                  className={`w-3.5 h-3.5 text-sky-400 ${
                    isSyncing ? "animate-spin" : ""
                  }`}
                />
                <span>Última sincronización</span>
              </div>
              <div className="text-sm font-bold text-white mt-1.5 tabular-nums">
                {isSyncing ? "Sincronizando..." : formatTime(lastSyncIso)}
              </div>
            </div>
          </div>

          {isOffline && (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                Zona sin cobertura activa: los puntos se guardan localmente sin
                perder el rastro.
              </span>
              {offlineBuffer.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearBuffer}
                  title="Vaciar buffer local"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* Section 4: Live Telemetry Indicators */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Radio
                className={`w-3.5 h-3.5 ${
                  isTransmitting
                    ? "text-emerald-400 animate-pulse"
                    : "text-slate-500"
                }`}
              />
              <span>Telemetría en vivo</span>
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">
              {currentPing
                ? currentPing.source === "gps_device"
                  ? "GPS Hardware"
                  : "GPS Simulado"
                : "En espera"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-teal-400" />
                <span>Latitud</span>
              </div>
              <div className="text-sm sm:text-base font-extrabold text-white mt-1 tabular-nums">
                {currentPing ? currentPing.lat.toFixed(6) : "—"}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5 text-teal-400" />
                <span>Longitud</span>
              </div>
              <div className="text-sm sm:text-base font-extrabold text-white mt-1 tabular-nums">
                {currentPing ? currentPing.lng.toFixed(6) : "—"}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                <span>Velocidad</span>
              </div>
              <div className="text-lg font-extrabold text-white mt-0.5 tabular-nums">
                {currentPing ? currentPing.speedKmh : 0}{" "}
                <span className="text-xs font-medium text-slate-400">km/h</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-violet-400" />
                <span>Rumbo</span>
              </div>
              <div className="text-lg font-extrabold text-white mt-0.5 tabular-nums">
                {currentPing ? `${currentPing.heading}°` : "—"}
              </div>
            </div>
          </div>

          {/* Recent Queue / Sync Log */}
          {(offlineBuffer.length > 0 || recentSynced.length > 0) && (
            <div className="pt-2 border-t border-slate-800">
              <p className="text-[11px] font-semibold text-slate-400 mb-2">
                Últimos registros de telemetría
              </p>
              <div className="space-y-1.5 max-h-44 overflow-y-auto custom-scroll pr-1">
                {[...offlineBuffer]
                  .reverse()
                  .slice(0, 5)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px]"
                    >
                      <span className="font-mono text-amber-200">
                        {p.lat.toFixed(5)}, {p.lng.toFixed(5)} • {p.speedKmh} km/h
                      </span>
                      <span className="font-bold text-amber-300 shrink-0">
                        En buffer ({formatTime(p.timestamp)})
                      </span>
                    </div>
                  ))}
                {recentSynced.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px]"
                  >
                    <span className="font-mono text-slate-300">
                      {p.lat.toFixed(5)}, {p.lng.toFixed(5)} • {p.speedKmh} km/h
                    </span>
                    <span className="font-semibold text-emerald-400 shrink-0">
                      Sync {formatTime(p.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Bottom Return Button */}
        <div className="pt-1">
          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold border border-slate-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Mapa Principal de RiveraBus</span>
          </Link>
        </div>
      </main>
    </div>
    </PinGate>
  );
}
