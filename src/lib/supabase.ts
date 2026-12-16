import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { CitizenStopReport, TransitCategory } from "@/data/riveraTransitData";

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

/**
 * Attempts to sync any pending offline reports when connection & Supabase are available.
 */
export async function syncPendingStopReports(): Promise<number> {
  const client = getSupabaseClient();
  if (!client || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return 0;
  }

  const reports = loadLocalStopReports();
  let syncedCount = 0;

  const updated = await Promise.all(
    reports.map(async (r) => {
      if (r.synced) return r;
      try {
        const { error } = await client.from("citizen_stop_reports").insert({
          name: r.name,
          locality: r.locality,
          category: r.category,
          lat: r.lat,
          lng: r.lng,
          has_shelter: r.hasShelter,
          notes: r.notes ?? null,
        });
        if (!error) {
          syncedCount += 1;
          return { ...r, synced: true };
        }
      } catch {
        // Keep queued
      }
      return r;
    })
  );

  if (syncedCount > 0) {
    persistLocalStopReports(updated);
  }
  return syncedCount;
}
