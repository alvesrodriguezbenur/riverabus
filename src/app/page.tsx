"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CATEGORY_META,
  CitizenStopReport,
  MAP_PRESETS,
  RIVERA_ROUTES,
  RIVERA_STOPS,
  TRACKING_SOURCE_META,
  TransitCategory,
  TransitRoute,
  TransitStop,
} from "@/data/riveraTransitData";
import {
  ActiveBus,
  getSimulatedActiveBuses,
  getStopArrivals,
  haversineKm,
  haversineMeters,
} from "@/lib/hybridTracker";
import {
  checkSupabaseHealth,
  fetchActiveLiveBuses,
  fetchSupabaseStops,
  GeocodedCoordMap,
  LiveBusPingRow,
  loadGeocodedStopCoords,
  loadLocalStopReports,
  mergeUniqueStops,
  subscribeToLiveBuses,
  SupabaseHealthStatus,
  syncPendingStopReports,
} from "@/lib/supabase";
import { RiveraMap } from "@/components/RiveraMap";
import { StopDetailCard } from "@/components/StopDetailCard";
import { BusDetailCard } from "@/components/BusDetailCard";
import { ReportStopModal } from "@/components/ReportStopModal";
import {
  Box,
  Bus,
  ChevronDown,
  ChevronUp,
  Compass,
  Globe,
  Layers,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  MapPinPlus,
  Radio,
  Search,
  Smartphone,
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

function isValidCategory(cat: string): cat is TransitCategory {
  return (
    cat === "urbano" ||
    cat === "suburbano" ||
    cat === "rural_interior" ||
    cat === "interdepartamental"
  );
}

function liveRowToActiveBus(row: LiveBusPingRow, nowMs: number): ActiveBus {
  const matchedRoute = RIVERA_ROUTES.find(
    (r) => r.id === row.line_id || r.code === row.line_code
  );
  const direction: "ida" | "vuelta" = row.direction
    .toLowerCase()
    .includes("vuelta")
    ? "vuelta"
    : "ida";
  const category: TransitCategory = isValidCategory(row.category)
    ? row.category
    : matchedRoute?.category ?? "urbano";

  // Find closest stop along route (or department fallback) to compute ETA & progress
  const routeStops = matchedRoute
    ? (direction === "ida"
        ? matchedRoute.stops
        : [...matchedRoute.stops].reverse()
      )
        .map((st) => RIVERA_STOPS.find((s) => s.id === st.stopId))
        .filter((s): s is TransitStop => Boolean(s))
    : RIVERA_STOPS;

  let closestStop: TransitStop | undefined = routeStops[0];
  let closestIdx = 0;
  let minDistKm = Infinity;

  routeStops.forEach((st, idx) => {
    const d = haversineKm(row.lat, row.lng, st.lat, st.lng);
    if (d < minDistKm) {
      minDistKm = d;
      closestStop = st;
      closestIdx = idx;
    }
  });

  const nextStop =
    routeStops.length > 1 && closestIdx < routeStops.length - 1
      ? routeStops[closestIdx + 1]
      : closestStop;

  const progress =
    routeStops.length > 1
      ? Math.min(0.98, Math.max(0.05, closestIdx / (routeStops.length - 1)))
      : 0.5;

  const distToNextKm = nextStop
    ? haversineKm(row.lat, row.lng, nextStop.lat, nextStop.lng)
    : 1;
  const effectiveSpeed = Math.max(18, row.speed_kmh || 25);
  const etaToNextStopMin = Math.max(
    1,
    Math.round((distToNextKm / effectiveSpeed) * 60)
  );

  const updatedMs = new Date(row.updated_at).getTime();
  const diffSec = Number.isFinite(updatedMs)
    ? Math.max(0, Math.round((nowMs - updatedMs) / 1000))
    : 0;
  const ageLabel =
    diffSec < 60
      ? `Hace ${diffSec} seg`
      : `Hace ${Math.max(1, Math.round(diffSec / 60))} min`;
  const lastUpdatedLabel = `GPS Real • ${ageLabel}${
    row.is_offline_sync ? " (sync rural)" : ""
  }`;

  const destinationBase = matchedRoute
    ? direction === "ida"
      ? matchedRoute.destination
      : matchedRoute.origin
    : row.line_name;

  return {
    id: `live-${row.vehicle_id}`,
    routeId: matchedRoute?.id ?? row.line_id,
    routeCode: row.line_code,
    routeName: `${row.line_name} (EN VIVO)`,
    operator: `${row.company} • ${row.vehicle_id}`,
    category,
    color: matchedRoute?.color ?? "#059669",
    lat: row.lat,
    lng: row.lng,
    bearing: row.heading,
    speedKmh: Math.max(0, Math.round(row.speed_kmh)),
    progress,
    direction,
    trackingSource: row.source,
    nextStopId: nextStop?.id ?? RIVERA_STOPS[0].id,
    nextStopName: nextStop?.name ?? destinationBase,
    etaToNextStopMin,
    destination: destinationBase,
    lastUpdatedLabel,
  };
}

export default function RiveraBusPage() {
  const [lang, setLang] = useState<"es" | "pt">("es");
  const [isOnline, setIsOnline] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<FilterOption>("todos");
  const [busDisplayMode, setBusDisplayMode] = useState<"hybrid" | "real_only">(
    "hybrid"
  );
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [showBuses, setShowBuses] = useState<boolean>(true);
  const [showStops, setShowStops] = useState<boolean>(true);
  const [directionFilter, setDirectionFilter] = useState<
    "ambos" | "ida" | "vuelta"
  >("ambos");
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);
  const [activePreset, setActivePreset] = useState<"ciudad" | "departamento">(
    "ciudad"
  );
  const [is3DMode, setIs3DMode] = useState<boolean>(true);
  const [viewTarget, setViewTarget] = useState<{
    center: [number, number];
    zoom: number;
    nonce: number;
  } | null>(null);

  const [citizenReports, setCitizenReports] = useState<CitizenStopReport[]>([]);
  const [supabaseStops, setSupabaseStops] = useState<TransitStop[]>([]);
  const [geocodedCoords, setGeocodedCoords] = useState<GeocodedCoordMap>({});
  const [supabaseHealth, setSupabaseHealth] =
    useState<SupabaseHealthStatus | null>(null);
  const [liveRows, setLiveRows] = useState<LiveBusPingRow[]>([]);
  const [snappedLines, setSnappedLines] =
    useState<TransitRoute[]>(RIVERA_ROUTES);
  const [tickNow, setTickNow] = useState<number>(() => Date.now());
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
    nearestStopId: string;
    distanceMeters: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const appliedUrlStopRef = useRef(false);

  // Monitor online/offline status, load local citizen stops & real Supabase stops (OSM + IDR + GTFS)
  useEffect(() => {
    let active = true;
    setIsOnline(navigator.onLine);
    setCitizenReports(loadLocalStopReports());
    setGeocodedCoords(loadGeocodedStopCoords());

    const refreshSupabaseStops = async () => {
      const [remoteStops, healthStatus] = await Promise.all([
        fetchSupabaseStops(),
        checkSupabaseHealth(),
      ]);
      if (active) {
        setSupabaseStops(remoteStops);
        setSupabaseHealth(healthStatus);
      }
    };

    void refreshSupabaseStops();

    const handleOnline = () => {
      setIsOnline(true);
      syncPendingStopReports().then((res) => {
        if (res.syncedCount > 0) {
          setCitizenReports(loadLocalStopReports());
        }
        void refreshSupabaseStops();
      });
    };
    const handleOffline = () => {
      setIsOnline(false);
      void checkSupabaseHealth().then((status) => {
        if (active) setSupabaseHealth(status);
      });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      active = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Load real-time GPS buses from Supabase + subscribe via Realtime + 8s fallback refresh
  useEffect(() => {
    let active = true;

    const refreshLive = async () => {
      const rows = await fetchActiveLiveBuses();
      if (active) {
        setLiveRows(rows);
      }
    };

    void refreshLive();
    const unsubscribe = subscribeToLiveBuses(() => {
      void refreshLive();
    });
    const fallbackTimer = window.setInterval(() => {
      void refreshLive();
    }, 8000);

    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(fallbackTimer);
    };
  }, []);

  // Build a stable signature when stop coordinates change (e.g. after Supabase / geocoder loads)
  const routeStopsCoordKey = useMemo(() => {
    const supaCount = supabaseStops.length;
    const geoCount = Object.keys(geocodedCoords).length;
    const sample = supabaseStops[0]
      ? `${supabaseStops[0].lat.toFixed(4)},${supabaseStops[0].lng.toFixed(4)}`
      : "base";
    return `${supaCount}-${geoCount}-${sample}`;
  }, [supabaseStops, geocodedCoords]);

  // Snap route polylines (Ida & Vuelta) to real one-way streets through each line's verified stop locations via /api/osrm-route
  useEffect(() => {
    let active = true;

    const stopById = new Map<string, { lat: number; lng: number; verified: boolean }>();
    const supabaseById = new Map(supabaseStops.map((s) => [s.id, s]));
    for (const s of RIVERA_STOPS) {
      const localGeo = geocodedCoords[s.id];
      const supaMatch = supabaseById.get(s.id);
      if (localGeo && Number.isFinite(localGeo.lat) && Number.isFinite(localGeo.lng)) {
        stopById.set(s.id, {
          lat: localGeo.lat,
          lng: localGeo.lng,
          verified: localGeo.verified ?? true,
        });
      } else if (supaMatch && Number.isFinite(supaMatch.lat) && Number.isFinite(supaMatch.lng)) {
        stopById.set(s.id, {
          lat: supaMatch.lat,
          lng: supaMatch.lng,
          verified: supaMatch.verified ?? true,
        });
      } else {
        stopById.set(s.id, { lat: s.lat, lng: s.lng, verified: false });
      }
    }

    const buildWaypointsForLine = (line: TransitRoute): [number, number][] => {
      const verifiedPts: { lat: number; lng: number }[] = [];
      const fallbackPts: { lat: number; lng: number }[] = [];

      for (const st of line.stops) {
        const p = stopById.get(st.stopId);
        if (!p) continue;
        // Skip extreme outliers far outside urban Rivera so route doesn't spike into fields
        if (
          p.lat < -30.972 ||
          p.lat > -30.88 ||
          p.lng < -55.605 ||
          p.lng > -55.512
        ) {
          continue;
        }
        if (p.verified) {
          verifiedPts.push({ lat: p.lat, lng: p.lng });
        }
        fallbackPts.push({ lat: p.lat, lng: p.lng });
      }

      const pts = verifiedPts.length >= 3 ? verifiedPts : fallbackPts;
      if (pts.length < 3) return line.coordinates;

      // Deduplicate nearby stops (< 220m) so OSRM follows clean street corridors
      const clusters: { lat: number; lng: number }[] = [];
      for (const p of pts) {
        const tooClose = clusters.some(
          (c) => haversineMeters(c.lat, c.lng, p.lat, p.lng) < 220
        );
        if (!tooClose) clusters.push(p);
      }

      if (clusters.length < 3) return line.coordinates;

      // Order stops into a continuous street chain starting near Centro (-30.903, -55.545)
      const remaining = [...clusters];
      let startIdx = 0;
      let bestStartDist = Infinity;
      remaining.forEach((p, idx) => {
        const d = haversineMeters(-30.903, -55.545, p.lat, p.lng);
        if (d < bestStartDist) {
          bestStartDist = d;
          startIdx = idx;
        }
      });

      const ordered: { lat: number; lng: number }[] = [
        remaining.splice(startIdx, 1)[0],
      ];
      while (remaining.length > 0) {
        const last = ordered[ordered.length - 1];
        let nearestIdx = 0;
        let nearestDist = Infinity;
        for (let i = 0; i < remaining.length; i++) {
          const d = haversineMeters(
            last.lat,
            last.lng,
            remaining[i].lat,
            remaining[i].lng
          );
          if (d < nearestDist) {
            nearestDist = d;
            nearestIdx = i;
          }
        }
        // Ignore isolated jumps > 3.0 km from the chain
        const nextPt = remaining.splice(nearestIdx, 1)[0];
        if (nearestDist <= 3000) {
          ordered.push(nextPt);
        }
      }

      if (ordered.length < 3) return line.coordinates;

      // Sample up to 16 evenly distributed waypoints for fast OSRM routing
      const MAX_WAYPOINTS = 16;
      if (ordered.length <= MAX_WAYPOINTS) {
        return ordered.map((p) => [p.lng, p.lat]);
      }
      const sampled: [number, number][] = [];
      for (let i = 0; i < MAX_WAYPOINTS; i++) {
        const idx = Math.round(
          (i * (ordered.length - 1)) / (MAX_WAYPOINTS - 1)
        );
        sampled.push([ordered[idx].lng, ordered[idx].lat]);
      }
      return sampled;
    };

    const fetchOsrmPath = async (
      coords: [number, number][]
    ): Promise<[number, number][]> => {
      try {
        const resp = await fetch("/api/osrm-route", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ coords }),
        });
        if (!resp.ok) return coords;
        const data = (await resp.json()) as {
          ok?: boolean;
          coordinates?: [number, number][];
        };
        if (
          data.ok &&
          Array.isArray(data.coordinates) &&
          data.coordinates.length >= 2
        ) {
          return data.coordinates;
        }
      } catch {
        // Fallback to raw waypoints
      }
      return coords;
    };

    const buildOrderedOfficialWaypoints = (
      stopEntries: { stopId: string }[],
      fallback: [number, number][]
    ): [number, number][] => {
      const pts: { lat: number; lng: number }[] = [];
      for (const st of stopEntries) {
        const p = stopById.get(st.stopId);
        if (!p || !p.verified) continue;
        if (
          p.lat < -30.972 ||
          p.lat > -30.88 ||
          p.lng < -55.605 ||
          p.lng > -55.512
        ) {
          continue;
        }
        // Avoid consecutive duplicates closer than 60m
        const prev = pts[pts.length - 1];
        if (prev && haversineMeters(prev.lat, prev.lng, p.lat, p.lng) < 60) {
          continue;
        }
        pts.push({ lat: p.lat, lng: p.lng });
      }
      if (pts.length < 3) return fallback;
      const MAX_WAYPOINTS = 22;
      if (pts.length <= MAX_WAYPOINTS) {
        return pts.map((p) => [p.lng, p.lat]);
      }
      const sampled: [number, number][] = [];
      for (let i = 0; i < MAX_WAYPOINTS; i++) {
        const idx = Math.round((i * (pts.length - 1)) / (MAX_WAYPOINTS - 1));
        sampled.push([pts[idx].lng, pts[idx].lat]);
      }
      return sampled;
    };

    const snapRoutesToStreets = async () => {
      const results = await Promise.allSettled(
        RIVERA_ROUTES.map(async (line) => {
          const hasOfficialReturn =
            Array.isArray(line.returnStops) && line.returnStops.length >= 3;
          const idaWaypoints = hasOfficialReturn
            ? buildOrderedOfficialWaypoints(line.stops, line.coordinates)
            : buildWaypointsForLine(line);
          const vueltaWaypoints = hasOfficialReturn
            ? buildOrderedOfficialWaypoints(
                line.returnStops!,
                [...idaWaypoints].reverse()
              )
            : [...idaWaypoints].reverse();
          const [idaCoords, vueltaCoords] = await Promise.all([
            fetchOsrmPath(idaWaypoints),
            fetchOsrmPath(vueltaWaypoints),
          ]);
          return {
            ...line,
            coordinates: idaCoords,
            returnCoordinates: vueltaCoords,
          };
        })
      );

      if (!active) return;

      setSnappedLines(
        results.map((res, idx) =>
          res.status === "fulfilled" ? res.value : RIVERA_ROUTES[idx]
        )
      );
    };

    void snapRoutesToStreets();
    return () => {
      active = false;
    };
  }, [routeStopsCoordKey]);

  // Update simulated hybrid bus positions every 1.2 seconds (paired with 60 FPS map interpolation)
  useEffect(() => {
    const interval = setInterval(() => {
      setTickNow(Date.now());
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  const simulatedBuses: ActiveBus[] = useMemo(
    () => getSimulatedActiveBuses(tickNow, snappedLines),
    [tickNow, snappedLines]
  );

  const liveBuses: ActiveBus[] = useMemo(
    () => liveRows.map((row) => liveRowToActiveBus(row, tickNow)),
    [liveRows, tickNow]
  );

  const activeBuses: ActiveBus[] = useMemo(() => {
    if (busDisplayMode === "real_only") {
      return liveBuses;
    }
    return [...liveBuses, ...simulatedBuses];
  }, [busDisplayMode, liveBuses, simulatedBuses]);

  // Exclusively Micro Ltda. Rivera stops (with updated/verified coordinates from Supabase / geocoder).
  // Strict real-location mode: excludes stops explicitly marked `verified === false` (unconfirmed estimates).
  const allStops: TransitStop[] = useMemo(() => {
    const supabaseById = new Map<string, TransitStop>();
    for (const s of supabaseStops) {
      supabaseById.set(s.id, s);
    }

    const baseWithUpdatedCoords: TransitStop[] = RIVERA_STOPS.map((stop) => {
      const localGeo = geocodedCoords[stop.id];
      const supaMatch = supabaseById.get(stop.id);
      if (localGeo && Number.isFinite(localGeo.lat) && Number.isFinite(localGeo.lng)) {
        return {
          ...stop,
          lat: localGeo.lat,
          lng: localGeo.lng,
          verified: localGeo.verified ?? true,
        };
      }
      if (supaMatch && Number.isFinite(supaMatch.lat) && Number.isFinite(supaMatch.lng)) {
        return {
          ...stop,
          lat: supaMatch.lat,
          lng: supaMatch.lng,
          verified: supaMatch.verified ?? true,
        };
      }
      return stop;
    });

    // If any stops have been explicitly classified (some verified, some unverified), show ONLY verified real corners
    const hasVerifiedClassification = baseWithUpdatedCoords.some(
      (s) => s.verified === false
    );
    return hasVerifiedClassification
      ? baseWithUpdatedCoords.filter((s) => s.verified === true)
      : baseWithUpdatedCoords;
  }, [supabaseStops, geocodedCoords]);

  // Filter helper
  const matchesFilter = (cat: TransitCategory) => {
    if (categoryFilter === "todos") return true;
    if (categoryFilter === "urbano") {
      return cat === "urbano" || cat === "suburbano";
    }
    return cat === categoryFilter;
  };

  const selectedLine = useMemo(
    () => snappedLines.find((r) => r.id === selectedLineId) ?? null,
    [snappedLines, selectedLineId]
  );

  const selectedLineStopIds = useMemo(() => {
    if (!selectedLine) return null;
    if (directionFilter === "ida") {
      return new Set(selectedLine.stops.map((st) => st.stopId));
    }
    if (
      directionFilter === "vuelta" &&
      selectedLine.returnStops &&
      selectedLine.returnStops.length > 0
    ) {
      return new Set(selectedLine.returnStops.map((st) => st.stopId));
    }
    const ids = new Set(selectedLine.stops.map((st) => st.stopId));
    if (selectedLine.returnStops) {
      for (const st of selectedLine.returnStops) {
        ids.add(st.stopId);
      }
    }
    return ids;
  }, [selectedLine, directionFilter]);

  const filteredRoutes = useMemo(() => {
    if (selectedLine) {
      return [selectedLine];
    }
    const q = searchQuery.trim().toLowerCase();
    return snappedLines.filter((r) => {
      if (!matchesFilter(r.category)) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.operator.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q)
      );
    });
  }, [snappedLines, selectedLine, categoryFilter, searchQuery]);

  const filteredStops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStops.filter((s) => {
      if (selectedLineStopIds) {
        if (!selectedLineStopIds.has(s.id)) return false;
      } else {
        const hasMatchingCat = s.categories.some((c) => matchesFilter(c));
        if (!hasMatchingCat) return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.locality.toLowerCase().includes(q) ||
        (s.landmarks?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allStops, selectedLineStopIds, categoryFilter, searchQuery]);

  const filteredBuses = useMemo(() => {
    const routeIds = new Set(filteredRoutes.map((r) => r.id));
    const q = searchQuery.trim().toLowerCase();
    return activeBuses.filter((b) => {
      if (directionFilter !== "ambos" && b.direction !== directionFilter) {
        return false;
      }
      if (selectedLine) {
        return (
          b.routeId === selectedLine.id ||
          b.routeCode.toLowerCase() === selectedLine.code.toLowerCase()
        );
      }
      if (routeIds.has(b.routeId)) return true;
      // Keep live real buses even if their line_id is custom, as long as filter/search matches
      if (b.id.startsWith("live-") && matchesFilter(b.category)) {
        if (!q) return true;
        return (
          b.routeCode.toLowerCase().includes(q) ||
          b.routeName.toLowerCase().includes(q) ||
          b.operator.toLowerCase().includes(q) ||
          b.destination.toLowerCase().includes(q)
        );
      }
      return false;
    });
  }, [
    activeBuses,
    filteredRoutes,
    selectedLine,
    categoryFilter,
    searchQuery,
    directionFilter,
  ]);

  const selectedStop = useMemo(
    () => allStops.find((s) => s.id === selectedStopId) ?? null,
    [allStops, selectedStopId]
  );

  const selectedBus = useMemo(
    () => activeBuses.find((b) => b.id === selectedBusId) ?? null,
    [activeBuses, selectedBusId]
  );

  const updateParadaUrl = (stopId: string | null) => {
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      if (stopId) {
        url.searchParams.set("parada", stopId);
      } else {
        url.searchParams.delete("parada");
      }
      window.history.replaceState(
        {},
        "",
        `${url.pathname}${url.search}${url.hash}`
      );
    } catch {
      // Ignore history API errors in restricted environments
    }
  };

  const updateLineaUrl = (lineId: string | null) => {
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      if (lineId) {
        url.searchParams.set("linea", lineId);
      } else {
        url.searchParams.delete("linea");
      }
      window.history.replaceState(
        {},
        "",
        `${url.pathname}${url.search}${url.hash}`
      );
    } catch {
      // Ignore history API errors in restricted environments
    }
  };

  const handleSelectLine = (lineId: string | null) => {
    const nextId = lineId && lineId === selectedLineId ? null : lineId;
    setSelectedLineId(nextId);
    updateLineaUrl(nextId);

    if (!nextId) return;

    const targetRoute = snappedLines.find((r) => r.id === nextId);
    if (!targetRoute) return;

    // Clear selected stop/bus if they don't belong to the newly filtered line
    const routeStopSet = new Set(targetRoute.stops.map((st) => st.stopId));
    if (selectedStopId && !routeStopSet.has(selectedStopId)) {
      setSelectedStopId(null);
      updateParadaUrl(null);
    }
    if (selectedBus && selectedBus.routeId !== targetRoute.id) {
      setSelectedBusId(null);
    }

    // Center camera smoothly on the selected line's bounding box midpoint
    if (targetRoute.coordinates.length > 0) {
      let minLng = Infinity;
      let maxLng = -Infinity;
      let minLat = Infinity;
      let maxLat = -Infinity;
      for (const [lng, lat] of targetRoute.coordinates) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
      const centerLng = (minLng + maxLng) / 2;
      const centerLat = (minLat + maxLat) / 2;
      const span = Math.max(maxLat - minLat, maxLng - minLng);
      const zoom = span > 0.08 ? 12.2 : span > 0.045 ? 12.8 : 13.4;
      setViewTarget({
        center: [centerLng, centerLat],
        zoom,
        nonce: Date.now(),
      });
    }
  };

  // Support direct link ?linea=<id|code> on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const rawLine = params.get("linea")?.trim().toLowerCase();
    if (!rawLine) return;
    const matched = RIVERA_ROUTES.find(
      (r) =>
        r.id.toLowerCase() === rawLine ||
        r.code.toLowerCase() === rawLine ||
        r.code.toLowerCase().replace(/^l/, "") === rawLine
    );
    if (matched) {
      setSelectedLineId(matched.id);
    }
  }, []);

  // Support direct link ?parada=<id> (waits until matching stop is loaded from Supabase if needed)
  useEffect(() => {
    if (appliedUrlStopRef.current || allStops.length === 0) return;
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const rawParam = params.get("parada")?.trim();
    if (!rawParam) {
      appliedUrlStopRef.current = true;
      return;
    }

    const normalize = (value: string) =>
      value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

    const normalizedParam = normalize(rawParam);
    const matched =
      allStops.find((s) => s.id === rawParam) ??
      allStops.find((s) => normalize(s.id) === normalizedParam) ??
      allStops.find((s) => normalize(s.name) === normalizedParam) ??
      allStops.find((s) => normalize(s.name).includes(normalizedParam));

    if (matched) {
      appliedUrlStopRef.current = true;
      setSelectedBusId(null);
      setSelectedStopId(matched.id);
      setMobileSheetExpanded(true);
      setViewTarget({
        center: [matched.lng, matched.lat],
        zoom: matched.zone === "ciudad" ? 15.5 : 12,
        nonce: Date.now(),
      });
    }
  }, [allStops]);

  const selectedStopArrivals = useMemo(() => {
    if (!selectedStop) return [];
    return getStopArrivals(
      selectedStop.id,
      activeBuses,
      new Date(tickNow),
      snappedLines,
      selectedStop
    );
  }, [selectedStop, activeBuses, tickNow, snappedLines]);

  const selectedStopUserDistanceMeters = useMemo(() => {
    if (!userLocation || !selectedStop) return null;
    return haversineMeters(
      userLocation.lat,
      userLocation.lng,
      selectedStop.lat,
      selectedStop.lng
    );
  }, [userLocation, selectedStop]);

  const handleFindNearestStop = () => {
    setLocationNotice(null);

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setLocationNotice(
        lang === "es"
          ? "Tu navegador no soporta ubicación GPS. Podés buscar tu parada manualmente."
          : "Seu navegador não suporta localização GPS. Você pode buscar sua parada manualmente."
      );
      return;
    }

    if (allStops.length === 0) {
      setLocationNotice(
        lang === "es"
          ? "Todavía estamos cargando las paradas. Intentá de nuevo en un segundo."
          : "Ainda estamos carregando as paradas. Tente novamente em um segundo."
      );
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        let nearest: TransitStop | null = null;
        let minMeters = Infinity;

        for (const stop of allStops) {
          const dist = haversineMeters(latitude, longitude, stop.lat, stop.lng);
          if (dist < minMeters) {
            minMeters = dist;
            nearest = stop;
          }
        }

        setIsLocating(false);

        if (!nearest) {
          setLocationNotice(
            lang === "es"
              ? "No pudimos encontrar una parada cercana."
              : "Não conseguimos encontrar uma parada próxima."
          );
          return;
        }

        setUserLocation({
          lat: latitude,
          lng: longitude,
          nearestStopId: nearest.id,
          distanceMeters: minMeters,
        });
        setSelectedBusId(null);
        setSelectedStopId(nearest.id);
        setMobileSheetExpanded(true);
        updateParadaUrl(nearest.id);
        setViewTarget({
          center: [nearest.lng, nearest.lat],
          zoom: 15.5,
          nonce: Date.now(),
        });
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationNotice(
            lang === "es"
              ? "No pudimos acceder a tu ubicación. Habilitá el GPS en tu navegador o buscá tu parada en el mapa."
              : "Não conseguimos acessar sua localização. Ative o GPS no navegador ou busque sua parada no mapa."
          );
        } else if (err.code === err.TIMEOUT) {
          setLocationNotice(
            lang === "es"
              ? "Tardó demasiado en obtener tu ubicación GPS. Intentá nuevamente al aire libre o buscá tu parada."
              : "Demorou muito para obter sua localização GPS. Tente novamente ou busque sua parada."
          );
        } else {
          setLocationNotice(
            lang === "es"
              ? "Ubicación no disponible en este momento. Podés elegir tu parada desde la lista o el mapa."
              : "Localização indisponível no momento. Você pode escolher sua parada na lista ou no mapa."
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 15000,
      }
    );
  };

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
    updateParadaUrl(stopId);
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
    updateParadaUrl(null);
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
    updateParadaUrl(report.id);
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
          stops={showStops ? filteredStops : []}
          routes={filteredRoutes}
          buses={showBuses ? filteredBuses : []}
          selectedStopId={selectedStopId}
          selectedBusId={selectedBusId}
          viewTarget={viewTarget}
          is3DMode={is3DMode}
          directionFilter={directionFilter}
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

          {supabaseHealth && (
            <div
              title={
                supabaseHealth.connected
                  ? `Supabase conectado (${supabaseHealth.projectHost ?? "cloud"}) • Paradas en nube: ${supabaseHealth.counts.stops + supabaseHealth.counts.citizenReports} (stops: ${supabaseHealth.counts.stops}, reportes: ${supabaseHealth.counts.citizenReports}, GPS vivos: ${supabaseHealth.counts.liveBuses})`
                  : `Supabase no conectado: ${supabaseHealth.error ?? "Sin conexión a la nube"}`
              }
              className={`flex items-center gap-1.5 px-2.5 py-2 rounded-2xl text-xs font-bold shadow-md backdrop-blur-md border ${
                supabaseHealth.connected
                  ? "bg-emerald-50/95 text-emerald-800 border-emerald-200"
                  : "bg-rose-50/95 text-rose-700 border-rose-200"
              }`}
            >
              <span>
                {supabaseHealth.connected
                  ? "☁️ Supabase OK"
                  : !supabaseHealth.configured
                  ? "☁️ Sin Supabase"
                  : "☁️ Error nube"}
              </span>
            </div>
          )}
        </div>

        {/* Right: Real vs Demo Toggle + Quick Links + Map View + Language + Citizen Map CTA */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Real + Demo vs Solo GPS Real Toggle */}
          <div className="flex items-center bg-white/92 backdrop-blur-md p-1 rounded-2xl shadow-md border border-slate-200">
            <button
              type="button"
              onClick={() => setBusDisplayMode("hybrid")}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                busDisplayMode === "hybrid"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {lang === "es" ? "Real + Demo" : "Real + Demo"}
            </button>
            <button
              type="button"
              onClick={() => setBusDisplayMode("real_only")}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors flex items-center gap-1.5 ${
                busDisplayMode === "real_only"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  liveBuses.length > 0
                    ? busDisplayMode === "real_only"
                      ? "bg-white animate-pulse"
                      : "bg-emerald-500 animate-pulse"
                    : "bg-slate-400"
                }`}
              />
              <span>
                {lang === "es" ? "Solo GPS Real" : "Só GPS Real"}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  busDisplayMode === "real_only"
                    ? "bg-emerald-700 text-white"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {liveBuses.length}
              </span>
            </button>
          </div>

          {/* Quick View Presets (desktop) */}
          <div className="hidden xl:flex items-center bg-white/92 backdrop-blur-md p-1 rounded-2xl shadow-md border border-slate-200">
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

          {/* 3D / 2D Map Perspective Toggle */}
          <button
            type="button"
            onClick={() => setIs3DMode((prev) => !prev)}
            title={
              is3DMode
                ? lang === "es"
                  ? "Cambiar a vista 2D plana"
                  : "Mudar para vista 2D plana"
                : lang === "es"
                ? "Activar vista 3D en perspectiva"
                : "Ativar vista 3D em perspectiva"
            }
            aria-pressed={is3DMode}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-extrabold shadow-md backdrop-blur-md border transition-colors ${
              is3DMode
                ? "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-500"
                : "bg-white/92 hover:bg-slate-100 text-slate-700 border-slate-200"
            }`}
          >
            {is3DMode ? (
              <>
                <Box className="w-3.5 h-3.5" />
                <span>3D</span>
              </>
            ) : (
              <>
                <Layers className="w-3.5 h-3.5 text-slate-600" />
                <span>2D</span>
              </>
            )}
          </button>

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
            className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg transition-colors"
          >
            <MapPinPlus className="w-4 h-4" />
            <span className="hidden sm:inline">
              {lang === "es" ? "Mapear parada" : "Mapear parada"}
            </span>
          </button>
        </div>
      </header>

      {/* Floating Map Controls Stack: Active Line Banner + Layer & Direction Toggles */}
      <div className="pointer-events-none fixed top-[68px] md:top-[64px] left-3 right-3 md:left-[412px] md:right-auto z-20 flex flex-col items-start gap-2 max-w-[calc(100vw-24px)]">
        {selectedLine && (
          <div className="pointer-events-auto flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-900/95 backdrop-blur-md text-white shadow-xl border border-slate-700/80 max-w-xl w-full sm:w-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="shrink-0 px-2.5 py-1 rounded-xl text-xs font-extrabold text-white shadow-sm"
                style={{ backgroundColor: selectedLine.color }}
              >
                {selectedLine.code}
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-xs sm:text-sm font-extrabold truncate">
                  {selectedLine.name}
                </p>
                <p className="text-[11px] text-slate-300 font-medium truncate">
                  {filteredStops.length}{" "}
                  {lang === "es" ? "paradas reales" : "paradas reais"} ·{" "}
                  {selectedLine.firstDeparture}–{selectedLine.lastDeparture} ·{" "}
                  <span className="text-white font-bold">━ Ida</span>{" "}
                  <span className="text-amber-300 font-bold">┄ Vuelta</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSelectLine(null)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>{lang === "es" ? "Ver todas" : "Ver todas"}</span>
            </button>
          </div>
        )}

        {/* Quick Layer Visibility & Direction Filter Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg">
          {/* Toggle Ómnibus */}
          <button
            type="button"
            onClick={() => setShowBuses((prev) => !prev)}
            aria-pressed={showBuses}
            title={
              showBuses
                ? lang === "es"
                  ? "Ocultar ómnibus del mapa"
                  : "Ocultar ônibus do mapa"
                : lang === "es"
                ? "Mostrar ómnibus en el mapa"
                : "Mostrar ônibus no mapa"
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
              showBuses
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-500 line-through hover:bg-slate-200"
            }`}
          >
            <Bus className="w-3.5 h-3.5" />
            <span>{lang === "es" ? "Ómnibus" : "Ônibus"}</span>
          </button>

          {/* Toggle Paradas */}
          <button
            type="button"
            onClick={() => setShowStops((prev) => !prev)}
            aria-pressed={showStops}
            title={
              showStops
                ? lang === "es"
                  ? "Ocultar paradas del mapa"
                  : "Ocultar paradas do mapa"
                : lang === "es"
                ? "Mostrar paradas en el mapa"
                : "Mostrar paradas no mapa"
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
              showStops
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-500 line-through hover:bg-slate-200"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{lang === "es" ? "Paradas" : "Paradas"}</span>
          </button>

          <span className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:inline-block" />

          {/* Direction Filter: Ambos / Solo Ida / Solo Vuelta */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-xl">
            {(
              [
                { id: "ambos", es: "Ida y Vuelta", pt: "Ida e Volta" },
                { id: "ida", es: "━ Solo Ida", pt: "━ Só Ida" },
                { id: "vuelta", es: "┄ Solo Vuelta", pt: "┄ Só Volta" },
              ] as const
            ).map((opt) => {
              const active = directionFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDirectionFilter(opt.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    active
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-700 hover:bg-white/80"
                  }`}
                >
                  {lang === "es" ? opt.es : opt.pt}
                </button>
              );
            })}
          </div>
        </div>
      </div>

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
              userDistanceMeters={selectedStopUserDistanceMeters}
              onBack={() => {
                setSelectedStopId(null);
                updateParadaUrl(null);
              }}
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
              {/* Prominent Nearest Stop CTA (Visible on Desktop & Mobile) */}
              <button
                type="button"
                onClick={handleFindNearestStop}
                disabled={isLocating}
                className="w-full mb-2.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 disabled:opacity-75 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                {isLocating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      {lang === "es" ? "Ubicando..." : "Localizando..."}
                    </span>
                  </>
                ) : (
                  <>
                    <LocateFixed className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === "es"
                        ? "📍 Mi parada más cercana"
                        : "📍 Minha parada mais próxima"}
                    </span>
                  </>
                )}
              </button>

              {locationNotice && (
                <div className="mb-2.5 px-3 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900 flex items-start justify-between gap-2">
                  <span>{locationNotice}</span>
                  <button
                    type="button"
                    onClick={() => setLocationNotice(null)}
                    aria-label="Cerrar aviso"
                    className="text-amber-700 hover:text-amber-950 shrink-0 mt-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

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
                        setSelectedLineId(null);
                        updateLineaUrl(null);
                        setCategoryFilter(tab.id);
                        if (tab.id === "rural_interior") {
                          handleCameraPreset("departamento");
                        } else if (tab.id === "urbano") {
                          handleCameraPreset("ciudad");
                        }
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        active && !selectedLineId
                          ? "bg-slate-900 text-white shadow-sm"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {lang === "es" ? tab.es : tab.pt}
                    </button>
                  );
                })}
              </div>

              {/* Single-Line Map Filter Chips */}
              <div className="mt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {lang === "es"
                      ? "Ver solo una línea en el mapa"
                      : "Ver apenas uma linha no mapa"}
                  </span>
                  {selectedLineId && (
                    <button
                      type="button"
                      onClick={() => handleSelectLine(null)}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-800"
                    >
                      {lang === "es" ? "Ver todas" : "Ver todas"}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => handleSelectLine(null)}
                    className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                      !selectedLineId
                        ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {lang === "es"
                      ? `Todas (${snappedLines.length})`
                      : `Todas (${snappedLines.length})`}
                  </button>
                  {snappedLines.map((line) => {
                    const isActive = selectedLineId === line.id;
                    const shortLabel = line.name.includes(":")
                      ? line.name.split(":")[1].trim()
                      : line.destination;
                    return (
                      <button
                        key={line.id}
                        type="button"
                        onClick={() => handleSelectLine(line.id)}
                        title={line.name}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          isActive
                            ? "text-white shadow-md scale-[1.02]"
                            : "bg-white text-slate-800 border-slate-200 hover:border-slate-400"
                        }`}
                        style={
                          isActive
                            ? {
                                backgroundColor: line.color,
                                borderColor: line.color,
                              }
                            : undefined
                        }
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: isActive ? "#ffffff" : line.color,
                          }}
                        />
                        <span className="font-extrabold">{line.code}</span>
                        <span className="max-w-[110px] truncate opacity-90">
                          {shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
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
                      {busDisplayMode === "real_only"
                        ? lang === "es"
                          ? `En vivo real: ${liveBuses.length}`
                          : `Ao vivo real: ${liveBuses.length}`
                        : lang === "es"
                        ? "Ómnibus en circulación"
                        : "Ônibus em circulação"}
                    </h2>
                    <span className="text-xs font-bold text-slate-500">
                      {filteredBuses.length}
                    </span>
                  </div>

                  {filteredBuses.length === 0 ? (
                    <div className="p-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-600 space-y-1.5">
                      <p className="font-semibold text-slate-700">
                        {lang === "es"
                          ? "No hay ómnibus con GPS real transmitiendo en este momento."
                          : "Nenhum ônibus com GPS real transmitindo neste momento."}
                      </p>
                      <Link
                        href="/chofer"
                        className="inline-flex items-center gap-1 text-teal-700 font-bold hover:underline"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        {lang === "es"
                          ? "Abrir Modo Chofer para transmitir →"
                          : "Abrir Modo Motorista para transmitir →"}
                      </Link>
                    </div>
                  ) : (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {filteredBuses.map((bus) => {
                        const src = TRACKING_SOURCE_META[bus.trackingSource];
                        const isLiveReal = bus.id.startsWith("live-");
                        return (
                          <button
                            key={bus.id}
                            type="button"
                            onClick={() => handleSelectBus(bus.id)}
                            className={`shrink-0 w-44 text-left p-2.5 rounded-2xl border transition-all shadow-sm ${
                              isLiveReal
                                ? "border-emerald-300 bg-emerald-50/50 hover:border-emerald-500"
                                : "border-slate-200 bg-white hover:border-blue-400"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1">
                                <span
                                  className="px-2 py-0.5 rounded-md text-[11px] font-extrabold text-white"
                                  style={{ backgroundColor: bus.color }}
                                >
                                  {bus.routeCode}
                                </span>
                                {isLiveReal && (
                                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase bg-emerald-600 text-white">
                                    REAL
                                  </span>
                                )}
                              </div>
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
                  )}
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
