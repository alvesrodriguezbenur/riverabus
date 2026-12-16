"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CATEGORY_META,
  CitizenStopReport,
  MAP_PRESETS,
  RIVERA_ROUTES,
  RIVERA_STOPS,
  TRACKING_SOURCE_META,
  TransitCategory,
  TransitStop,
} from "@/data/riveraTransitData";
import {
  ActiveBus,
  getSimulatedActiveBuses,
  getStopArrivals,
} from "@/lib/hybridTracker";
import {
  loadLocalStopReports,
  syncPendingStopReports,
} from "@/lib/supabase";
import { RiveraMap } from "@/components/RiveraMap";
import { StopDetailCard } from "@/components/StopDetailCard";
import { BusDetailCard } from "@/components/BusDetailCard";
import { ReportStopModal } from "@/components/ReportStopModal";
import {
  Bus,
  ChevronDown,
  ChevronUp,
  Compass,
  Globe,
  Map as MapIcon,
  MapPin,
  MapPinPlus,
  Radio,
  Search,
  Umbrella,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

type FilterOption =
  | "todos"
  | "urbano"
  | "rural_interior"
  | "interdepartamental";

export default function RiveraBusPage() {
  const [lang, setLang] = useState<"es" | "pt">("es");
  const [isOnline, setIsOnline] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<FilterOption>("todos");
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);
  const [activePreset, setActivePreset] = useState<"ciudad" | "departamento">(
    "ciudad"
  );
  const [viewTarget, setViewTarget] = useState<{
    center: [number, number];
    zoom: number;
    nonce: number;
  } | null>(null);

  const [citizenReports, setCitizenReports] = useState<CitizenStopReport[]>([]);
  const [activeBuses, setActiveBuses] = useState<ActiveBus[]>(() =>
    getSimulatedActiveBuses(Date.now())
  );

  // Monitor online/offline status & load local citizen stops
  useEffect(() => {
    setIsOnline(navigator.onLine);
    setCitizenReports(loadLocalStopReports());

    const handleOnline = () => {
      setIsOnline(true);
      syncPendingStopReports().then((count) => {
        if (count > 0) {
          setCitizenReports(loadLocalStopReports());
        }
      });
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Update simulated hybrid bus positions every 2.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveBuses(getSimulatedActiveBuses(Date.now()));
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  // Combine official stops with citizen-mapped stops
  const allStops: TransitStop[] = useMemo(() => {
    const mappedCitizen: TransitStop[] = citizenReports.map((r) => ({
      id: r.id,
      name: r.name,
      locality: r.locality,
      zone: r.category === "rural_interior" ? "interior" : "ciudad",
      lat: r.lat,
      lng: r.lng,
      categories: [r.category],
      hasShelter: r.hasShelter,
      landmarks: r.notes || "Parada relevada por la comunidad",
      isCitizenReported: true,
    }));
    return [...mappedCitizen, ...RIVERA_STOPS];
  }, [citizenReports]);

  // Filter helper
  const matchesFilter = (cat: TransitCategory) => {
    if (categoryFilter === "todos") return true;
    if (categoryFilter === "urbano") {
      return cat === "urbano" || cat === "suburbano";
    }
    return cat === categoryFilter;
  };

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RIVERA_ROUTES.filter((r) => {
      if (!matchesFilter(r.category)) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.operator.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  const filteredStops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStops.filter((s) => {
      const hasMatchingCat = s.categories.some((c) => matchesFilter(c));
      if (!hasMatchingCat) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.locality.toLowerCase().includes(q) ||
        (s.landmarks?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allStops, categoryFilter, searchQuery]);

  const filteredBuses = useMemo(() => {
    const routeIds = new Set(filteredRoutes.map((r) => r.id));
    return activeBuses.filter((b) => routeIds.has(b.routeId));
  }, [activeBuses, filteredRoutes]);

  const selectedStop = useMemo(
    () => allStops.find((s) => s.id === selectedStopId) ?? null,
    [allStops, selectedStopId]
  );

  const selectedBus = useMemo(
    () => activeBuses.find((b) => b.id === selectedBusId) ?? null,
    [activeBuses, selectedBusId]
  );

  const selectedStopArrivals = useMemo(() => {
    if (!selectedStop) return [];
    return getStopArrivals(selectedStop.id, activeBuses);
  }, [selectedStop, activeBuses]);

  const handleCameraPreset = (preset: "ciudad" | "departamento") => {
    setActivePreset(preset);
    const p = MAP_PRESETS[preset];
    setViewTarget({ center: p.center, zoom: p.zoom, nonce: Date.now() });
  };

  const handleSelectStop = (stopId: string) => {
    const found = allStops.find((s) => s.id === stopId);
    setSelectedBusId(null);
    setSelectedStopId(stopId);
    setMobileSheetExpanded(true);
    if (found) {
      setViewTarget({
        center: [found.lng, found.lat],
        zoom: found.zone === "ciudad" ? 14.5 : 11.5,
        nonce: Date.now(),
      });
    }
  };

  const handleSelectBus = (busId: string) => {
    const found = activeBuses.find((b) => b.id === busId);
    setSelectedStopId(null);
    setSelectedBusId(busId);
    setMobileSheetExpanded(true);
    if (found) {
      setViewTarget({
        center: [found.lng, found.lat],
        zoom: found.category === "urbano" || found.category === "suburbano" ? 14 : 10.5,
        nonce: Date.now(),
      });
    }
  };

  const handleStopReported = (report: CitizenStopReport) => {
    setCitizenReports((prev) => [report, ...prev]);
    setSelectedBusId(null);
    setSelectedStopId(report.id);
    setViewTarget({
      center: [report.lng, report.lat],
      zoom: 14.5,
      nonce: Date.now(),
    });
  };

  const pendingOfflineCount = citizenReports.filter((r) => !r.synced).length;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-100">
      {/* Fullscreen Interactive Map */}
      <div className="absolute inset-0 z-0">
        <RiveraMap
          stops={filteredStops}
          routes={filteredRoutes}
          buses={filteredBuses}
          selectedStopId={selectedStopId}
          selectedBusId={selectedBusId}
          viewTarget={viewTarget}
          onSelectStop={handleSelectStop}
          onSelectBus={handleSelectBus}
        />
      </div>

      {/* Top Floating Brand & Status Bar */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 md:left-[412px]">
        {/* Left: Brand Badge + Connection Indicator */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-900/90 backdrop-blur-md text-white shadow-lg border border-white/10">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center shadow-inner">
              <Bus className="w-4 h-4 text-white" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-sm tracking-tight">
                Rivera<span className="text-emerald-400">Bus</span>
              </span>
              <span className="block text-[10px] text-slate-300 font-medium">
                Rivera, Uruguay
              </span>
            </div>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold shadow-md backdrop-blur-md border ${
              isOnline
                ? "bg-white/92 text-emerald-700 border-emerald-200"
                : "bg-amber-500 text-white border-amber-600"
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {lang === "es" ? "En línea" : "Online"}
                </span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5" />
                <span>{lang === "es" ? "Modo Offline" : "Modo Offline"}</span>
              </>
            )}
          </div>
        </div>

        {/* Right: Quick Map View Toggle + Language + Citizen Map CTA */}
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Quick View Presets (desktop) */}
          <div className="hidden lg:flex items-center bg-white/92 backdrop-blur-md p-1 rounded-2xl shadow-md border border-slate-200">
            <button
              type="button"
              onClick={() => handleCameraPreset("ciudad")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activePreset === "ciudad"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              {lang === "es"
                ? MAP_PRESETS.ciudad.labelEs
                : MAP_PRESETS.ciudad.labelPt}
            </button>
            <button
              type="button"
              onClick={() => handleCameraPreset("departamento")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activePreset === "departamento"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              {lang === "es"
                ? MAP_PRESETS.departamento.labelEs
                : MAP_PRESETS.departamento.labelPt}
            </button>
          </div>

          {/* Bilingual ES/PT Toggle (Rivera-Livramento border reality) */}
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "es" ? "pt" : "es"))}
            title="Cambiar idioma Español / Português"
            className="flex items-center gap-1 px-2.5 py-2 rounded-2xl bg-white/92 backdrop-blur-md text-slate-700 hover:text-blue-700 border border-slate-200 shadow-md text-xs font-bold"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            {lang.toUpperCase()}
          </button>

          {/* Citizen Stop Mapping Button */}
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg transition-colors"
          >
            <MapPinPlus className="w-4 h-4" />
            <span className="hidden sm:inline">
              {lang === "es" ? "Mapear parada" : "Mapear parada"}
            </span>
          </button>
        </div>
      </header>

      {/* Signal Legend Pill (Desktop Bottom-Center) */}
      <div className="hidden md:flex fixed bottom-4 left-[416px] z-10 items-center gap-3 px-3.5 py-2 rounded-2xl bg-white/90 backdrop-blur-md border border-slate-200 shadow-md text-[11px] font-semibold text-slate-700">
        {(
          [
            "gps_oficial",
            "app_chofer",
            "crowdsourcing",
            "estimado_horario",
          ] as const
        ).map((key) => {
          const meta = TRACKING_SOURCE_META[key];
          return (
            <span key={key} className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${meta.dotColor}`} />
              {lang === "es" ? meta.labelEs : meta.labelPt}
            </span>
          );
        })}
      </div>

      {/* Responsive Sidebar (Desktop) / Bottom Sheet (Mobile) */}
      <aside
        className={`fixed z-20 bg-white/96 backdrop-blur-md shadow-2xl border-slate-200 flex flex-col transition-all duration-300
          bottom-0 left-0 right-0 rounded-t-3xl border-t
          md:top-3 md:left-3 md:bottom-3 md:right-auto md:w-[392px] md:rounded-3xl md:border
          ${mobileSheetExpanded ? "h-[60vh] md:h-auto" : "h-[144px] md:h-auto"}
        `}
      >
        {/* Mobile Drag / Expand Handle */}
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((v) => !v)}
          className="md:hidden w-full py-2 flex flex-col items-center justify-center text-slate-400"
          aria-label="Expandir o contraer panel"
        >
          <span className="w-10 h-1.5 rounded-full bg-slate-300 mb-1" />
          <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
            {mobileSheetExpanded ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                {lang === "es" ? "Ver más mapa" : "Ver mais mapa"}
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                {lang === "es"
                  ? "Ver paradas y horarios"
                  : "Ver paradas e horários"}
              </>
            )}
          </span>
        </button>

        <div className="px-4 pb-4 pt-1 md:pt-4 flex-1 flex flex-col min-h-0">
          {/* Context View: Stop Detail OR Bus Detail OR Search & List */}
          {selectedStop ? (
            <StopDetailCard
              stop={selectedStop}
              arrivals={selectedStopArrivals}
              lang={lang}
              onBack={() => setSelectedStopId(null)}
              onSelectBus={handleSelectBus}
            />
          ) : selectedBus ? (
            <BusDetailCard
              bus={selectedBus}
              lang={lang}
              onBack={() => setSelectedBusId(null)}
              onSelectNextStop={handleSelectStop}
            />
          ) : (
            <div className="flex flex-col h-full min-h-0">
              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === "es"
                      ? "Buscar parada, barrio, localidad o línea..."
                      : "Buscar parada, bairro, localidade ou linha..."
                  }
                  className="w-full pl-10 pr-9 py-2.5 text-sm rounded-2xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Quick Camera Buttons (Mobile & Tablet) */}
              <div className="grid grid-cols-2 gap-1.5 mt-2.5 lg:hidden">
                <button
                  type="button"
                  onClick={() => handleCameraPreset("ciudad")}
                  className={`py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                    activePreset === "ciudad"
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  {lang === "es" ? "Ciudad de Rivera" : "Cidade de Rivera"}
                </button>
                <button
                  type="button"
                  onClick={() => handleCameraPreset("departamento")}
                  className={`py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                    activePreset === "departamento"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  {lang === "es" ? "Interior Profundo" : "Interior Profundo"}
                </button>
              </div>

              {/* Category Filters */}
              <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto pb-1">
                {(
                  [
                    {
                      id: "todos",
                      es: "Todos",
                      pt: "Todos",
                    },
                    {
                      id: "urbano",
                      es: "Urbano",
                      pt: "Urbano",
                    },
                    {
                      id: "rural_interior",
                      es: "Interior Profundo",
                      pt: "Interior",
                    },
                    {
                      id: "interdepartamental",
                      es: "Interdep.",
                      pt: "Interdep.",
                    },
                  ] as const
                ).map((tab) => {
                  const active = categoryFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(tab.id);
                        if (tab.id === "rural_interior") {
                          handleCameraPreset("departamento");
                        } else if (tab.id === "urbano") {
                          handleCameraPreset("ciudad");
                        }
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        active
                          ? "bg-slate-900 text-white shadow-sm"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {lang === "es" ? tab.es : tab.pt}
                    </button>
                  );
                })}
              </div>

              {/* Offline Queue Notice if any */}
              {pendingOfflineCount > 0 && (
                <div className="mt-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800 flex items-center justify-between">
                  <span>
                    {pendingOfflineCount}{" "}
                    {lang === "es"
                      ? "parada(s) guardada(s) localmente"
                      : "parada(s) salva(s) localmente"}
                  </span>
                  <span className="text-amber-600">Offline-First</span>
                </div>
              )}

              {/* Scrollable Stops & Active Buses List */}
              <div className="mt-3 flex-1 overflow-y-auto custom-scroll space-y-4 pr-0.5">
                {/* Active Buses Summary */}
                <section>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-emerald-600" />
                      {lang === "es"
                        ? "Ómnibus en circulación"
                        : "Ônibus em circulação"}
                    </h2>
                    <span className="text-xs font-bold text-slate-500">
                      {filteredBuses.length}
                    </span>
                  </div>

                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {filteredBuses.map((bus) => {
                      const src = TRACKING_SOURCE_META[bus.trackingSource];
                      return (
                        <button
                          key={bus.id}
                          type="button"
                          onClick={() => handleSelectBus(bus.id)}
                          className="shrink-0 w-44 text-left p-2.5 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 transition-all shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="px-2 py-0.5 rounded-md text-[11px] font-extrabold text-white"
                              style={{ backgroundColor: bus.color }}
                            >
                              {bus.routeCode}
                            </span>
                            <span
                              className={`w-2.5 h-2.5 rounded-full ${src.dotColor} ${
                                src.isLive ? "animate-pulse" : ""
                              }`}
                              title={src.labelEs}
                            />
                          </div>
                          <p className="text-xs font-bold text-slate-900 truncate mt-1.5">
                            {bus.destination}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {lang === "es" ? "Próx:" : "Próx:"}{" "}
                            {bus.nextStopName}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Stops Directory */}
                <section>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-blue-600" />
                      {lang === "es"
                        ? "Paradas y localidades"
                        : "Paradas e localidades"}
                    </h2>
                    <span className="text-xs font-bold text-slate-500">
                      {filteredStops.length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {filteredStops.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-6">
                        {lang === "es"
                          ? "No encontramos paradas con esa búsqueda."
                          : "Nenhuma parada encontrada para essa busca."}
                      </p>
                    ) : (
                      filteredStops.map((stop) => (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => handleSelectStop(stop.id)}
                          className="w-full text-left p-3 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30 transition-all flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                  stop.isCitizenReported
                                    ? "bg-amber-500"
                                    : stop.zone === "interior"
                                    ? "bg-emerald-600"
                                    : "bg-blue-600"
                                }`}
                              />
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {stop.name}
                              </p>
                            </div>
                            <p className="text-xs text-slate-500 truncate mt-0.5 pl-4">
                              {stop.locality}
                            </p>
                            <div className="flex flex-wrap items-center gap-1 mt-1.5 pl-4">
                              {stop.categories.slice(0, 3).map((cat) => (
                                <span
                                  key={cat}
                                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${CATEGORY_META[cat].badgeBg} ${CATEGORY_META[cat].badgeText}`}
                                >
                                  {CATEGORY_META[cat].shortEs}
                                </span>
                              ))}
                              {stop.hasShelter && (
                                <span
                                  className="text-teal-600"
                                  title="Con refugio / techo"
                                >
                                  <Umbrella className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-bold text-blue-600 self-center">
                            {lang === "es" ? "Horarios →" : "Horários →"}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Citizen Stop Mapping Modal */}
      <ReportStopModal
        isOpen={isReportModalOpen}
        lang={lang}
        onClose={() => setIsReportModalOpen(false)}
        onStopReported={handleStopReported}
      />
    </main>
  );
}
