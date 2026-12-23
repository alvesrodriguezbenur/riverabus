import {
  RIVERA_ROUTES,
  RIVERA_STOPS,
  TrackingSource,
  TransitCategory,
  TransitRoute,
  TransitStop,
} from "@/data/riveraTransitData";

export interface ActiveBus {
  id: string;
  routeId: string;
  routeCode: string;
  routeName: string;
  operator: string;
  category: TransitCategory;
  color: string;
  lat: number;
  lng: number;
  bearing: number;
  speedKmh: number;
  progress: number; // 0..1 along polyline
  direction: "ida" | "vuelta";
  trackingSource: TrackingSource;
  nextStopId: string;
  nextStopName: string;
  etaToNextStopMin: number;
  destination: string;
  lastUpdatedLabel: string;
}

export interface StopArrival {
  busId: string;
  routeId: string;
  routeCode: string;
  routeName: string;
  operator: string;
  category: TransitCategory;
  destination: string;
  etaMinutes: number;
  scheduledTime: string;
  trackingSource: TrackingSource;
  color: string;
  isRealLive?: boolean;
  distanceMeters?: number;
}

const EARTH_RADIUS_KM = 6371;

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  return haversineKm(lat1, lng1, lat2, lng2) * 1000;
}

function calculateBearing(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/**
 * Interpolates a coordinate along a GeoJSON LineString ([lng, lat][]) for t in [0, 1].
 */
export function interpolatePolyline(
  coords: [number, number][],
  t: number
): { lat: number; lng: number; bearing: number } {
  if (coords.length === 0) return { lat: -30.9025, lng: -55.5446, bearing: 0 };
  if (coords.length === 1) {
    return { lat: coords[0][1], lng: coords[0][0], bearing: 0 };
  }

  const clamped = Math.max(0, Math.min(1, t));
  const segmentLengths: number[] = [];
  let totalLength = 0;

  for (let i = 0; i < coords.length - 1; i++) {
    const len = haversineKm(
      coords[i][1],
      coords[i][0],
      coords[i + 1][1],
      coords[i + 1][0]
    );
    segmentLengths.push(len);
    totalLength += len;
  }

  if (totalLength === 0) {
    return { lat: coords[0][1], lng: coords[0][0], bearing: 0 };
  }

  const targetDist = clamped * totalLength;
  let accumulated = 0;

  for (let i = 0; i < segmentLengths.length; i++) {
    const segLen = segmentLengths[i];
    if (accumulated + segLen >= targetDist || i === segmentLengths.length - 1) {
      const localT = segLen > 0 ? (targetDist - accumulated) / segLen : 0;
      const [lng1, lat1] = coords[i];
      const [lng2, lat2] = coords[i + 1];
      return {
        lat: lat1 + (lat2 - lat1) * localT,
        lng: lng1 + (lng2 - lng1) * localT,
        bearing: calculateBearing(lat1, lng1, lat2, lng2),
      };
    }
    accumulated += segLen;
  }

  const last = coords[coords.length - 1];
  return { lat: last[1], lng: last[0], bearing: 0 };
}

function getStopById(stopId: string): TransitStop | undefined {
  return RIVERA_STOPS.find((s) => s.id === stopId);
}

function formatHHMM(date: Date): string {
  return date.toTimeString().slice(0, 5);
}

/**
 * Modulates linear progress [0..1] with gentle deceleration near each stop
 * so the simulated bus slows down realistically to pick up passengers and accelerates smoothly.
 */
function applyRealisticStopDwell(rawProgress: number, stopCount: number): {
  progress: number;
  speedFactor: number;
} {
  const n = Math.max(4, Math.min(28, stopCount));
  const phase = rawProgress * n;
  // Gentle sinusoidal dwell (~22% speed modulation near each stop)
  const modulated = rawProgress - Math.sin(phase * 2 * Math.PI) / (n * 2 * Math.PI) * 0.42;
  const clamped = Math.max(0, Math.min(1, modulated));
  // Derivative gives instantaneous speed factor (0.58 near stops .. 1.42 between stops)
  const speedFactor = 1 - 0.42 * Math.cos(phase * 2 * Math.PI);
  return { progress: clamped, speedFactor };
}

/**
 * Generates live & estimated active buses along every RiveraBus route.
 * Uses realistic real-time pacing synchronized to the Uruguay clock (UTC-3)
 * so each bus takes its actual scheduled duration (e.g. 30 minutes for Línea 1 Mandubí).
 */
export function getSimulatedActiveBuses(
  timestampMs: number,
  routes: TransitRoute[] = RIVERA_ROUTES
): ActiveBus[] {
  const buses: ActiveBus[] = [];

  // Current minutes since midnight in Uruguay time (UTC-3)
  const uyNowMs = timestampMs - 3 * 60 * 60 * 1000;
  const uyDate = new Date(uyNowMs);
  const uySecondsOfDay =
    uyDate.getUTCHours() * 3600 +
    uyDate.getUTCMinutes() * 60 +
    uyDate.getUTCSeconds() +
    uyDate.getUTCMilliseconds() / 1000;

  routes.forEach((route, routeIdx) => {
    // Urban routes run 2 simultaneous units (Ida + Vuelta, matching Micro Ltda. coche 1 & coche 2)
    const unitsCount = route.category === "urbano" ? 2 : 1;
    const realDurationSec = Math.max(1200, (route.durationMinutes || 30) * 60);

    for (let u = 0; u < unitsCount; u++) {
      const direction: "ida" | "vuelta" = u === 0 ? "ida" : "vuelta";

      // Synchronize to real clock (for Mandubí: departures at :30 every hour, 30 min trip -> progress 0..1 from :30 to :00, or continuous 30-min cycle)
      const isMandubi = route.id === "micro-l1";
      let rawProgress: number;
      if (isMandubi) {
        // Real 30-minute trips starting at :30 and :00 (coche 1 & coche 2)
        const offsetSec = u === 0 ? 0 : 120; // Slight natural 2-min traffic offset between coche 1 & 2
        rawProgress =
          (((uySecondsOfDay - 1800 + offsetSec) % realDurationSec) +
            realDurationSec) %
          realDurationSec /
          realDurationSec;
      } else {
        const phaseOffset = (routeIdx * 0.17 + u * 0.47) % 1;
        rawProgress =
          (((uySecondsOfDay / realDurationSec + phaseOffset) % 1) + 1) % 1;
      }

      const orderedCoords =
        direction === "ida"
          ? route.coordinates
          : route.returnCoordinates && route.returnCoordinates.length >= 2
          ? route.returnCoordinates
          : [...route.coordinates].reverse();

      const orderedStops =
        direction === "ida"
          ? route.stops
          : route.returnStops && route.returnStops.length >= 2
          ? route.returnStops
          : [...route.stops].reverse();

      const { progress: smoothProgress, speedFactor } = applyRealisticStopDwell(
        rawProgress,
        orderedStops.length
      );

      const { lat, lng, bearing } = interpolatePolyline(
        orderedCoords,
        smoothProgress
      );

      const totalRouteMinutes = Math.max(
        10,
        route.durationMinutes ||
          orderedStops[orderedStops.length - 1]?.offsetMinutes ||
          30
      );
      const elapsedMinutes = smoothProgress * totalRouteMinutes;

      let nextStopEntry = orderedStops[orderedStops.length - 1];
      let etaToNextStopMin = 2;

      for (const st of orderedStops) {
        const stopProgressMinutes =
          direction === "ida" || (route.returnStops && route.returnStops.length >= 2)
            ? st.offsetMinutes
            : totalRouteMinutes - st.offsetMinutes;

        if (stopProgressMinutes >= elapsedMinutes - 0.3) {
          nextStopEntry = st;
          etaToNextStopMin = Math.max(
            1,
            Math.round(stopProgressMinutes - elapsedMinutes)
          );
          break;
        }
      }

      const nextStopObj = getStopById(nextStopEntry.stopId);

      const trackingSource: TrackingSource = route.defaultTrackingSource;

      // Realistic urban bus speed in Rivera (~14-28 km/h depending on stops/traffic)
      const baseSpeed =
        route.category === "urbano"
          ? 22
          : route.category === "suburbano"
          ? 30
          : route.category === "rural_interior"
          ? 60
          : 74;
      const speedKmh = Math.max(
        6,
        Math.round(baseSpeed * speedFactor)
      );

      const lastUpdatedLabel =
        trackingSource === "gps_oficial"
          ? "Hace 4 seg"
          : trackingSource === "app_chofer"
          ? "Hace 12 seg"
          : trackingSource === "crowdsourcing"
          ? "Reportado hace 2 min"
          : isMandubi
          ? `Horario oficial (${u === 0 ? "Coche 2 Ida" : "Coche 1 Vuelta"})`
          : "Calculado por horario oficial";

      buses.push({
        id: `${route.id}-unit-${u + 1}`,
        routeId: route.id,
        routeCode: route.code,
        routeName: route.name,
        operator: route.operator,
        category: route.category,
        color: route.color,
        lat,
        lng,
        bearing,
        speedKmh,
        progress: rawProgress,
        direction,
        trackingSource,
        nextStopId: nextStopEntry.stopId,
        nextStopName: nextStopObj?.name ?? route.destination,
        etaToNextStopMin,
        destination: direction === "ida" ? route.destination : route.origin,
        lastUpdatedLabel,
      });
    }
  });

  return buses;
}

function isRealLiveBus(bus: ActiveBus): boolean {
  return (
    bus.id.startsWith("live-") ||
    ((bus.trackingSource === "app_chofer" ||
      bus.trackingSource === "gps_oficial") &&
      bus.lastUpdatedLabel.startsWith("GPS Real"))
  );
}

/**
 * Computes upcoming arrivals (ETA in minutes + scheduled time + tracking source) for a given stop.
 * Real GPS buses from Supabase (live_bus_pings) are always prioritized first with real distance & ETA.
 */
export function getStopArrivals(
  stopId: string,
  activeBuses: ActiveBus[],
  now: Date = new Date(),
  routes: TransitRoute[] = RIVERA_ROUTES,
  targetStopOverride?: TransitStop
): StopArrival[] {
  const targetStop = targetStopOverride ?? getStopById(stopId);
  if (!targetStop) return [];

  const realArrivals: StopArrival[] = [];
  const simulatedArrivals: StopArrival[] = [];
  const realRouteDestKeys = new Set<string>();

  // 1. Prioritize REAL GPS buses from Supabase (live_bus_pings), including custom/free driver lines
  const realBuses = activeBuses.filter(isRealLiveBus);
  realBuses.forEach((bus) => {
    const matchedRoute = routes.find((r) => r.id === bus.routeId);
    const routeServesStop = matchedRoute
      ? matchedRoute.stops.some((s) => s.stopId === stopId)
      : false;
    const distKm = haversineKm(bus.lat, bus.lng, targetStop.lat, targetStop.lng);

    // Show real GPS bus if its route serves this stop, OR if it's a custom/free line
    // (not in RIVERA_ROUTES) or any live bus near OSM/IDR/citizen stops (within 25 km, always covering < 6 km)
    if (!routeServesStop && distKm > 25) return;

    const distanceMeters = Math.max(0, Math.round(distKm * 1000));
    const etaMinutes = Math.max(
      1,
      Math.round((distKm / Math.max(18, bus.speedKmh)) * 60)
    );
    const arrivalDate = new Date(now.getTime() + etaMinutes * 60_000);
    const safeCode = bus.routeCode?.trim() || "LIBRE";
    const safeName = bus.routeName?.trim() || safeCode;
    const safeDestination = bus.destination?.trim() || safeName;

    realRouteDestKeys.add(`${bus.routeId}::${safeDestination}`);
    realArrivals.push({
      busId: bus.id,
      routeId: bus.routeId,
      routeCode: safeCode,
      routeName: safeName,
      operator: bus.operator?.trim() || "Operador Local",
      category: bus.category,
      destination: safeDestination,
      etaMinutes,
      scheduledTime: formatHHMM(arrivalDate),
      trackingSource: bus.trackingSource,
      color: bus.color || "#059669",
      isRealLive: true,
      distanceMeters,
    });
  });

  // 2. Simulated / scheduled arrivals for routes serving this stop
  routes.forEach((route) => {
    const idaOffset = route.stops.find((s) => s.stopId === stopId);
    const vueltaOffset = route.returnStops?.find((s) => s.stopId === stopId);
    if (!idaOffset && !vueltaOffset) return;

    const totalDuration = Math.max(
      15,
      route.durationMinutes ||
        route.stops[route.stops.length - 1]?.offsetMinutes ||
        30
    );

    const matchingBuses = activeBuses.filter(
      (b) => b.routeId === route.id && !isRealLiveBus(b)
    );

    matchingBuses.forEach((bus) => {
      let targetMinute: number | null = null;
      if (bus.direction === "ida") {
        targetMinute = idaOffset ? idaOffset.offsetMinutes : null;
      } else if (route.returnStops && route.returnStops.length > 0) {
        targetMinute = vueltaOffset ? vueltaOffset.offsetMinutes : null;
      } else if (idaOffset) {
        targetMinute = totalDuration - idaOffset.offsetMinutes;
      }

      if (targetMinute === null) return;

      const busMinute = bus.progress * totalDuration;

      let etaMinutes: number;
      if (targetMinute >= busMinute) {
        etaMinutes = Math.max(1, Math.round(targetMinute - busMinute));
      } else {
        // Bus already passed this stop; estimate next cycle based on frequency
        etaMinutes = Math.max(
          3,
          Math.round(
            route.frequencyMinutes -
              ((busMinute - targetMinute) % route.frequencyMinutes)
          )
        );
      }

      // Refine ETA slightly with straight-line distance when very close
      const distKm = haversineKm(bus.lat, bus.lng, targetStop.lat, targetStop.lng);
      if (distKm < 0.8 && targetMinute >= busMinute) {
        etaMinutes = Math.max(
          1,
          Math.round((distKm / Math.max(15, bus.speedKmh)) * 60)
        );
      }

      const arrivalDate = new Date(now.getTime() + etaMinutes * 60_000);

      simulatedArrivals.push({
        busId: bus.id,
        routeId: route.id,
        routeCode: route.code,
        routeName: route.name,
        operator: route.operator,
        category: route.category,
        destination: bus.destination,
        etaMinutes,
        scheduledTime: formatHHMM(arrivalDate),
        trackingSource: bus.trackingSource,
        color: route.color,
        isRealLive: false,
        distanceMeters: Math.max(0, Math.round(distKm * 1000)),
      });
    });

    // Ensure at least one scheduled departure appears even if frequency is long
    const hasRealOnRoute = realBuses.some((b) => b.routeId === route.id);
    if (matchingBuses.length === 0 && !hasRealOnRoute) {
      const fallbackEta = Math.min(route.frequencyMinutes, 45);
      const arrivalDate = new Date(now.getTime() + fallbackEta * 60_000);
      simulatedArrivals.push({
        busId: `${route.id}-sched`,
        routeId: route.id,
        routeCode: route.code,
        routeName: route.name,
        operator: route.operator,
        category: route.category,
        destination: route.destination,
        etaMinutes: fallbackEta,
        scheduledTime: formatHHMM(arrivalDate),
        trackingSource: "estimado_horario",
        color: route.color,
        isRealLive: false,
      });
    }
  });

  // Deduplicate simulated arrivals by routeId+destination (skipping any covered by a real GPS bus)
  const bestSimulatedByKey = new Map<string, StopArrival>();
  for (const item of simulatedArrivals) {
    const key = `${item.routeId}::${item.destination}`;
    if (realRouteDestKeys.has(key)) continue;
    const existing = bestSimulatedByKey.get(key);
    if (!existing || item.etaMinutes < existing.etaMinutes) {
      bestSimulatedByKey.set(key, item);
    }
  }

  const sortedReal = realArrivals.sort((a, b) => a.etaMinutes - b.etaMinutes);
  const sortedSimulated = Array.from(bestSimulatedByKey.values()).sort(
    (a, b) => a.etaMinutes - b.etaMinutes
  );

  return [...sortedReal, ...sortedSimulated];
}
