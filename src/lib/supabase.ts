import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  CitizenStopReport,
  TransitCategory,
  TransitStop,
} from "@/data/riveraTransitData";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

const LOCAL_QUEUE_KEY = "riverabus_citizen_stop_reports_v1";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
  }
  return cachedClient;
}

export interface SupabaseHealthStatus {
  configured: boolean;
  connected: boolean;
  projectHost: string | null;
  counts: {
    stops: number;
    citizenReports: number;
    liveBuses: number;
  };
  error?: string;
}

function extractProjectHost(url: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/**
 * Performs a live health check against Supabase (`stops`, `citizen_stop_reports`, `live_bus_pings`)
 * using exact head counts in parallel, exposing real errors without swallowing them.
 */
export async function checkSupabaseHealth(): Promise<SupabaseHealthStatus> {
  const projectHost = extractProjectHost(SUPABASE_URL);

  if (!isSupabaseConfigured) {
    return {
      configured: false,
      connected: false,
      projectHost,
      counts: { stops: 0, citizenReports: 0, liveBuses: 0 },
      error:
        "Faltan variables NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en Vercel",
    };
  }

  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
  if (!isOnline) {
    return {
      configured: true,
      connected: false,
      projectHost,
      counts: { stops: 0, citizenReports: 0, liveBuses: 0 },
      error: "Navegador sin conexión a internet (Modo Offline).",
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      configured: false,
      connected: false,
      projectHost,
      counts: { stops: 0, citizenReports: 0, liveBuses: 0 },
      error: "No se pudo inicializar el cliente de Supabase.",
    };
  }

  try {
    const [stopsRes, reportsRes, busesRes] = await Promise.all([
      client.from("stops").select("*", { count: "exact", head: true }),
      client
        .from("citizen_stop_reports")
        .select("*", { count: "exact", head: true }),
      client
        .from("live_bus_pings")
        .select("*", { count: "exact", head: true }),
    ]);

    const errors: string[] = [];
    if (stopsRes.error) {
      errors.push(`stops: ${stopsRes.error.message}`);
    }
    if (reportsRes.error) {
      errors.push(`citizen_stop_reports: ${reportsRes.error.message}`);
    }
    if (busesRes.error) {
      errors.push(`live_bus_pings: ${busesRes.error.message}`);
    }

    return {
      configured: true,
      connected: errors.length === 0,
      projectHost,
      counts: {
        stops: stopsRes.count ?? 0,
        citizenReports: reportsRes.count ?? 0,
        liveBuses: busesRes.count ?? 0,
      },
      error: errors.length > 0 ? errors.join(" | ") : undefined,
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      projectHost,
      counts: { stops: 0, citizenReports: 0, liveBuses: 0 },
      error:
        err instanceof Error
          ? err.message
          : "Error de red al verificar conexión con Supabase.",
    };
  }
}

export function loadLocalStopReports(): CitizenStopReport[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistLocalStopReports(reports: CitizenStopReport[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_QUEUE_KEY, JSON.stringify(reports));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface NewStopReportInput {
  name: string;
  locality: string;
  category: TransitCategory;
  lat: number;
  lng: number;
  hasShelter: boolean;
  notes?: string;
}

/**
 * Saves a citizen-mapped stop report.
 * - If Supabase is configured and browser is online, attempts to insert into `citizen_stop_reports`.
 * - Otherwise (or on network failure), stores in localStorage as an offline queue transparently.
 */
export async function saveCitizenStopReport(
  input: NewStopReportInput
): Promise<{ report: CitizenStopReport; mode: "supabase" | "offline_queue" }> {
  const newReport: CitizenStopReport = {
    id: `citizen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: input.name.trim(),
    locality: input.locality.trim(),
    category: input.category,
    lat: input.lat,
    lng: input.lng,
    hasShelter: input.hasShelter,
    notes: input.notes?.trim() || undefined,
    createdAt: new Date().toISOString(),
    synced: false,
  };

  const client = getSupabaseClient();
  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;

  if (client && isOnline) {
    try {
      const { error } = await client.from("citizen_stop_reports").insert({
        name: newReport.name,
        locality: newReport.locality,
        category: newReport.category,
        lat: newReport.lat,
        lng: newReport.lng,
        has_shelter: newReport.hasShelter,
        notes: newReport.notes ?? null,
      });

      if (!error) {
        newReport.synced = true;
        const current = loadLocalStopReports();
        persistLocalStopReports([newReport, ...current]);
        return { report: newReport, mode: "supabase" };
      }
    } catch {
      // Fall back to offline queue seamlessly
    }
  }

  const current = loadLocalStopReports();
  persistLocalStopReports([newReport, ...current]);
  return { report: newReport, mode: "offline_queue" };
}

export interface SyncPendingResult {
  syncedCount: number;
  failedCount: number;
  lastError?: string;
}

/**
 * Attempts to sync any pending offline reports when connection & Supabase are available.
 * Returns syncedCount, failedCount and the real lastError from Supabase if any insert fails.
 */
export async function syncPendingStopReports(): Promise<SyncPendingResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      syncedCount: 0,
      failedCount: 0,
      lastError:
        "Faltan variables NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en Vercel",
    };
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      syncedCount: 0,
      failedCount: 0,
      lastError: "Sin conexión a internet (Modo Offline).",
    };
  }

  const reports = loadLocalStopReports();
  let syncedCount = 0;
  let failedCount = 0;
  let lastError: string | undefined;

  const updated = await Promise.all(
    reports.map(async (r) => {
      if (r.synced) return r;
      try {
        const { error } = await client.from("citizen_stop_reports").insert({
          name: r.name,
          locality: r.locality || "Rivera",
          category: r.category,
          lat: Number(r.lat.toFixed(6)),
          lng: Number(r.lng.toFixed(6)),
          has_shelter: Boolean(r.hasShelter),
          notes: r.notes ?? null,
          status: "pendiente",
        });
        if (!error) {
          syncedCount += 1;
          return { ...r, synced: true };
        }
        failedCount += 1;
        lastError = error.message;
      } catch (err) {
        failedCount += 1;
        lastError =
          err instanceof Error
            ? err.message
            : "Error de red al sincronizar reporte con Supabase.";
      }
      return r;
    })
  );

  if (syncedCount > 0) {
    persistLocalStopReports(updated);
  }
  return { syncedCount, failedCount, lastError };
}

/**
 * Marks specific local stop reports as synced in localStorage.
 */
export function markLocalStopReportsSynced(ids: string[]): void {
  if (ids.length === 0) return;
  const idSet = new Set(ids);
  const current = loadLocalStopReports();
  let changed = false;
  const next = current.map((r) => {
    if (idSet.has(r.id) && !r.synced) {
      changed = true;
      return { ...r, synced: true };
    }
    return r;
  });
  if (changed) {
    persistLocalStopReports(next);
  }
}

export type LiveBusSource = "gps_oficial" | "app_chofer" | "crowdsourcing";

export interface LiveBusPingRow {
  vehicle_id: string;
  line_id: string;
  line_code: string;
  line_name: string;
  company: string;
  category: TransitCategory;
  direction: string;
  source: LiveBusSource;
  lat: number;
  lng: number;
  speed_kmh: number;
  heading: number;
  is_offline_sync: boolean;
  recorded_at: string;
  updated_at: string;
}

export interface PublishLiveBusPingInput {
  vehicle_id: string;
  line_id: string;
  line_code: string;
  line_name: string;
  company: string;
  category: TransitCategory;
  direction: string;
  source: LiveBusSource;
  lat: number;
  lng: number;
  speed_kmh: number;
  heading: number;
  is_offline_sync?: boolean;
  recorded_at?: string;
}

/**
 * Upserts a live GPS ping into `public.live_bus_pings` keyed by `vehicle_id`.
 */
export async function publishLiveBusPing(
  ping: PublishLiveBusPingInput
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: "Supabase no está configurado en el entorno." };
  }

  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
  if (!isOnline) {
    return { ok: false, error: "Sin conexión a internet." };
  }

  // Matches SQL CHECK constraint in 002_live_gps_realtime.sql (Uruguay & Rivera-Livramento)
  if (ping.lat < -36 || ping.lat > -29 || ping.lng < -59 || ping.lng > -52) {
    return {
      ok: false,
      error: "Coordenadas fuera del rango permitido de Uruguay/Rivera (-36..-29, -59..-52).",
    };
  }

  const nowIso = new Date().toISOString();
  const safeSpeed = Math.max(0, Math.min(160, Number.isFinite(ping.speed_kmh) ? ping.speed_kmh : 0));
  const safeHeading = Number.isFinite(ping.heading)
    ? ((ping.heading % 360) + 360) % 360
    : 0;

  try {
    const { error } = await client.from("live_bus_pings").upsert(
      {
        vehicle_id: ping.vehicle_id,
        line_id: ping.line_id,
        line_code: ping.line_code,
        line_name: ping.line_name,
        company: ping.company || "RiveraBus",
        category: ping.category || "urbano",
        direction: ping.direction || "Ida",
        source: ping.source,
        lat: Number(ping.lat.toFixed(6)),
        lng: Number(ping.lng.toFixed(6)),
        speed_kmh: Number(safeSpeed.toFixed(1)),
        heading: Number(safeHeading.toFixed(1)),
        is_offline_sync: Boolean(ping.is_offline_sync),
        recorded_at: ping.recorded_at ?? nowIso,
        updated_at: nowIso,
      },
      { onConflict: "vehicle_id" }
    );

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Error de red al enviar ping GPS.",
    };
  }
}

/**
 * Fetches active live buses updated within the last 20 minutes, ordered by most recent first.
 */
export async function fetchActiveLiveBuses(): Promise<LiveBusPingRow[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
  if (!isOnline) return [];

  const cutoffIso = new Date(Date.now() - 20 * 60 * 1000).toISOString();

  try {
    const { data, error } = await client
      .from("live_bus_pings")
      .select("*")
      .gte("updated_at", cutoffIso)
      .order("updated_at", { ascending: false });

    if (error || !data) {
      return [];
    }

    return data as LiveBusPingRow[];
  } catch {
    return [];
  }
}

/**
 * Subscribes to real-time changes on `public.live_bus_pings` via Supabase Realtime.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeToLiveBuses(onChange: () => void): () => void {
  const client = getSupabaseClient();
  if (!client) {
    return () => {};
  }

  const channel = client
    .channel("riverabus-live-gps")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "live_bus_pings" },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

// ============================================================================
// REAL STOPS SYNC (public.stops + OpenStreetMap / IDR 2026 citizen_stop_reports)
// ============================================================================

const VALID_TRANSIT_CATEGORIES: TransitCategory[] = [
  "urbano",
  "suburbano",
  "rural_interior",
  "interdepartamental",
];

function isRiveraUrbanCoords(lat: number, lng: number): boolean {
  return lat >= -30.96 && lat <= -30.87 && lng >= -55.6 && lng <= -55.5;
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function normalizeStopName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Merges incoming TransitStops into a base list, skipping duplicates by `id`,
 * identical normalized name within 120m, or any stop closer than `minDistanceMeters` (default 35m).
 */
export function mergeUniqueStops(
  baseStops: TransitStop[],
  incomingStops: TransitStop[],
  minDistanceMeters = 35
): TransitStop[] {
  const result: TransitStop[] = [...baseStops];
  const seenIds = new Set<string>(baseStops.map((s) => s.id));

  for (const candidate of incomingStops) {
    if (!Number.isFinite(candidate.lat) || !Number.isFinite(candidate.lng)) {
      continue;
    }
    if (seenIds.has(candidate.id)) continue;

    const normName = normalizeStopName(candidate.name);
    const isDuplicate = result.some((existing) => {
      const dist = haversineMeters(
        existing.lat,
        existing.lng,
        candidate.lat,
        candidate.lng
      );
      if (dist < minDistanceMeters) return true;
      if (dist < 120 && normalizeStopName(existing.name) === normName) {
        return true;
      }
      return false;
    });

    if (!isDuplicate) {
      seenIds.add(candidate.id);
      result.push(candidate);
    }
  }

  return result;
}

/**
 * Fetches real stops from Supabase:
 * 1) `public.stops` (official GTFS / IDR 2026 seeded stops)
 * 2) `public.citizen_stop_reports` where `status = 'aprobada'` OR imported from
 *    OpenStreetMap / IDR 2026 (`notes` starting with "Fuente: OpenStreetMap" or "Fuente: IDR 2026").
 * Converts them to `TransitStop` objects compatible with `riveraTransitData.ts`
 * without duplicating by proximity (<35m) or name.
 */
export async function fetchSupabaseStops(): Promise<TransitStop[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
  if (!isOnline) return [];

  const officialStops: TransitStop[] = [];
  const citizenImportedStops: TransitStop[] = [];

  try {
    const [stopsRes, reportsRes] = await Promise.all([
      client
        .from("stops")
        .select("id, name, locality, lat, lng, has_shelter, verified")
        .limit(1000),
      client
        .from("citizen_stop_reports")
        .select(
          "id, name, locality, category, lat, lng, has_shelter, notes, status, created_at"
        )
        .neq("status", "rechazada")
        .order("created_at", { ascending: false })
        .limit(1000),
    ]);

    if (!stopsRes.error && Array.isArray(stopsRes.data)) {
      for (const row of stopsRes.data) {
        const lat = Number(row.lat);
        const lng = Number(row.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const isUrban = isRiveraUrbanCoords(lat, lng);
        const locality = String(row.locality || (isUrban ? "Rivera" : "Interior de Rivera"));

        officialStops.push({
          id: String(row.id),
          name: String(row.name || "Parada Rivera"),
          locality,
          zone: isUrban ? "ciudad" : "interior",
          lat,
          lng,
          categories: isUrban ? ["urbano"] : ["rural_interior"],
          hasShelter: Boolean(row.has_shelter),
          landmarks: row.verified
            ? "Parada oficial verificada • Supabase"
            : "Parada registrada • Supabase",
          isCitizenReported: false,
        });
      }
    }

    if (!reportsRes.error && Array.isArray(reportsRes.data)) {
      for (const row of reportsRes.data) {
        const notes = typeof row.notes === "string" ? row.notes.trim() : "";
        const status = String(row.status ?? "pendiente");
        const isOsmSource = notes.startsWith("Fuente: OpenStreetMap");
        const isIdrSource = notes.startsWith("Fuente: IDR 2026");

        if (status !== "aprobada" && !isOsmSource && !isIdrSource) {
          continue;
        }

        const lat = Number(row.lat);
        const lng = Number(row.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const rawCategory = String(row.category ?? "");
        const category: TransitCategory = VALID_TRANSIT_CATEGORIES.includes(
          rawCategory as TransitCategory
        )
          ? (rawCategory as TransitCategory)
          : isRiveraUrbanCoords(lat, lng)
          ? "urbano"
          : "rural_interior";

        const zone: "ciudad" | "interior" =
          category === "rural_interior" ? "interior" : "ciudad";

        citizenImportedStops.push({
          id: `supa-report-${String(row.id)}`,
          name: String(row.name || "Parada relevada"),
          locality: String(
            row.locality || (zone === "ciudad" ? "Ciudad de Rivera" : "Interior de Rivera")
          ),
          zone,
          lat,
          lng,
          categories: [category],
          hasShelter: Boolean(row.has_shelter),
          landmarks:
            notes ||
            (status === "aprobada"
              ? "Parada aprobada por relevamiento ciudadano"
              : "Parada importada"),
          isCitizenReported: !isIdrSource,
        });
      }
    }
  } catch {
    return [];
  }

  return mergeUniqueStops(officialStops, citizenImportedStops, 35);
}

export interface BulkImportStopInput {
  name: string;
  locality: string;
  category: TransitCategory;
  lat: number;
  lng: number;
  hasShelter: boolean;
  notes?: string;
}

export interface BulkImportResult {
  inserted: number;
  skipped: number;
  mode: "supabase" | "offline_queue";
  error?: string;
  lastError?: string;
}

/**
 * Bulk-imports stops into `public.citizen_stop_reports` in batches of 50 with
 * `status: 'pendiente'` to satisfy the anon RLS insert policy.
 * Falls back to local offline queue if Supabase is unavailable or offline.
 */
export async function bulkImportStopsToSupabase(
  stops: BulkImportStopInput[]
): Promise<BulkImportResult> {
  const validStops = stops.filter(
    (s) =>
      s.name.trim().length > 0 &&
      Number.isFinite(s.lat) &&
      Number.isFinite(s.lng)
  );

  if (validStops.length === 0) {
    return {
      inserted: 0,
      skipped: stops.length,
      mode: isSupabaseConfigured ? "supabase" : "offline_queue",
    };
  }

  const client = getSupabaseClient();
  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;

  if (client && isOnline) {
    const BATCH_SIZE = 50;
    let inserted = 0;
    let lastError: string | undefined;

    for (let i = 0; i < validStops.length; i += BATCH_SIZE) {
      const batch = validStops.slice(i, i + BATCH_SIZE).map((s) => ({
        name: s.name.trim(),
        locality: s.locality.trim() || "Rivera",
        category: s.category,
        lat: Number(s.lat.toFixed(6)),
        lng: Number(s.lng.toFixed(6)),
        has_shelter: Boolean(s.hasShelter),
        notes: s.notes?.trim() || null,
        status: "pendiente" as const,
      }));

      try {
        const { error } = await client
          .from("citizen_stop_reports")
          .insert(batch);

        if (error) {
          lastError = error.message;
        } else {
          inserted += batch.length;
        }
      } catch (err) {
        lastError =
          err instanceof Error ? err.message : "Error de red al importar lote.";
      }
    }

    if (inserted > 0) {
      return {
        inserted,
        skipped: stops.length - inserted,
        mode: "supabase",
        error: lastError,
        lastError,
      };
    }

    // If Supabase failed completely, fall back to local queue so the user doesn't lose data
    const fallbackSaved = saveBulkToLocalQueue(validStops);
    return {
      inserted: fallbackSaved,
      skipped: stops.length - fallbackSaved,
      mode: "offline_queue",
      error: lastError,
      lastError,
    };
  }

  const localSaved = saveBulkToLocalQueue(validStops);
  const offlineError = !isSupabaseConfigured
    ? "Faltan variables NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en Vercel"
    : "Sin conexión a internet (Modo Offline).";
  return {
    inserted: localSaved,
    skipped: stops.length - localSaved,
    mode: "offline_queue",
    error: offlineError,
    lastError: offlineError,
  };
}

function saveBulkToLocalQueue(stops: BulkImportStopInput[]): number {
  const existing = loadLocalStopReports();
  const existingKeys = new Set(
    existing.map(
      (r) =>
        `${normalizeStopName(r.name)}|${r.lat.toFixed(4)}|${r.lng.toFixed(4)}`
    )
  );

  const now = Date.now();
  const toAdd: CitizenStopReport[] = [];

  stops.forEach((s, idx) => {
    const key = `${normalizeStopName(s.name)}|${s.lat.toFixed(4)}|${s.lng.toFixed(4)}`;
    if (existingKeys.has(key)) return;
    existingKeys.add(key);

    toAdd.push({
      id: `import-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: s.name.trim(),
      locality: s.locality.trim() || "Rivera",
      category: s.category,
      lat: Number(s.lat.toFixed(6)),
      lng: Number(s.lng.toFixed(6)),
      hasShelter: Boolean(s.hasShelter),
      notes: s.notes?.trim() || undefined,
      createdAt: new Date(now + idx).toISOString(),
      synced: false,
    });
  });

  if (toAdd.length > 0) {
    persistLocalStopReports([...toAdd, ...existing]);
  }
  return toAdd.length;
}

// ============================================================================
// AUTOMATIC STREET-CORNER GEOCODER CACHE & SUPABASE BATCH UPDATE RPC
// ============================================================================

const GEOCODED_STOPS_STORAGE_KEY = "riverabus_geocoded_stops_v1";

export type GeocodedCoordMap = Record<string, { lat: number; lng: number }>;

export function loadGeocodedStopCoords(): GeocodedCoordMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(GEOCODED_STOPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as GeocodedCoordMap;
  } catch {
    return {};
  }
}

export function saveGeocodedStopCoords(coords: GeocodedCoordMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      GEOCODED_STOPS_STORAGE_KEY,
      JSON.stringify(coords)
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface BatchCoordUpdateResult {
  updatedCount: number;
  error?: string;
}

/**
 * Updates `public.stops.geom` in Supabase in batches via the `batch_update_stop_coords` RPC
 * created by `supabase/migrations/004_geocode_stops_rpc.sql`.
 */
export async function batchUpdateStopCoordsInSupabase(
  updates: { id: string; lat: number; lng: number }[]
): Promise<BatchCoordUpdateResult> {
  if (updates.length === 0) {
    return { updatedCount: 0 };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      updatedCount: 0,
      error: "Supabase no está configurado en el entorno.",
    };
  }

  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
  if (!isOnline) {
    return {
      updatedCount: 0,
      error: "Sin conexión a internet (guardado solo en este navegador).",
    };
  }

  const CHUNK_SIZE = 120;
  let updatedCount = 0;
  let lastError: string | undefined;

  for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
    const chunk = updates.slice(i, i + CHUNK_SIZE).map((u) => ({
      id: u.id,
      lat: Number(u.lat.toFixed(6)),
      lng: Number(u.lng.toFixed(6)),
    }));

    try {
      const { data, error } = await client.rpc("batch_update_stop_coords", {
        p_updates: chunk,
      });

      if (error) {
        lastError = error.message;
      } else if (typeof data === "number") {
        updatedCount += data;
      } else {
        updatedCount += chunk.length;
      }
    } catch (err) {
      lastError =
        err instanceof Error
          ? err.message
          : "Error de red al actualizar coordenadas en Supabase.";
    }
  }

  return { updatedCount, error: lastError };
}



