import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

// Descarga en 1 sola consulta todas las calles + POIs (escuelas, liceos, plazas, clubes, policlínicas) de Ciudad de Rivera (Uruguay)
const RIVERA_STREETS_AND_POIS_QUERY = `[out:json][timeout:25];
area["ISO3166-2"="UY-RV"]->.rivera;
(
  way["highway"]["name"](area.rivera)(-30.970,-55.610,-30.878,-55.508);
  node["name"](area.rivera)(-30.970,-55.610,-30.878,-55.508);
  way["name"]["amenity"](area.rivera)(-30.970,-55.610,-30.878,-55.508);
  way["name"]["leisure"](area.rivera)(-30.970,-55.610,-30.878,-55.508);
  way["name"]["building"](area.rivera)(-30.970,-55.610,-30.878,-55.508);
  way["name"]["healthcare"](area.rivera)(-30.970,-55.610,-30.878,-55.508);
);
out body center;
>;
out skel qt;`;

interface StopInput {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  nodes?: number[];
  tags?: Record<string, string>;
}

interface StreetRecord {
  rawName: string;
  normName: string;
  tokens: string[];
  allWords: string[];
  nodeIds: number[];
}

interface PoiRecord {
  rawName: string;
  normName: string;
  tokens: string[];
  numbers: string[];
  lat: number;
  lng: number;
}

interface StreetGraphCache {
  fetchedAt: number;
  streets: Map<string, StreetRecord>;
  pois: PoiRecord[];
  nodes: Map<number, { lat: number; lng: number }>;
  allStreetNodes: { lat: number; lng: number }[];
}

let cachedGraph: StreetGraphCache | null = null;
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

const STOP_WORDS = new Set([
  "av", "avda", "avenida", "calle", "cno", "camino", "bvar", "bulevar", "bv",
  "dr", "dra", "doctor", "doctora", "gral", "general", "cnel", "coronel",
  "pres", "presidente", "pte", "brig", "brigadier", "prof", "ing",
  "don", "dona", "de", "del", "la", "las", "los", "el", "y", "e",
  "n", "nro", "no", "mon", "mons", "monsenor", "hnos", "hermanos",
  "sta", "santa", "santo", "san", "pasaje", "pje",
]);

// Known Rivera street abbreviations & spelling variants used by Micro Ltda. vs OpenStreetMap
const RIVERA_ALIASES: [RegExp, string][] = [
  [/\bdamboriarena\b/g, "damborearena"],
  [/\bespaltes\b/g, "espalter"],
  [/\bmendoca\b/g, "mendoza"],
  [/\bvazquez\b/g, "vasquez"],
  [/\bgarragorry\b/g, "garragorri"],
  [/\bhofman\b/g, "hoffmann"],
  [/\bcuencas\b/g, "cuenca"],
  [/\bpachiarotti\b/g, "pacchiarotti"],
  [/\bj\s+b\s+y\s+ordonez\b/g, "jose batlle y ordonez"],
  [/\bb\s+y\s+ordonez\b/g, "batlle y ordonez"],
  [/\bf\s+a\s+(de\s+)?figueroa\b/g, "francisco acuna de figueroa"],
  [/\bl\s+a\s+(de\s+)?herrera\b/g, "luis alberto de herrera"],
  [/\bl\s+b\s+berres\b/g, "luis batlle berres"],
  [/\bo\s+d\s+gestido\b/g, "oscar diego gestido"],
  [/\bj\s+e\s+rodo\b/g, "jose enrique rodo"],
  [/\bj\s+p\s+varela\b/g, "jose pedro varela"],
  [/\ba\s+saravia\b/g, "aparicio saravia"],
  [/\bf\s+serralta\b/g, "florencio serralta"],
  [/\bm\s+oribe\b/g, "manuel oribe"],
  [/\bb\s+freitas\b/g, "bernardino freitas"],
  [/\bf\s+munoz\b/g, "faustino munoz"],
  [/\ba\s+lussich\b/g, "antonio lussich"],
  [/\bp\s+harris\b/g, "paul harris"],
  [/\bj\s+de\s+ibarbourou\b/g, "juana de ibarbourou"],
  [/\bm\s+barreiro\b/g, "miguel barreiro"],
  [/\bd\s+lamas\b/g, "diego lamas"],
  [/\bc\s+reyles\b/g, "carlos reyles"],
  [/\ba\s+nieto\s+clavera\b/g, "alberto nieto clavera"],
  [/\bpolocastro\b/g, "polocastro"],
];

function normalizeText(input: string): string {
  let out = input
    .replace(/[º°]/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const [pattern, replacement] of RIVERA_ALIASES) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, " ").trim();
}

function significantTokens(input: string): string[] {
  const norm = normalizeText(input);
  return norm
    .split(" ")
    .filter((t) => (t.length >= 2 || /^\d+$/.test(t)) && !STOP_WORDS.has(t));
}

function extractInitials(input: string): string[] {
  const norm = normalizeText(input);
  return norm.split(" ").filter((t) => t.length === 1 && /[a-z]/.test(t));
}

function extractNumbers(input: string): string[] {
  const norm = normalizeText(input);
  return norm.match(/\d+/g) ?? [];
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[b.length];
}

function tokenMatches(queryTk: string, candidateTk: string): number {
  if (queryTk === candidateTk) return 2.5;
  if (queryTk.length >= 4 && candidateTk.startsWith(queryTk)) return 2.0;
  if (candidateTk.length >= 4 && queryTk.startsWith(candidateTk)) return 1.8;
  if (queryTk.length >= 5 && candidateTk.length >= 5) {
    const maxDist = queryTk.length >= 8 ? 2 : 1;
    const dist = levenshtein(queryTk, candidateTk);
    if (dist <= maxDist) return dist === 1 ? 2.0 : 1.6;
  }
  return 0;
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

function splitIntersectionName(rawName: string): string[] {
  // 1. Protect "Batlle y Ordóñez" / "B. y Ordóñez" from being split on " y "
  const protectedName = rawName.replace(
    /\b(batlle|b\.?)\s+y\s+(ord[oó]ñez|ordonez)\b/gi,
    "$1 __Y__ $2"
  );

  // 2. First split on explicit dash or slash separators ("A. Saravia - G. Pérez")
  let parts = protectedName
    .split(/\s*[-–/]\s*/)
    .map((p) => p.replace(/__Y__/g, "y").trim())
    .filter(Boolean);

  // 3. Only if there was no dash/slash, split on " y " ("Atilio Paiva Olivera y Francisco Acuña de Figueroa")
  if (parts.length === 1) {
    const byY = protectedName
      .split(/\s+y\s+/i)
      .map((p) => p.replace(/__Y__/g, "y").trim())
      .filter(Boolean);
    if (byY.length >= 2) {
      parts = byY;
    }
  }

  return parts;
}

async function getRiveraStreetGraph(): Promise<StreetGraphCache> {
  if (cachedGraph && Date.now() - cachedGraph.fetchedAt < CACHE_TTL_MS) {
    return cachedGraph;
  }

  let lastError = "sin respuesta";

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          Accept: "application/json",
          "User-Agent": "RiveraBus/1.0 (+https://riverabus.vercel.app)",
        },
        body: `data=${encodeURIComponent(RIVERA_STREETS_AND_POIS_QUERY)}`,
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timeoutId);

      const text = await resp.text();
      if (!resp.ok || !text.trim().startsWith("{")) {
        lastError = `${endpoint}: HTTP ${resp.status}`;
        continue;
      }

      const data = JSON.parse(text) as { elements?: OsmElement[] };
      if (!Array.isArray(data.elements)) continue;

      const nodes = new Map<number, { lat: number; lng: number }>();
      const streets = new Map<string, StreetRecord>();
      const pois: PoiRecord[] = [];
      const seenPoiKeys = new Set<string>();

      for (const el of data.elements) {
        if (el.type === "node" && typeof el.lat === "number" && typeof el.lon === "number") {
          nodes.set(el.id, { lat: el.lat, lng: el.lon });
        }
      }

      const usedNodeIds = new Set<number>();
      for (const el of data.elements) {
        const name = el.tags?.name?.trim();
        if (!name) continue;

        // Index named streets
        if (el.type === "way" && el.tags?.highway && Array.isArray(el.nodes)) {
          const norm = normalizeText(name);
          if (!norm) continue;
          const existing = streets.get(norm);
          const validIds = el.nodes.filter((nid) => nodes.has(nid));
          validIds.forEach((nid) => usedNodeIds.add(nid));
          if (existing) {
            existing.nodeIds.push(...validIds);
          } else {
            streets.set(norm, {
              rawName: name,
              normName: norm,
              tokens: significantTokens(name),
              allWords: norm.split(" ").filter(Boolean),
              nodeIds: [...validIds],
            });
          }
          continue;
        }

        // Index named POIs (schools, liceos, plazas, clubs, policlinics, UTEC, landmarks)
        const lat = el.type === "node" ? el.lat : el.center?.lat;
        const lng = el.type === "node" ? el.lon : el.center?.lon;
        if (typeof lat === "number" && typeof lng === "number") {
          const norm = normalizeText(name);
          if (!norm) continue;
          const dedupKey = `${norm}|${lat.toFixed(4)}|${lng.toFixed(4)}`;
          if (seenPoiKeys.has(dedupKey)) continue;
          seenPoiKeys.add(dedupKey);
          pois.push({
            rawName: name,
            normName: norm,
            tokens: significantTokens(name),
            numbers: extractNumbers(name),
            lat,
            lng,
          });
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
        pois,
        nodes,
        allStreetNodes,
      };
      return cachedGraph;
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err instanceof Error ? err.message : "error de red";
    }
  }

  throw new Error(
    `No se pudo descargar el callejero de Rivera desde OpenStreetMap (${lastError})`
  );
}

function findMatchingStreets(
  part: string,
  graph: StreetGraphCache
): StreetRecord[] {
  const norm = normalizeText(part);
  if (!norm) return [];

  const exact = graph.streets.get(norm);
  if (exact) return [exact];

  const tokens = significantTokens(part);
  if (tokens.length === 0) return [];
  const initials = extractInitials(part);
  const queryNums = extractNumbers(part);

  const scored: { street: StreetRecord; score: number }[] = [];

  for (const st of graph.streets.values()) {
    // If query specifies a street/route number (e.g. "Ruta 5", "19 de Junio"), require number match
    if (queryNums.length > 0) {
      const stNums = extractNumbers(st.rawName);
      const hasAllNums = queryNums.every((n) => stNums.includes(n));
      if (!hasAllNums) continue;
    }

    let totalScore = 0;
    let matchedTokens = 0;

    for (const tk of tokens) {
      let bestTkScore = 0;
      for (const candTk of st.tokens) {
        const s = tokenMatches(tk, candTk);
        if (s > bestTkScore) bestTkScore = s;
      }
      if (bestTkScore > 0) {
        matchedTokens += 1;
        totalScore += bestTkScore;
      }
    }

    if (matchedTokens === 0) continue;

    // Require strong token coverage (especially the surname / main token)
    const coverage = matchedTokens / tokens.length;
    if (coverage < 0.5) continue;

    // Bonus if leading initials match candidate's first names (e.g., "A. Saravia" -> "Aparicio Saravia")
    let initialBonus = 0;
    for (const init of initials) {
      if (st.allWords.some((w) => w.length >= 3 && w.startsWith(init))) {
        initialBonus += 1.2;
      }
    }

    scored.push({
      street: st,
      score: coverage * 12 + totalScore + initialBonus,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 10).map((x) => x.street);
}

function findMatchingPoi(
  rawName: string,
  graph: StreetGraphCache
): { lat: number; lng: number; matchedName: string } | null {
  const norm = normalizeText(rawName);
  if (!norm) return null;

  // Never guess generic unnamed codes like "Parada R167" or "Barrio"
  if (/^parada\s+r\d+$/i.test(norm) || norm === "barrio" || norm === "centro") {
    return null;
  }

  const tokens = significantTokens(rawName);
  if (tokens.length === 0) return null;
  const queryNums = extractNumbers(rawName);

  let best: { poi: PoiRecord; score: number } | null = null;

  for (const poi of graph.pois) {
    if (poi.normName === norm) {
      return { lat: poi.lat, lng: poi.lng, matchedName: poi.rawName };
    }

    // Strict number matching for numbered institutions ("Escuela 45" must NOT match "Escuela 54")
    if (queryNums.length > 0) {
      const hasAllNums = queryNums.every((n) => poi.numbers.includes(n));
      if (!hasAllNums) continue;
    }

    let score = 0;
    let matched = 0;
    for (const tk of tokens) {
      let bestTk = 0;
      for (const cand of poi.tokens) {
        const s = tokenMatches(tk, cand);
        if (s > bestTk) bestTk = s;
      }
      if (bestTk > 0) {
        matched += 1;
        score += bestTk;
      }
    }

    const coverage = matched / tokens.length;
    // Require high precision so we never place a stop at a wrong landmark
    const minCoverage = tokens.length === 1 ? 1.0 : 0.75;
    if (coverage >= minCoverage && score >= (tokens.length === 1 ? 2.5 : 3.5)) {
      const total = coverage * 10 + score;
      if (!best || total > best.score) {
        best = { poi, score: total };
      }
    }
  }

  if (best) {
    return {
      lat: best.poi.lat,
      lng: best.poi.lng,
      matchedName: best.poi.rawName,
    };
  }
  return null;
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
    let exactPois = 0;
    let streetMatches = 0;
    let snappedToNearestRoad = 0;

    const results = stops.map((st) => {
      const parts = splitIntersectionName(st.name);

      if (parts.length >= 2) {
        const matchesA = findMatchingStreets(parts[0], graph);
        const matchesB = findMatchingStreets(parts[1], graph);

        // Priority 1: Shared node or closest node pair (<= 110m for boulevards/roundabouts)
        if (matchesA.length > 0 && matchesB.length > 0) {
          let bestPt: { lat: number; lng: number } | null = null;
          let bestPairDist = Infinity;

          for (const stA of matchesA) {
            const setA = new Set(stA.nodeIds);
            for (const stB of matchesB) {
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

          if (bestPt && bestPairDist <= 110) {
            exactCorners += 1;
            return {
              id: st.id,
              lat: Number(bestPt.lat.toFixed(6)),
              lng: Number(bestPt.lng.toFixed(6)),
              quality: "exact_corner" as const,
            };
          }
        }

        // Priority 2: Match at least Street A (or Street B) - marked unverified so it stays hidden until confirmed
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
        // Priority 1B: Named POI in Rivera (Schools, Liceos, UTEC, Plazas, Clubs, Policlinics, Landmarks)
        const poi = findMatchingPoi(parts[0], graph);
        if (poi) {
          exactPois += 1;
          exactCorners += 1;
          return {
            id: st.id,
            lat: Number(poi.lat.toFixed(6)),
            lng: Number(poi.lng.toFixed(6)),
            quality: "exact_corner" as const,
          };
        }

        // Single street name without cross street -> street_match (pending manual corner)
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

      // Priority 3: Snap to nearest real street node (marked unverified -> hidden from public map)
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
      poisIndexed: graph.pois.length,
      stats: {
        total: results.length,
        exactCorners,
        exactPois,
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
