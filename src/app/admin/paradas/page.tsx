"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORY_META,
  CitizenStopReport,
  RIVERA_STOPS,
  TransitCategory,
} from "@/data/riveraTransitData";
import {
  batchUpdateStopCoordsInSupabase,
  BulkImportStopInput,
  bulkImportStopsToSupabase,
  checkSupabaseHealth,
  GeocodedCoordMap,
  getSupabaseClient,
  haversineMeters,
  isSupabaseConfigured,
  loadLocalStopReports,
  markLocalStopReportsSynced,
  saveGeocodedStopCoords,
  SupabaseHealthStatus,
  syncPendingStopReports,
} from "@/lib/supabase";
import PinGate from "@/components/PinGate";
import StopQrModal, { StopQrTarget } from "@/components/StopQrModal";
import {
  AlertTriangle,
  ArrowLeft,
  Bus,
  CheckCheck,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Database,
  Download,
  ExternalLink,
  Filter,
  Globe,
  Loader2,
  MapPin,
  QrCode,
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
 * 13 additional official IDR 2026 stops (Plan 110 paradas accesibles + Interior Profundo)
 */
const OFFICIAL_IDR_2026_STOPS: BulkImportStopInput[] = [
  {
    name: "Parada IDR Calle Agraciada",
    locality: "Rivera",
    category: "urbano",
    lat: -30.9036,
    lng: -55.5488,
    hasShelter: true,
    notes: "Fuente: IDR 2026 — Plan 110 paradas accesibles IDR • Zona Intendencia / Centro",
  },
  {
    name: "Parada IDR Calle Ceballos",
    locality: "Rivera",
    category: "urbano",
    lat: -30.9065,
    lng: -55.5522,
    hasShelter: true,
    notes: "Fuente: IDR 2026 — Plan 110 paradas accesibles IDR • Eje Ceballos",
  },
  {
    name: "Parada IDR Detrás del Cementerio",
    locality: "Rivera",
    category: "urbano",
    lat: -30.9102,
    lng: -55.5378,
    hasShelter: true,
    notes: "Fuente: IDR 2026 — Plan 110 paradas accesibles IDR • Zona Cementerio Central",
  },
  {
    name: "Parada IDR Serralta",
    locality: "Rivera",
    category: "urbano",
    lat: -30.9138,
    lng: -55.5472,
    hasShelter: true,
    notes: "Fuente: IDR 2026 — Plan 110 paradas accesibles IDR • Zona Serralta / Pres. Viera",
  },
  {
    name: "Parada IDR Calle Ituzaingó",
    locality: "Rivera",
    category: "urbano",
    lat: -30.9062,
    lng: -55.5448,
    hasShelter: true,
    notes: "Fuente: IDR 2026 — Circuito Hospital – Ituzaingó – Centro",
  },
  {
    name: "Parada Barrio Bisio",
    locality: "Barrio Bisio, Rivera",
    category: "urbano",
    lat: -30.9292,
    lng: -55.5645,
    hasShelter: false,
    notes: "Fuente: IDR 2026 — Acceso Barrio Bisio • Zona Suroeste de Rivera",
  },
  {
    name: "Parada Pueblo Nuevo",
    locality: "Pueblo Nuevo, Rivera",
    category: "urbano",
    lat: -30.8978,
    lng: -55.5575,
    hasShelter: false,
    notes: "Fuente: IDR 2026 — Barrio Pueblo Nuevo • Zona Norte/Oeste",
  },
  {
    name: "Parada Cerrillada",
    locality: "Cerrillada",
    category: "rural_interior",
    lat: -31.085,
    lng: -55.075,
    hasShelter: false,
    notes: "Fuente: IDR 2026 — Localidad Cerrillada • Línea rural Jota Turismo (06:00 / 16:00)",
  },
  {
    name: "Parada Curticeiras (Ruta 5)",
    locality: "Curticeiras",
    category: "rural_interior",
    lat: -31.045,
    lng: -55.573,
    hasShelter: true,
    notes: "Fuente: IDR 2026 — Localidad Curticeiras • Ruta 5 km 484",
  },
  {
    name: "Empalme Amarillo (Ruta 27)",
    locality: "Amarillo",
    category: "rural_interior",
    lat: -31.285,
    lng: -55.268,
    hasShelter: false,
    notes: "Fuente: IDR 2026 — Paraje Amarillo • Ruta 27 y acceso a La Caillava / Las Flores",
  },
  {
    name: "Parada Moirones",
    locality: "Moirones",
    category: "rural_interior",
    lat: -31.395,
    lng: -54.925,
    hasShelter: false,
    notes: "Fuente: IDR 2026 — Localidad Moirones • Interior Profundo (Zona Ruta 27/44)",
  },
  {
    name: "Parada Cerros de la Calera",
    locality: "Cerros de la Calera",
    category: "rural_interior",
    lat: -31.595,
    lng: -55.345,
    hasShelter: false,
    notes: "Fuente: IDR 2026 — Localidad Cerros de la Calera • Zona Minas de Corrales",
  },
  {
    name: "Parada Paso Hospital",
    locality: "Paso Hospital",
    category: "rural_interior",
    lat: -31.695,
    lng: -54.565,
    hasShelter: false,
    notes: "Fuente: IDR 2026 — Localidad Paso Hospital • Límite departamental / Ruta 6",
  },
];

interface OverpassNodeElement {
  type?: string;
  id: number;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;
}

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
  const [importingOsm, setImportingOsm] = useState(false);
  const [importingIdr, setImportingIdr] = useState(false);
  const [geocodingMicro, setGeocodingMicro] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    type: "success" | "info" | "error";
    message: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [health, setHealth] = useState<SupabaseHealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [qrStop, setQrStop] = useState<StopQrTarget | null>(null);
  const [selectedOfficialStopId, setSelectedOfficialStopId] = useState<string>(
    RIVERA_STOPS[0]?.id ?? ""
  );

  const featuredOfficialStops = useMemo(() => {
    const featuredIds = [
      "ceballos-sarandi-r9181",
      "agraciada-brasil-r9227",
      "ituzaingo-f-sanchez-r9230",
      "f-serralta-g-dutra-r9367",
      "a-saravia-g-perez-r9146",
      "a-lussich-c-m-damborearena-r9325",
    ];
    const matched = featuredIds
      .map((id) => RIVERA_STOPS.find((s) => s.id === id))
      .filter((s): s is (typeof RIVERA_STOPS)[number] => Boolean(s));
    return matched.length > 0 ? matched : RIVERA_STOPS.slice(0, 6);
  }, []);

  const openOfficialStopQr = useCallback((stopId: string) => {
    const found = RIVERA_STOPS.find((s) => s.id === stopId);
    if (!found) return;
    setQrStop({
      id: found.id,
      name: found.name,
      locality: found.locality,
      category: found.categories[0] ?? "urbano",
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 4500);
  }, []);

  const refreshHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const status = await checkSupabaseHealth();
      setHealth(status);
      setSupabaseConnected(status.connected);
      return status;
    } finally {
      setCheckingHealth(false);
    }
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
          .limit(500);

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
    void loadReports();
    void refreshHealth();
  }, [loadReports, refreshHealth]);

  const handleTestSupabase = async () => {
    const status = await refreshHealth();
    if (status.connected) {
      showToast(
        `✓ Supabase conectado (${status.projectHost}): ${status.counts.stops} stops, ${status.counts.citizenReports} reportes, ${status.counts.liveBuses} buses GPS.`
      );
    } else {
      showToast(
        `Error de Supabase: ${status.error || "No se pudo conectar con Supabase."}`
      );
    }
  };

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

    let remoteError: string | null = null;
    const client = getSupabaseClient();
    const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;

    if (client && isOnline) {
      if (report.origin === "supabase") {
        try {
          const { error } = await client
            .from("citizen_stop_reports")
            .update({ status: newStatus })
            .eq("id", report.id);
          if (error) {
            remoteError = error.message;
          }
        } catch (err) {
          remoteError =
            err instanceof Error ? err.message : "Error de red al actualizar.";
        }
      } else if (report.origin === "local") {
        // Persist local-only stop into Supabase citizen_stop_reports with its new status
        try {
          const { error } = await client.from("citizen_stop_reports").insert({
            name: report.name,
            locality: report.locality || "Rivera",
            category: report.category,
            lat: Number(report.lat.toFixed(6)),
            lng: Number(report.lng.toFixed(6)),
            has_shelter: Boolean(report.hasShelter),
            notes: report.notes ?? null,
            status: newStatus,
          });
          if (!error) {
            markLocalStopReportsSynced([report.id]);
          } else {
            // Fallback if RLS requires initial status='pendiente'
            const { data: insertedRow, error: fallbackErr } = await client
              .from("citizen_stop_reports")
              .insert({
                name: report.name,
                locality: report.locality || "Rivera",
                category: report.category,
                lat: Number(report.lat.toFixed(6)),
                lng: Number(report.lng.toFixed(6)),
                has_shelter: Boolean(report.hasShelter),
                notes: report.notes ?? null,
                status: "pendiente",
              })
              .select("id")
              .single();

            if (!fallbackErr && insertedRow?.id) {
              markLocalStopReportsSynced([report.id]);
              const { error: updErr } = await client
                .from("citizen_stop_reports")
                .update({ status: newStatus })
                .eq("id", insertedRow.id);
              if (updErr) {
                remoteError = updErr.message;
              }
            } else {
              remoteError = fallbackErr?.message ?? error.message;
            }
          }
        } catch (err) {
          remoteError =
            err instanceof Error
              ? err.message
              : "Error de red al subir parada a Supabase.";
        }
      }

      await refreshHealth();
      if (report.origin === "local" && !remoteError) {
        await loadReports();
      }
    }

    const baseLabel =
      newStatus === "aprobada"
        ? `Parada "${report.name}" aprobada y lista para GeoJSON.`
        : newStatus === "rechazada"
        ? `Parada "${report.name}" marcada como rechazada.`
        : `Parada "${report.name}" devuelta a pendiente.`;

    showToast(
      remoteError
        ? `${baseLabel} (Aviso Supabase: ${remoteError})`
        : baseLabel
    );
  };

  const handleSyncOfflineQueue = async () => {
    setSyncing(true);
    const syncResult = await syncPendingStopReports();
    await loadReports();
    await refreshHealth();
    setSyncing(false);

    if (syncResult.syncedCount > 0 && syncResult.failedCount === 0) {
      showToast(
        `✓ Se subieron ${syncResult.syncedCount} reporte(s) pendientes a Supabase.`
      );
    } else if (syncResult.syncedCount > 0 && syncResult.failedCount > 0) {
      showToast(
        `Se subieron ${syncResult.syncedCount} reporte(s), pero fallaron ${syncResult.failedCount}: ${syncResult.lastError ?? "Error desconocido"}`
      );
    } else if (syncResult.failedCount > 0 || syncResult.lastError) {
      showToast(
        `Error al sincronizar con Supabase: ${syncResult.lastError ?? "Revisá conexión o políticas RLS."}`
      );
    } else if (!isSupabaseConfigured) {
      showToast(
        "Modo local activo: faltan variables NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
      );
    } else {
      showToast("✓ Todo sincronizado: no había reportes locales pendientes.");
    }
  };

  const handleImportOpenStreetMap = async () => {
    setImportingOsm(true);
    setImportFeedback(null);

    try {
      const response = await fetch("/api/osm-stops", {
        method: "GET",
        cache: "no-store",
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        elements?: OverpassNodeElement[];
        error?: string;
      };

      if (!response.ok || !payload.ok || !Array.isArray(payload.elements)) {
        const msg =
          payload.error ||
          "No se pudo consultar OpenStreetMap Overpass. Probá nuevamente en unos segundos.";
        setImportFeedback({ type: "error", message: msg });
        showToast(msg);
        return;
      }

      const elements = payload.elements;

      // Limpiar paradas antiguas de OpenStreetMap (ej. Santana do Livramento) en localStorage antes de importar UY-RV
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(
            "riverabus_citizen_stop_reports_v1"
          );
          if (raw) {
            const parsed = JSON.parse(raw) as CitizenStopReport[];
            if (Array.isArray(parsed)) {
              const cleaned = parsed.filter(
                (item) =>
                  !(
                    typeof item?.notes === "string" &&
                    item.notes.includes("Fuente: OpenStreetMap")
                  )
              );
              window.localStorage.setItem(
                "riverabus_citizen_stop_reports_v1",
                JSON.stringify(cleaned)
              );
            }
          }
        } catch {
          // Ignore localStorage read/write errors
        }
      }

      // Build reference list of existing coordinates (official + remaining non-local-OSM reports)
      const existingCoords: { lat: number; lng: number }[] = [
        ...RIVERA_STOPS.map((s) => ({ lat: s.lat, lng: s.lng })),
        ...reports
          .filter(
            (r) =>
              !(
                r.origin === "local" &&
                typeof r.notes === "string" &&
                r.notes.includes("Fuente: OpenStreetMap")
              )
          )
          .map((r) => ({ lat: r.lat, lng: r.lng })),
      ];

      const newStops: BulkImportStopInput[] = [];
      let urbanCount = 0;
      let interiorCount = 0;

      for (const el of elements) {
        if (typeof el.lat !== "number" || typeof el.lon !== "number") continue;
        const lat = el.lat;
        const lng = el.lon;

        const isDuplicate = existingCoords.some(
          (ex) => haversineMeters(ex.lat, ex.lng, lat, lng) < 35
        );
        if (isDuplicate) continue;

        existingCoords.push({ lat, lng });

        const isUrban =
          lat >= -30.96 && lat <= -30.87 && lng >= -55.6 && lng <= -55.5;
        const category: TransitCategory = isUrban ? "urbano" : "rural_interior";
        if (isUrban) {
          urbanCount += 1;
        } else {
          interiorCount += 1;
        }

        const tags = el.tags ?? {};
        const name =
          tags.name?.trim() ||
          tags["addr:street"]?.trim() ||
          `Parada OSM #${el.id}`;
        const locality =
          tags["addr:city"]?.trim() ||
          tags["is_in"]?.trim() ||
          (isUrban ? "Ciudad de Rivera" : "Interior de Rivera");
        const hasShelter = tags.shelter === "yes";

        const extraDetails = [
          tags.operator ? `Operador: ${tags.operator}` : null,
          tags.network ? `Red: ${tags.network}` : null,
          tags.ref ? `Ref: ${tags.ref}` : null,
          `OSM #${el.id}`,
        ]
          .filter(Boolean)
          .join(" • ");

        newStops.push({
          name,
          locality,
          category,
          lat,
          lng,
          hasShelter,
          notes: `Fuente: OpenStreetMap (Overpass)${extraDetails ? ` • ${extraDetails}` : ""}`,
        });
      }

      if (newStops.length === 0) {
        await loadReports();
        const msg = `✓ Se consultó OpenStreetMap (${elements.length} nodos encontrados): todas las paradas de Rivera ya estaban cargadas en RiveraBus.`;
        setImportFeedback({ type: "info", message: msg });
        showToast(msg);
        return;
      }

      const result = await bulkImportStopsToSupabase(newStops);
      await loadReports();
      await refreshHealth();

      const modeSuffix =
        result.mode === "supabase"
          ? " en Supabase"
          : ` [cola local offline${result.lastError ? `: ${result.lastError}` : ""}]`;
      const summary = `✓ Se importaron ${result.inserted} paradas reales de OpenStreetMap (${urbanCount} urbanas, ${interiorCount} del interior)${modeSuffix}`;
      setImportFeedback({
        type: result.mode === "supabase" ? "success" : "info",
        message: summary,
      });
      showToast(summary);
    } finally {
      setImportingOsm(false);
    }
  };

  const handleImportIdrPack = async () => {
    setImportingIdr(true);
    setImportFeedback(null);

    try {
      const existingCoords: { lat: number; lng: number }[] = [
        ...RIVERA_STOPS.map((s) => ({ lat: s.lat, lng: s.lng })),
        ...reports.map((r) => ({ lat: r.lat, lng: r.lng })),
      ];

      const stopsToImport = OFFICIAL_IDR_2026_STOPS.filter(
        (stop) =>
          !existingCoords.some(
            (ex) => haversineMeters(ex.lat, ex.lng, stop.lat, stop.lng) < 35
          )
      );

      if (stopsToImport.length === 0) {
        const msg =
          "✓ Las 13 paradas oficiales del Pack IDR 2026 ya están cargadas en RiveraBus.";
        setImportFeedback({ type: "info", message: msg });
        showToast(msg);
        return;
      }

      const urbanCount = stopsToImport.filter(
        (s) => s.category === "urbano"
      ).length;
      const interiorCount = stopsToImport.length - urbanCount;

      const result = await bulkImportStopsToSupabase(stopsToImport);
      await loadReports();
      await refreshHealth();

      const modeSuffix =
        result.mode === "supabase"
          ? " en Supabase"
          : ` en cola local offline${result.lastError ? ` (${result.lastError})` : ""}`;
      const summary = `✓ Pack Oficial IDR 2026 cargado: ${result.inserted} paradas nuevas (${urbanCount} urbanas, ${interiorCount} del interior)${modeSuffix}.`;
      setImportFeedback({
        type: result.mode === "supabase" ? "success" : "info",
        message: summary,
      });
      showToast(summary);
    } finally {
      setImportingIdr(false);
    }
  };

  const handleGeocodeMicroStops = async () => {
    setGeocodingMicro(true);
    setImportFeedback(null);

    try {
      const payload = RIVERA_STOPS.map((s) => ({
        id: s.id,
        name: s.name,
        lat: s.lat,
        lng: s.lng,
      }));

      const resp = await fetch("/api/geocode-rivera-stops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stops: payload }),
      });

      const data = (await resp.json()) as {
        ok?: boolean;
        error?: string;
        streetsIndexed?: number;
        stats?: {
          total: number;
          exactCorners: number;
          streetMatches: number;
          snappedToNearestRoad: number;
        };
        results?: { id: string; lat: number; lng: number; quality: string }[];
      };

      if (!resp.ok || !data.ok || !Array.isArray(data.results)) {
        const errMsg =
          data.error ||
          "No se pudo consultar el callejero real de Rivera en este momento. Probá nuevamente en unos segundos.";
        setImportFeedback({ type: "error", message: errMsg });
        showToast(errMsg);
        return;
      }

      // 1. Save immediately to localStorage so the map updates right away on this device
      const coordMap: GeocodedCoordMap = {};
      for (const item of data.results) {
        coordMap[item.id] = { lat: item.lat, lng: item.lng };
      }
      saveGeocodedStopCoords(coordMap);

      // 2. Persist in Supabase `public.stops` so all neighbors see exact street corners
      const supaRes = await batchUpdateStopCoordsInSupabase(
        data.results.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng }))
      );
      await refreshHealth();

      const stats = data.stats ?? {
        total: data.results.length,
        exactCorners: 0,
        streetMatches: 0,
        snappedToNearestRoad: 0,
      };

      const cloudNote = supaRes.error
        ? ` (guardado local; para guardar en Supabase ejecutá 004_geocode_stops_rpc.sql: ${supaRes.error})`
        : ` • ${supaRes.updatedCount} guardadas en Supabase para todos los vecinos`;

      const summary = `✓ ${stats.total} paradas ubicadas en calles reales de Rivera (${stats.exactCorners} esquinas exactas, ${stats.streetMatches} sobre su calle, ${stats.snappedToNearestRoad} ajustadas a calle cercana)${cloudNote}.`;
      setImportFeedback({
        type: supaRes.error ? "info" : "success",
        message: summary,
      });
      showToast(summary);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Error de red al geocodificar las paradas.";
      setImportFeedback({ type: "error", message: msg });
      showToast(msg);
    } finally {
      setGeocodingMicro(false);
    }
  };

  const handleApproveAllPending = async () => {
    const pending = reports.filter((r) => r.status === "pendiente");
    if (pending.length === 0) {
      showToast("No hay paradas pendientes para aprobar.");
      return;
    }

    const savedStatuses = loadSavedStatuses();
    pending.forEach((r) => {
      savedStatuses[r.id] = "aprobada";
    });
    persistSavedStatuses(savedStatuses);

    setReports((prev) =>
      prev.map((item) =>
        item.status === "pendiente" ? { ...item, status: "aprobada" } : item
      )
    );

    const client = getSupabaseClient();
    const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
    let remoteError: string | null = null;
    let syncedLocalCount = 0;

    if (client && isOnline) {
      // 1. Update already-remote pending records
      const remoteIds = pending
        .filter((r) => r.origin === "supabase")
        .map((r) => r.id);
      if (remoteIds.length > 0) {
        try {
          const { error } = await client
            .from("citizen_stop_reports")
            .update({ status: "aprobada" })
            .in("id", remoteIds);
          if (error) {
            remoteError = error.message;
          }
        } catch (err) {
          remoteError =
            err instanceof Error ? err.message : "Error de red en UPDATE.";
        }
      }

      // 2. Insert local-only unsynced pending records into Supabase
      const localUnsynced = pending.filter(
        (r) => r.origin === "local" && !r.synced
      );
      if (localUnsynced.length > 0) {
        const BATCH_SIZE = 50;
        const syncedIds: string[] = [];

        for (let i = 0; i < localUnsynced.length; i += BATCH_SIZE) {
          const slice = localUnsynced.slice(i, i + BATCH_SIZE);
          const payload = slice.map((r) => ({
            name: r.name,
            locality: r.locality || "Rivera",
            category: r.category,
            lat: Number(r.lat.toFixed(6)),
            lng: Number(r.lng.toFixed(6)),
            has_shelter: Boolean(r.hasShelter),
            notes: r.notes ?? null,
            status: "aprobada" as const,
          }));

          try {
            const { error } = await client
              .from("citizen_stop_reports")
              .insert(payload);

            if (!error) {
              syncedLocalCount += slice.length;
              syncedIds.push(...slice.map((s) => s.id));
            } else {
              // Fallback if RLS insert policy requires status='pendiente'
              const fallbackPayload = payload.map((p) => ({
                ...p,
                status: "pendiente" as const,
              }));
              const { data: insertedRows, error: fbErr } = await client
                .from("citizen_stop_reports")
                .insert(fallbackPayload)
                .select("id");

              if (!fbErr && Array.isArray(insertedRows)) {
                syncedLocalCount += slice.length;
                syncedIds.push(...slice.map((s) => s.id));
                const idsToApprove = insertedRows
                  .map((row) => row.id)
                  .filter(Boolean);
                if (idsToApprove.length > 0) {
                  const { error: updErr } = await client
                    .from("citizen_stop_reports")
                    .update({ status: "aprobada" })
                    .in("id", idsToApprove);
                  if (updErr) remoteError = updErr.message;
                }
              } else {
                remoteError = fbErr?.message ?? error.message;
              }
            }
          } catch (err) {
            remoteError =
              err instanceof Error ? err.message : "Error de red en INSERT.";
          }
        }

        if (syncedIds.length > 0) {
          markLocalStopReportsSynced(syncedIds);
        }
      }

      await refreshHealth();
      if (syncedLocalCount > 0) {
        await loadReports();
      }
    }

    const extraCloud =
      syncedLocalCount > 0
        ? ` (${syncedLocalCount} subidas a Supabase)`
        : "";
    showToast(
      remoteError
        ? `✓ Se aprobaron ${pending.length} parada(s)${extraCloud}. Aviso Supabase: ${remoteError}`
        : `✓ Se aprobaron ${pending.length} parada(s) pendiente(s) en lote${extraCloud}.`
    );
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
    <PinGate
      role="admin"
      title="Panel de Moderación — RiveraBus"
      subtitle="Acceso exclusivo para administradores y relevadores de RiveraBus."
    >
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
              onClick={handleTestSupabase}
              disabled={checkingHealth}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-xs sm:text-sm font-semibold transition-colors"
            >
              <Database
                className={`w-4 h-4 ${checkingHealth ? "animate-pulse" : ""}`}
              />
              Probar Supabase
            </button>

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

        {/* Live Supabase Diagnostics Card */}
        <section
          aria-label="Diagnóstico en Vivo de Supabase"
          className={`rounded-2xl border p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 ${
            health === null
              ? "bg-slate-50 border-slate-200 text-slate-700"
              : health.connected
              ? "bg-emerald-50 border-emerald-200 text-emerald-950"
              : "bg-rose-50 border-rose-200 text-rose-950"
          }`}
        >
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wide opacity-75">
                Diagnóstico en Vivo de Supabase
              </span>
              {health === null ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Verificando tablas en la nube...
                </span>
              ) : health.connected ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  ✓ Conectado a Supabase ({health.projectHost ?? "cloud"})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Sin conexión real a Supabase
                  {health.projectHost ? ` (${health.projectHost})` : ""}
                </span>
              )}
            </div>

            {health?.connected ? (
              <p className="text-xs sm:text-sm font-semibold text-emerald-900">
                Paradas base (<code className="font-mono">stops</code>):{" "}
                <strong className="font-extrabold">{health.counts.stops}</strong>{" "}
                · Reportes en nube (
                <code className="font-mono">citizen_stop_reports</code>):{" "}
                <strong className="font-extrabold">
                  {health.counts.citizenReports}
                </strong>{" "}
                · Buses GPS en vivo (
                <code className="font-mono">live_bus_pings</code>):{" "}
                <strong className="font-extrabold">
                  {health.counts.liveBuses}
                </strong>
              </p>
            ) : health ? (
              <p className="text-xs sm:text-sm font-semibold text-rose-800 break-words">
                Causa exacta:{" "}
                {health.error ||
                  "Faltan variables NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en Vercel"}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleTestSupabase}
            disabled={checkingHealth}
            className={`self-start md:self-center shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              health?.connected
                ? "bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                : "bg-white border-rose-300 text-rose-800 hover:bg-rose-100"
            }`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${checkingHealth ? "animate-spin" : ""}`}
            />
            Probar Supabase
          </button>
        </section>

        {/* Featured Card: Importar Paradas Reales: OpenStreetMap + IDR */}
        <section className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white rounded-2xl border border-slate-800 p-5 sm:p-6 shadow-lg space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold uppercase tracking-wide">
                <Globe className="w-3.5 h-3.5" />
                Datos Geográficos Reales • Todo el Departamento
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                Importar Paradas Reales: OpenStreetMap + IDR
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                Importá en 1 clic todas las paradas mapeadas en OpenStreetMap
                (Overpass API) del Departamento de Rivera y el Pack Oficial IDR
                2026. Las paradas importadas aparecen automáticamente en el mapa
                principal de RiveraBus sin duplicar por proximidad.
              </p>
            </div>

            {counts.pendiente > 0 && (
              <button
                type="button"
                onClick={handleApproveAllPending}
                className="self-start md:self-center inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-colors shrink-0"
              >
                <CheckCheck className="w-4 h-4 text-emerald-300" />
                Aprobar pendientes ({counts.pendiente})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGeocodeMicroStops}
              disabled={geocodingMicro || importingOsm || importingIdr}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-amber-800 disabled:text-amber-200 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-colors"
            >
              {geocodingMicro ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MapPin className="w-4 h-4" />
              )}
              {geocodingMicro
                ? "Ubicando 305 paradas en esquinas reales..."
                : `Ubicar ${RIVERA_STOPS.length} Paradas en Esquinas Reales (Automático)`}
            </button>

            <button
              type="button"
              onClick={handleImportOpenStreetMap}
              disabled={importingOsm || importingIdr || geocodingMicro}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-800 disabled:text-emerald-200 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-colors"
            >
              {importingOsm ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Globe className="w-4 h-4" />
              )}
              {importingOsm
                ? "Consultando OpenStreetMap Overpass..."
                : "Importar de OpenStreetMap (Todo Rivera)"}
            </button>

            <button
              type="button"
              onClick={handleImportIdrPack}
              disabled={importingIdr || importingOsm || geocodingMicro}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-blue-900 disabled:text-blue-200 text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors"
            >
              {importingIdr ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Database className="w-4 h-4" />
              )}
              {importingIdr
                ? "Cargando Pack IDR 2026..."
                : "Cargar Pack Oficial IDR 2026"}
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <MapPin className="w-4 h-4 text-emerald-400" />
              Ver en el mapa vivo
            </Link>
          </div>

          {importFeedback && (
            <div
              role="status"
              className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold border ${
                importFeedback.type === "success"
                  ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200"
                  : importFeedback.type === "error"
                  ? "bg-rose-500/15 border-rose-400/40 text-rose-200"
                  : "bg-sky-500/15 border-sky-400/40 text-sky-200"
              }`}
            >
              {importFeedback.message}
            </div>
          )}
        </section>

        {/* Official Stops QR Poster Generator */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-700">
                <QrCode className="w-3.5 h-3.5" />
                Carteles QR para Paradas Oficiales ({RIVERA_STOPS.length})
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Generar Cartel QR Imprimible (1 clic)
              </h2>
              <p className="text-xs text-slate-500">
                Imprimí carteles listos para pegar en garitas y terminales. Al
                escanearlos, el vecino ve el ómnibus en vivo y los minutos de
                espera.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
              <select
                aria-label="Seleccionar parada oficial para generar cartel QR"
                value={selectedOfficialStopId}
                onChange={(e) => setSelectedOfficialStopId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {RIVERA_STOPS.map((stop) => (
                  <option key={stop.id} value={stop.id}>
                    {stop.name} — {stop.locality}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => openOfficialStopQr(selectedOfficialStopId)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors shrink-0"
              >
                <QrCode className="w-4 h-4 text-emerald-400" />
                Generar Cartel QR
              </button>
            </div>
          </div>

          {/* 1-click quick chips for main terminals and interior hubs */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-500 mr-1">
              Acceso rápido:
            </span>
            {featuredOfficialStops.map((stop) => (
              <button
                key={stop.id}
                type="button"
                onClick={() => openOfficialStopQr(stop.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                {stop.name}
              </button>
            ))}
          </div>
        </section>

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

                      <button
                        type="button"
                        onClick={() =>
                          setQrStop({
                            id: report.id,
                            name: report.name,
                            locality: report.locality,
                            category: report.category,
                          })
                        }
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors shadow-sm"
                      >
                        <QrCode className="w-4 h-4 text-emerald-400" />
                        Cartel QR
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
    <StopQrModal stop={qrStop} onClose={() => setQrStop(null)} />
    </PinGate>
  );
}
