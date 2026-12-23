import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

// Descarga en 1 sola consulta todas las calles con nombre dentro de Ciudad de Rivera (Uruguay)
const RIVERA_STREETS_QUERY = `[out:json][timeout:25];
area["ISO3166-2"="UY-RV"]->.rivera;
way["highway"]["name"](area.rivera)(-30.985,-55.620,-30.875,-55.500);
out body;
>;
out skel qt;`;

interface StopInput {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

interface OsmNode {
  type: "node";
  id: number;
  lat: number;
  lon: number;
}

interface OsmWay {
  type: "way";
  id: number;
  nodes?: number[];
  tags?: { name?: string; highway?: string };
}

interface StreetGraphCache {
  fetchedAt: number;
  streets: Map<string, { rawName: string; tokens: string[]; nodeIds: number[] }>;
  nodes: Map<number, { lat: number; lng: number }>;
  allStreetNodes: { lat: number; lng: number }[];
}

let cachedGraph: StreetGraphCache | null = null;
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

const STOP_WORDS = new Set([
  "av", "avda", "avenida", "calle", "cno", "camino", "bvar", "bulevar", "bv",
  "dr", "dra", "gral", "general", "cnel", "coronel", "pres", "presidente",
  "pte", "prof", "ing", "esc", "escuela", "plaza", "pza", "de", "del", "la",
  "las", "los", "el", "y", "e", "n", "nro", "no", "mon", "mons", "monsenor",
  "hnos", "hermanos", "sta", "santa", "santo", "san", "ruta", "pasaje", "pje",
]);

function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function significantTokens(input: string): string[] {
  const norm = normalizeText(input);
  return norm
    .split(" ")
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function distMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function getRiveraStreetGraph(): Promise<StreetGraphCache> {
  if (cachedGraph && Date.now() - cachedGraph.fetchedAt < CACHE_TTL_MS) {
    return cachedGraph;
  }

  let lastError = "sin respuesta";

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 24000);
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          Accept: "application/json",
          "User-Agent": "RiveraBus/1.0 (+https://riverabus.vercel.app)",
        },
        body: `data=${encodeURIComponent(RIVERA_STREETS_QUERY)}`,
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timeoutId);

      const text = await resp.text();
      if (!resp.ok || !text.trim().startsWith("{")) {
        lastError = `${endpoint}: HTTP ${resp.status}`;
        continue;
      }

      const data = JSON.parse(text) as { elements?: (OsmNode | OsmWay)[] };
      if (!Array.isArray(data.elements)) continue;

      const nodes = new Map<number, { lat: number; lng: number }>();
      const streets = new Map<
        string,
        { rawName: string; tokens: string[]; nodeIds: number[] }
      >();

      for (const el of data.elements) {
        if (el.type === "node" && typeof el.lat === "number" && typeof el.lon === "number") {
          nodes.set(el.id, { lat: el.lat, lng: el.lon });
        }
      }

      const usedNodeIds = new Set<number>();
      for (const el of data.elements) {
        if (el.type === "way" && el.tags?.name && Array.isArray(el.nodes)) {
          const norm = normalizeText(el.tags.name);
          if (!norm) continue;
          const existing = streets.get(norm);
          const validIds = el.nodes.filter((nid) => nodes.has(nid));
          validIds.forEach((nid) => usedNodeIds.add(nid));
          if (existing) {
            existing.nodeIds.push(...validIds);
          } else {
            streets.set(norm, {
              rawName: el.tags.name,
              tokens: significantTokens(el.tags.name),
              nodeIds: [...validIds],
            });
          }
        }
      }

      const allStreetNodes: { lat: number; lng: number }[] = [];
      for (const nid of usedNodeIds) {
        const pt = nodes.get(nid);
        if (pt) allStreetNodes.push(pt);
      }

      cachedGraph = {
        fetchedAt: Date.now(),
        streets,
        nodes,
        allStreetNodes,
      };
      return cachedGraph;
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err instanceof Error ? err.message : "error de red";
    }
  }

  throw new Error(`No se pudo descargar el callejero de Rivera desde OpenStreetMap (${lastError})`);
}

function findMatchingStreets(
  part: string,
  graph: StreetGraphCache
): { rawName: string; nodeIds: number[] }[] {
  const norm = normalizeText(part);
  if (!norm) return [];

  // 1. Exact normalized match
  const exact = graph.streets.get(norm);
  if (exact) return [exact];

  // 2. Significant token matching (handles "F. Serralta" -> "Feliciano Serralta", "A. Saravia" -> "Aparicio Saravia")
  const tokens = significantTokens(part);
  if (tokens.length === 0) return [];

  const scored: { street: { rawName: string; nodeIds: number[] }; score: number }[] = [];
  for (const [sNorm, st] of graph.streets.entries()) {
    let hits = 0;
    for (const tk of tokens) {
      if (st.tokens.includes(tk)) {
        hits += 2;
      } else if (tk.length >= 4 && sNorm.includes(tk)) {
        hits += 1.5;
      }
    }
    if (hits > 0) {
      const ratio = hits / (tokens.length * 2);
      if (ratio >= 0.45) {
        scored.push({ street: st, score: ratio * 10 + hits });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map((x) => x.street);
}

function nearestNodeTo(
  targetLat: number,
  targetLng: number,
  candidates: { lat: number; lng: number }[]
): { lat: number; lng: number } | null {
  let best: { lat: number; lng: number } | null = null;
  let bestDist = Infinity;
  for (const pt of candidates) {
    const d = distMeters(targetLat, targetLng, pt.lat, pt.lng);
    if (d < bestDist) {
      bestDist = d;
      best = pt;
    }
  }
  return best;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { stops?: StopInput[] };
    const stops = body?.stops;
    if (!Array.isArray(stops) || stops.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Se requiere un listado de paradas" },
        { status: 400 }
      );
    }

    const graph = await getRiveraStreetGraph();

    let exactCorners = 0;
    let streetMatches = 0;
    let snappedToNearestRoad = 0;

    const results = stops.map((st) => {
      // Split intersection like "A. Saravia - G. Pérez" or "Ceballos y Sarandí"
      const parts = st.name
        .split(/\s*[-–/]\s*|\s+y\s+/i)
        .map((p) => p.trim())
        .filter(Boolean);

      if (parts.length >= 2) {
        const matchesA = findMatchingStreets(parts[0], graph);
        const matchesB = findMatchingStreets(parts[1], graph);

        // Priority 1: Shared node or closest node pair (< 75m) between Street A and Street B
        if (matchesA.length > 0 && matchesB.length > 0) {
          let bestPt: { lat: number; lng: number } | null = null;
          let bestPairDist = Infinity;

          for (const stA of matchesA) {
            const setA = new Set(stA.nodeIds);
            for (const stB of matchesB) {
              // Fast exact shared node check
              for (const nid of stB.nodeIds) {
                if (setA.has(nid)) {
                  const pt = graph.nodes.get(nid);
                  if (pt) {
                    bestPt = pt;
                    bestPairDist = 0;
                    break;
                  }
                }
              }
              if (bestPairDist === 0) break;

              // Otherwise closest pair of nodes between both streets (e.g. dual carriageway / roundabout)
              for (const nidA of stA.nodeIds) {
                const ptA = graph.nodes.get(nidA);
                if (!ptA) continue;
                for (const nidB of stB.nodeIds) {
                  const ptB = graph.nodes.get(nidB);
                  if (!ptB) continue;
                  const d = distMeters(ptA.lat, ptA.lng, ptB.lat, ptB.lng);
                  if (d < bestPairDist) {
                    bestPairDist = d;
                    bestPt = {
                      lat: (ptA.lat + ptB.lat) / 2,
                      lng: (ptA.lng + ptB.lng) / 2,
                    };
                  }
                }
              }
            }
            if (bestPairDist === 0) break;
          }

          if (bestPt && bestPairDist <= 80) {
            exactCorners += 1;
            return {
              id: st.id,
              lat: Number(bestPt.lat.toFixed(6)),
              lng: Number(bestPt.lng.toFixed(6)),
              quality: "exact_corner" as const,
            };
          }
        }

        // Priority 2: Match at least Street A (or Street B) and pick the real street node closest to the stop's corridor
        const singleMatches = matchesA.length > 0 ? matchesA : matchesB;
        if (singleMatches.length > 0) {
          const pts = singleMatches[0].nodeIds
            .map((nid) => graph.nodes.get(nid))
            .filter((p): p is { lat: number; lng: number } => Boolean(p));
          const pt = nearestNodeTo(st.lat, st.lng, pts);
          if (pt) {
            streetMatches += 1;
            return {
              id: st.id,
              lat: Number(pt.lat.toFixed(6)),
              lng: Number(pt.lng.toFixed(6)),
              quality: "street_match" as const,
            };
          }
        }
      } else if (parts.length === 1) {
        const matches = findMatchingStreets(parts[0], graph);
        if (matches.length > 0) {
          const pts = matches[0].nodeIds
            .map((nid) => graph.nodes.get(nid))
            .filter((p): p is { lat: number; lng: number } => Boolean(p));
          const pt = nearestNodeTo(st.lat, st.lng, pts);
          if (pt) {
            streetMatches += 1;
            return {
              id: st.id,
              lat: Number(pt.lat.toFixed(6)),
              lng: Number(pt.lng.toFixed(6)),
              quality: "street_match" as const,
            };
          }
        }
      }

      // Priority 3: Snap to nearest real street node in Rivera (guarantees 0 stops in empty fields)
      const nearestRoad = nearestNodeTo(st.lat, st.lng, graph.allStreetNodes);
      snappedToNearestRoad += 1;
      return {
        id: st.id,
        lat: Number((nearestRoad?.lat ?? st.lat).toFixed(6)),
        lng: Number((nearestRoad?.lng ?? st.lng).toFixed(6)),
        quality: "road_snap" as const,
      };
    });

    return NextResponse.json({
      ok: true,
      streetsIndexed: graph.streets.size,
      stats: {
        total: results.length,
        exactCorners,
        streetMatches,
        snappedToNearestRoad,
      },
      results,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Error al geocodificar esquinas de Rivera",
      },
      { status: 502 }
    );
  }
}
