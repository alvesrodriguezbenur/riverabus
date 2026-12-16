"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORY_META,
  CitizenStopReport,
  TransitCategory,
} from "@/data/riveraTransitData";
import {
  getSupabaseClient,
  isSupabaseConfigured,
  loadLocalStopReports,
  syncPendingStopReports,
} from "@/lib/supabase";
import {
  AlertTriangle,
  ArrowLeft,
  Bus,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  Filter,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Umbrella,
  XCircle,
} from "lucide-react";

type ModerationStatus = "pendiente" | "aprobada" | "rechazada";
type FilterStatus = "todas" | ModerationStatus;
type ReportOrigin = "local" | "supabase" | "ejemplo";

interface ModeratedStopReport {
  id: string;
  name: string;
  locality: string;
  category: TransitCategory;
  lat: number;
  lng: number;
  hasShelter: boolean;
  suggestedLines: string[];
  notes?: string;
  createdAt: string;
  synced: boolean;
  origin: ReportOrigin;
  status: ModerationStatus;
}

const MODERATION_STORAGE_KEY = "riverabus_stop_moderation_v1";

/**
 * 3 realistic sample citizen reports from Rivera's interior profundo & urban periphery
 * so the moderation panel is immediately actionable on first load.
 */
const SAMPLE_RIVERA_REPORTS: ModeratedStopReport[] = [
  {
    id: "sample-empalme-ruta27",
    name: "Empalme Ruta 27 y Camino Amarillo",
    locality: "Paso Ataques / Ruta 27",
    category: "rural_interior",
    lat: -31.1124,
    lng: -55.3489,
    hasShelter: false,
    suggestedLines: [
      "Rivera – Vichadero (Ruta 27)",
      "Rivera – Moirones (Jota Turismo)",
    ],
    notes:
      "Punto de ascenso muy usado por trabajadores forestales y estudiantes. Sin resguardo; conviene instalar garita y señalización reflectiva.",
    createdAt: "2026-03-14T10:25:00.000Z",
    synced: true,
    origin: "ejemplo",
    status: "pendiente",
  },
  {
    id: "sample-barrio-bisio",
    name: "Entrada Barrio Bisio",
    locality: "Barrio Bisio, Rivera",
    category: "urbano",
    lat: -30.92845,
    lng: -55.5241,
    hasShelter: true,
    suggestedLines: ["Línea 3 – Bisio / Centro", "Línea 6 – Santa Isabel"],
    notes:
      "Refugio de hormigón en buen estado frente al almacén de la esquina. Vecinos solicitan horario impreso y rebaje de cordón.",
    createdAt: "2026-03-15T14:10:00.000Z",
    synced: true,
    origin: "ejemplo",
    status: "pendiente",
  },
  {
    id: "sample-escuela-lapuente",
    name: "Parada Escuela Rural Lapuente",
    locality: "Lapuente (Interior Profundo)",
    category: "rural_interior",
    lat: -31.3852,
    lng: -55.0214,
    hasShelter: true,
    suggestedLines: [
      "Rivera – Lapuente – Vichadero",
      "Transporte Escolar Rural",
    ],
    notes:
      "Frente a la Escuela Rural de Lapuente. Techo metálico instalado por comisión de vecinos; parada clave los lunes, miércoles y viernes.",
    createdAt: "2026-03-12T08:40:00.000Z",
    synced: true,
    origin: "ejemplo",
    status: "aprobada",
  },
];

const STATUS_META: Record<
  ModerationStatus,
  {
    label: string;
    pillClass: string;
    dotClass: string;
  }
> = {
  pendiente: {
    label: "Pendiente",
    pillClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
  },
  aprobada: {
    label: "Aprobada",
    pillClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  rechazada: {
    label: "Rechazada",
    pillClass: "bg-rose-50 text-rose-800 border-rose-200",
    dotClass: "bg-rose-500",
  },
};

function loadSavedStatuses(): Record<string, ModerationStatus> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(MODERATION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function persistSavedStatuses(map: Record<string, ModerationStatus>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MODERATION_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Extracts suggested lines heuristically from citizen notes or category
 * when the offline report did not include an explicit `suggestedLines` field.
 */
function inferSuggestedLines(
  category: TransitCategory,
  notes?: string,
  explicitLines?: string[] | string | null
): string[] {
  if (Array.isArray(explicitLines) && explicitLines.length > 0) {
    return explicitLines.filter(Boolean);
  }
  if (typeof explicitLines === "string" && explicitLines.trim()) {
    return explicitLines
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (notes) {
    const matches = notes.match(
      /(?:L[ií]nea\s*\d+[^\.,;]*|Ruta\s*\d+[^\.,;]*|Jota Turismo|Turil|Agencia Central|CORA|COIT)/gi
    );
    if (matches && matches.length > 0) {
      return Array.from(new Set(matches.map((m) => m.trim())));
    }
  }
  switch (category) {
    case "urbano":
      return ["Red Urbana Rivera (a asignar)"];
    case "suburbano":
      return ["Corredor Frontera Rivera–Livramento"];
    case "rural_interior":
      return ["Línea Interior Profundo (a verificar)"];
    case "interdepartamental":
      return ["Interdepartamental Ruta 5 / 27"];
  }
}

/**
 * Basic QA check: verifies coordinates fall inside Rivera department bounding box.
 */
function isWithinRiveraDepartment(lat: number, lng: number): boolean {
  return lat >= -32.25 && lat <= -30.7 && lng >= -56.25 && lng <= -54.25;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-UY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function mapLocalReport(
  r: CitizenStopReport,
  savedStatuses: Record<string, ModerationStatus>
): ModeratedStopReport {
  return {
    id: r.id,
    name: r.name,
    locality: r.locality,
    category: r.category,
    lat: r.lat,
    lng: r.lng,
    hasShelter: r.hasShelter,
    suggestedLines: inferSuggestedLines(r.category, r.notes),
    notes: r.notes,
    createdAt: r.createdAt,
    synced: r.synced,
    origin: "local",
    status: savedStatuses[r.id] ?? "pendiente",
  };
}

export default function AdminParadasPage() {
  const [reports, setReports] = useState<ModeratedStopReport[]>([]);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("todas");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [supabaseConnected, setSupabaseConnected] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3200);
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const savedStatuses = loadSavedStatuses();

    // 1. Local queue reports (created via ReportStopModal offline or online)
    const localReports = loadLocalStopReports().map((r) =>
      mapLocalReport(r, savedStatuses)
    );

    // 2. Remote Supabase reports (if configured)
    const remoteReports: ModeratedStopReport[] = [];
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from("citizen_stop_reports")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100);

        if (!error && Array.isArray(data)) {
          setSupabaseConnected(true);
          for (const row of data) {
            const id = String(row.id ?? `supa-${row.created_at ?? Math.random()}`);
            const category = (
              ["urbano", "suburbano", "rural_interior", "interdepartamental"].includes(
                row.category
              )
                ? row.category
                : "urbano"
            ) as TransitCategory;
            const rawStatus = row.status as ModerationStatus | undefined;
            const status: ModerationStatus =
              savedStatuses[id] ??
              (rawStatus === "aprobada" ||
              rawStatus === "rechazada" ||
              rawStatus === "pendiente"
                ? rawStatus
                : "pendiente");

            remoteReports.push({
              id,
              name: String(row.name ?? row.stop_name ?? "Parada sin nombre"),
              locality: String(row.locality ?? "Rivera"),
              category,
              lat: Number(row.lat ?? -30.9053),
              lng: Number(row.lng ?? -55.5508),
              hasShelter: Boolean(row.has_shelter),
              suggestedLines: inferSuggestedLines(
                category,
                row.notes ?? undefined,
                row.lines_hint ?? row.suggested_lines ?? null
              ),
              notes: row.notes ? String(row.notes) : undefined,
              createdAt: String(row.created_at ?? new Date().toISOString()),
              synced: true,
              origin: "supabase",
              status,
            });
          }
        }
      } catch {
        setSupabaseConnected(false);
      }
    }

    // 3. Built-in realistic Rivera interior profundo samples
    const samples: ModeratedStopReport[] = SAMPLE_RIVERA_REPORTS.map((s) => ({
      ...s,
      status: savedStatuses[s.id] ?? s.status,
    }));

    // Merge deduplicating by id (and by identical name + rounded coordinates)
    const seenIds = new Set<string>();
    const seenGeoKeys = new Set<string>();
    const merged: ModeratedStopReport[] = [];

    for (const item of [...localReports, ...remoteReports, ...samples]) {
      const geoKey = `${item.name.toLowerCase().trim()}|${item.lat.toFixed(4)}|${item.lng.toFixed(4)}`;
      if (seenIds.has(item.id) || seenGeoKeys.has(geoKey)) continue;
      seenIds.add(item.id);
      seenGeoKeys.add(geoKey);
      merged.push(item);
    }

    merged.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    setReports(merged);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleUpdateStatus = async (
    report: ModeratedStopReport,
    newStatus: ModerationStatus
  ) => {
    setReports((prev) =>
      prev.map((item) =>
        item.id === report.id ? { ...item, status: newStatus } : item
      )
    );

    const savedStatuses = loadSavedStatuses();
    savedStatuses[report.id] = newStatus;
    persistSavedStatuses(savedStatuses);

    // Best-effort sync of moderation status to Supabase if remote record
    if (report.origin === "supabase") {
      const client = getSupabaseClient();
      if (client) {
        try {
          await client
            .from("citizen_stop_reports")
            .update({ status: newStatus })
            .eq("id", report.id);
        } catch {
          // Local status remains persisted even if Supabase lacks status column or offline
        }
      }
    }

    const actionLabel =
      newStatus === "aprobada"
        ? `Parada "${report.name}" aprobada y lista para GeoJSON.`
        : newStatus === "rechazada"
        ? `Parada "${report.name}" marcada como rechazada.`
        : `Parada "${report.name}" devuelta a pendiente.`;
    showToast(actionLabel);
  };

  const handleSyncOfflineQueue = async () => {
    setSyncing(true);
    const syncedCount = await syncPendingStopReports();
    await loadReports();
    setSyncing(false);
    if (syncedCount > 0) {
      showToast(`Se sincronizaron ${syncedCount} reporte(s) con Supabase.`);
    } else if (!isSupabaseConfigured) {
      showToast(
        "Modo local activo: los reportes se conservan en el navegador."
      );
    } else {
      showToast("No había reportes pendientes de sincronización.");
    }
  };

  const approvedReports = useMemo(
    () => reports.filter((r) => r.status === "aprobada"),
    [reports]
  );

  const counts = useMemo(() => {
    return {
      todas: reports.length,
      pendiente: reports.filter((r) => r.status === "pendiente").length,
      aprobada: approvedReports.length,
      rechazada: reports.filter((r) => r.status === "rechazada").length,
    };
  }, [reports, approvedReports.length]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (filterStatus !== "todas" && r.status !== filterStatus) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.locality.toLowerCase().includes(q) ||
        (r.notes ?? "").toLowerCase().includes(q) ||
        r.suggestedLines.some((line) => line.toLowerCase().includes(q))
      );
    });
  }, [reports, filterStatus, searchQuery]);

  const handleExportGeoJSON = () => {
    if (approvedReports.length === 0) {
      showToast("No hay paradas aprobadas para exportar todavía.");
      return;
    }

    const featureCollection = {
      type: "FeatureCollection" as const,
      name: "riverabus_paradas_aprobadas",
      generated_at: new Date().toISOString(),
      crs: {
        type: "name",
        properties: {
          name: "urn:ogc:def:crs:OGC:1.3:CRS84",
        },
      },
      features: approvedReports.map((stop) => ({
        type: "Feature" as const,
        id: stop.id,
        geometry: {
          type: "Point" as const,
          // RFC 7946 GeoJSON order: [longitude, latitude]
          coordinates: [stop.lng, stop.lat],
        },
        properties: {
          id: stop.id,
          name: stop.name,
          locality: stop.locality,
          category: stop.category,
          category_label: CATEGORY_META[stop.category].labelEs,
          has_shelter: stop.hasShelter,
          shelter: stop.hasShelter ? "yes" : "no",
          highway: "bus_stop",
          public_transport: "platform",
          suggested_lines: stop.suggestedLines,
          notes: stop.notes ?? "",
          status: stop.status,
          origin: stop.origin,
          created_at: stop.createdAt,
        },
      })),
    };

    const blob = new Blob([JSON.stringify(featureCollection, null, 2)], {
      type: "application/geo+json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.download = `riverabus-paradas-aprobadas-${dateStamp}.geojson`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(
      `GeoJSON descargado con ${approvedReports.length} parada(s) aprobada(s).`
    );
  };

  return (
    <div className="h-dvh overflow-y-auto custom-scroll bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-semibold transition-colors shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al mapa
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
                  Moderación de Paradas Ciudadanas
                </h1>
              </div>
              <p className="text-xs text-slate-500">
                Relevamiento de campo • RiveraBus (PostGIS / QGIS / OSM)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                supabaseConnected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              }`}
            >
              {supabaseConnected ? (
                <>
                  <Cloud className="w-3.5 h-3.5" />
                  Supabase conectado
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5" />
                  Cola local offline
                </>
              )}
            </span>

            <button
              type="button"
              onClick={handleSyncOfflineQueue}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-xs sm:text-sm font-semibold transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`}
              />
              Sincronizar
            </button>

            <button
              type="button"
              onClick={handleExportGeoJSON}
              disabled={approvedReports.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              Exportar GeoJSON ({approvedReports.length})
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Toast feedback */}
        {toast && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-lg"
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-slate-300 hover:text-white text-xs font-bold"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* KPI Summary Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">
              Total relevadas
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {counts.todas}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Local + nube + interior profundo
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-amber-700">
              Pendientes de revisión
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">
              {counts.pendiente}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Esperando validación de campo
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-emerald-700">
              Paradas aprobadas
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600">
              {counts.aprobada}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Listas para exportar a GeoJSON
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-rose-700">Rechazadas</p>
            <p className="mt-1 text-2xl font-extrabold text-rose-600">
              {counts.rechazada}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Duplicadas o fuera de ruta
            </p>
          </div>
        </section>

        {/* Filters & Search */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              Estado:
            </span>
            {(
              [
                { id: "todas", label: "Todas" },
                { id: "pendiente", label: "Pendiente" },
                { id: "aprobada", label: "Aprobada" },
                { id: "rechazada", label: "Rechazada" },
              ] as { id: FilterStatus; label: string }[]
            ).map((tab) => {
              const active = filterStatus === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors border ${
                    active
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}{" "}
                  <span
                    className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/80 text-slate-700"
                    }`}
                  >
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar parada, localidad o línea..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </section>

        {/* Reports List */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            Cargando reportes ciudadanos...
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <MapPin className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">
              No hay paradas en esta vista
            </p>
            <p className="text-xs text-slate-500">
              Probá cambiando el filtro de estado o limpiando la búsqueda.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-4 pb-8">
            {filteredReports.map((report) => {
              const catMeta = CATEGORY_META[report.category];
              const statusMeta = STATUS_META[report.status];
              const coordsValid = isWithinRiveraDepartment(
                report.lat,
                report.lng
              );
              const osmUrl = `https://www.openstreetmap.org/?mlat=${report.lat}&mlon=${report.lng}#map=16/${report.lat}/${report.lng}`;

              return (
                <article
                  key={report.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-slate-300 transition-colors overflow-hidden"
                >
                  <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    {/* Left info */}
                    <div className="space-y-3 flex-1 min-w-0">
                      {/* Badges row */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusMeta.pillClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                          />
                          {statusMeta.label}
                        </span>

                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${catMeta.badgeBg} ${catMeta.badgeText}`}
                        >
                          {catMeta.labelEs}
                        </span>

                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                          {report.origin === "local"
                            ? report.synced
                              ? "Reporte local (sincronizado)"
                              : "Cola offline local"
                            : report.origin === "supabase"
                            ? "Supabase"
                            : "Ejemplo interior Rivera"}
                        </span>

                        {!coordsValid && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                            <AlertTriangle className="w-3 h-3" />
                            Coordenadas fuera de Rivera
                          </span>
                        )}
                      </div>

                      {/* Title & locality */}
                      <div>
                        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                          {report.name}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                            {report.locality}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-xs bg-slate-100 px-2 py-0.5 rounded-md text-slate-700">
                            {report.lat.toFixed(5)}, {report.lng.toFixed(5)}
                          </span>
                          <a
                            href={osmUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            Ver en OSM
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>

                      {/* Attributes grid */}
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold border ${
                            report.hasShelter
                              ? "bg-teal-50 text-teal-800 border-teal-200"
                              : "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          <Umbrella className="w-3.5 h-3.5" />
                          {report.hasShelter
                            ? "Con refugio / techo"
                            : "Sin refugio / a cielo abierto"}
                        </span>

                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDate(report.createdAt)}
                        </span>
                      </div>

                      {/* Suggested lines */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 mr-1">
                          <Bus className="w-3.5 h-3.5 text-blue-600" />
                          Líneas sugeridas:
                        </span>
                        {report.suggestedLines.map((line) => (
                          <span
                            key={line}
                            className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold"
                          >
                            {line}
                          </span>
                        ))}
                      </div>

                      {/* Notes */}
                      {report.notes && (
                        <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 leading-relaxed">
                          <span className="font-bold text-slate-700">
                            Notas:{" "}
                          </span>
                          {report.notes}
                        </p>
                      )}
                    </div>

                    {/* Right actions */}
                    <div className="flex flex-row lg:flex-col items-stretch gap-2 shrink-0 lg:w-44 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(report, "aprobada")}
                        disabled={report.status === "aprobada"}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-100 disabled:text-emerald-700 disabled:cursor-default text-white text-xs sm:text-sm font-bold transition-colors shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {report.status === "aprobada"
                          ? "Aprobada"
                          : "Aprobar parada"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(report, "rechazada")}
                        disabled={report.status === "rechazada"}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:bg-rose-100/70 disabled:text-rose-400 disabled:cursor-default text-rose-700 text-xs sm:text-sm font-bold transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        {report.status === "rechazada"
                          ? "Rechazada"
                          : "Rechazar"}
                      </button>

                      {report.status !== "pendiente" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateStatus(report, "pendiente")
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 text-xs font-semibold transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Volver a pendiente
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
