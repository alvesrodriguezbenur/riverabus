import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Caché en memoria del servidor para evitar repetir llamadas idénticas a OSRM
const routeCache = new Map<string, [number, number][]>();

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { coords?: [number, number][] };
    const coords = body?.coords;

    if (!Array.isArray(coords) || coords.length < 2 || coords.length > 25) {
      return NextResponse.json(
        { ok: false, error: "Se requieren entre 2 y 25 coordenadas [lng, lat]" },
        { status: 400 }
      );
    }

    const coordStr = coords
      .map(([lng, lat]) => `${Number(lng).toFixed(5)},${Number(lat).toFixed(5)}`)
      .join(";");

    const cached = routeCache.get(coordStr);
    if (cached) {
      return NextResponse.json({ ok: true, coordinates: cached, cached: true });
    }

    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const resp = await fetch(url, {
      headers: {
        "User-Agent": "RiveraBus/1.0 (+https://riverabus.vercel.app)",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!resp.ok) {
      return NextResponse.json(
        { ok: false, error: `OSRM HTTP ${resp.status}`, coordinates: coords },
        { status: 200 }
      );
    }

    const data = (await resp.json()) as {
      routes?: { geometry?: { coordinates?: [number, number][] } }[];
    };

    const snapped = data.routes?.[0]?.geometry?.coordinates;
    if (Array.isArray(snapped) && snapped.length >= 2) {
      routeCache.set(coordStr, snapped);
      return NextResponse.json({ ok: true, coordinates: snapped, cached: false });
    }

    return NextResponse.json({ ok: false, coordinates: coords }, { status: 200 });
  } catch {
    return NextResponse.json(
      { ok: false, error: "No se pudo consultar OSRM" },
      { status: 200 }
    );
  }
}
