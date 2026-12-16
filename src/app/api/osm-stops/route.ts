import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

// Polígono administrativo oficial del Departamento de Rivera, Uruguay (ISO 3166-2: UY-RV)
// Excluye automáticamente paradas del lado brasileño (Santana do Livramento / Rio Grande do Sul)
const OVERPASS_RIVERA_UY_QUERY = `[out:json][timeout:25];
area["ISO3166-2"="UY-RV"]->.rivera;
(
  node["highway"="bus_stop"](area.rivera);
  node["public_transport"="platform"](area.rivera);
  node["amenity"="bus_station"](area.rivera);
);
out body;`;

export async function GET() {
  const errors: string[] = [];

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 24000);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          Accept: "application/json",
          "User-Agent": "RiveraBus/1.0 (+https://riverabus.vercel.app)",
        },
        body: `data=${encodeURIComponent(OVERPASS_RIVERA_UY_QUERY)}`,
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
        errors.push(`${endpoint}: respuesta no JSON (XML/HTML)`);
        continue;
      }

      const parsed = JSON.parse(trimmed) as { elements?: unknown[] };
      if (Array.isArray(parsed.elements)) {
        return NextResponse.json({
          ok: true,
          endpoint,
          region: "UY-RV (Solo Departamento de Rivera, Uruguay)",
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
