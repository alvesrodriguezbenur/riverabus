import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

// Bounding box del Departamento de Rivera, Uruguay (sur, oeste, norte, este)
const OVERPASS_RIVERA_QUERY = `[out:json][timeout:25];
(
  node["highway"="bus_stop"](-32.15,-56.20,-30.80,-54.45);
  node["public_transport"="platform"](-32.15,-56.20,-30.80,-54.45);
  node["amenity"="bus_station"](-32.15,-56.20,-30.80,-54.45);
);
out body;`;

export async function GET() {
  const errors: string[] = [];

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 22000);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          Accept: "application/json",
          "User-Agent": "RiveraBus/1.0 (+https://riverabus.vercel.app)",
        },
        body: `data=${encodeURIComponent(OVERPASS_RIVERA_QUERY)}`,
        signal: controller.signal,
        cache: "no-store",
      });

      clearTimeout(timeoutId);

      const text = await response.text();

      if (!response.ok) {
        errors.push(`${endpoint}: HTTP ${response.status}`);
        continue;
      }

      const trimmed = text.trim();
      if (!trimmed.startsWith("{")) {
        // Overpass sometimes returns XML/HTML on overload or rate limit
        errors.push(`${endpoint}: respuesta no JSON (XML/HTML)`);
        continue;
      }

      const parsed = JSON.parse(trimmed) as { elements?: unknown[] };
      if (Array.isArray(parsed.elements)) {
        return NextResponse.json({
          ok: true,
          endpoint,
          count: parsed.elements.length,
          elements: parsed.elements,
        });
      }

      errors.push(`${endpoint}: JSON sin array elements`);
    } catch (err) {
      clearTimeout(timeoutId);
      errors.push(
        `${endpoint}: ${err instanceof Error ? err.message : "error de red"}`
      );
    }
  }

  return NextResponse.json(
    {
      ok: false,
      error:
        "Todos los servidores públicos de OpenStreetMap Overpass estuvieron ocupados. Intentá de nuevo en 15 segundos.",
      details: errors,
    },
    { status: 502 }
  );
}
