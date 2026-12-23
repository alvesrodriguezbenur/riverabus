"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { RIVERA_ROUTES, RIVERA_STOPS } from "@/data/riveraTransitData";
import {
  batchUpdateStopCoordsInSupabase,
  GeocodedCoordMap,
  loadGeocodedStopCoords,
  saveGeocodedStopCoords,
} from "@/lib/supabase";
import {
  CheckCircle2,
  Crosshair,
  Loader2,
  MapPin,
  Save,
  Search,
} from "lucide-react";

interface StopLocationPickerProps {
  refreshKey?: number;
  onStopSaved?: (message: string) => void;
}

const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap contributors",
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: "osm-raster",
      type: "raster",
      source: "osm",
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

export default function StopLocationPicker({
  refreshKey = 0,
  onStopSaved,
}: StopLocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  const [coordMap, setCoordMap] = useState<GeocodedCoordMap>({});
  const [filterMode, setFilterMode] = useState<"pendientes" | "todas">(
    "pendientes"
  );
  const [lineFilter, setLineFilter] = useState<string>("todas");
  const [search, setSearch] = useState("");
  const [selectedStopId, setSelectedStopId] = useState<string>(
    RIVERA_STOPS[0]?.id ?? ""
  );
  const [pickedCoords, setPickedCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setCoordMap(loadGeocodedStopCoords());
  }, [refreshKey]);

  const enrichedStops = useMemo(() => {
    return RIVERA_STOPS.map((s) => {
      const override = coordMap[s.id];
      return {
        ...s,
        lat: override?.lat ?? s.lat,
        lng: override?.lng ?? s.lng,
        verified: override?.verified ?? false,
      };
    });
  }, [coordMap]);

  const lineStopIdSet = useMemo(() => {
    if (lineFilter === "todas") return null;
    const route = RIVERA_ROUTES.find((r) => r.id === lineFilter);
    if (!route) return null;
    const set = new Set(route.stops.map((st) => st.stopId));
    if (route.returnStops) {
      for (const st of route.returnStops) {
        set.add(st.stopId);
      }
    }
    return set;
  }, [lineFilter]);

  const lineScopedStops = useMemo(() => {
    if (!lineStopIdSet) return enrichedStops;
    return enrichedStops.filter((s) => lineStopIdSet.has(s.id));
  }, [enrichedStops, lineStopIdSet]);

  const counts = useMemo(() => {
    const verified = lineScopedStops.filter((s) => s.verified).length;
    return {
      total: lineScopedStops.length,
      verified,
      pending: lineScopedStops.length - verified,
    };
  }, [lineScopedStops]);

  const filteredStops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lineScopedStops.filter((s) => {
      if (filterMode === "pendientes" && s.verified) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.locality.toLowerCase().includes(q) ||
        (s.landmarks?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [lineScopedStops, filterMode, search]);

  const selectedStop = useMemo(() => {
    return (
      enrichedStops.find((s) => s.id === selectedStopId) ??
      filteredStops[0] ??
      enrichedStops[0] ??
      null
    );
  }, [enrichedStops, filteredStops, selectedStopId]);

  useEffect(() => {
    if (selectedStop && selectedStop.id !== selectedStopId) {
      setSelectedStopId(selectedStop.id);
    }
  }, [selectedStop, selectedStopId]);

  // Initialize mini MapLibre map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OSM_STYLE,
      center: [-55.5508, -30.9053],
      zoom: 14,
    });
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    const marker = new maplibregl.Marker({ color: "#059669", draggable: true })
      .setLngLat([-55.5508, -30.9053])
      .addTo(map);

    marker.on("dragend", () => {
      const ll = marker.getLngLat();
      setPickedCoords({
        lat: Number(ll.lat.toFixed(6)),
        lng: Number(ll.lng.toFixed(6)),
      });
    });

    map.on("click", (e) => {
      const lat = Number(e.lngLat.lat.toFixed(6));
      const lng = Number(e.lngLat.lng.toFixed(6));
      marker.setLngLat([lng, lat]);
      setPickedCoords({ lat, lng });
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Move map & pin whenever the selected stop changes
  useEffect(() => {
    if (!selectedStop) return;
    setPickedCoords({ lat: selectedStop.lat, lng: selectedStop.lng });
    setFeedback(null);
    if (markerRef.current) {
      markerRef.current.setLngLat([selectedStop.lng, selectedStop.lat]);
    }
    if (mapRef.current) {
      mapRef.current.easeTo({
        center: [selectedStop.lng, selectedStop.lat],
        zoom: 15.5,
        duration: 500,
      });
    }
  }, [selectedStop?.id]);

  const handleUseMyGps = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setFeedback({
        type: "error",
        text: "Tu navegador no soporta GPS.",
      });
      return;
    }
    setLocatingGps(true);
    setFeedback(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setPickedCoords({ lat, lng });
        markerRef.current?.setLngLat([lng, lat]);
        mapRef.current?.easeTo({ center: [lng, lat], zoom: 16.5, duration: 500 });
      },
      () => {
        setLocatingGps(false);
        setFeedback({
          type: "error",
          text: "No se pudo obtener tu ubicación GPS. Podés tocar directamente la esquina en el mapa.",
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveManualCorner = async () => {
    if (!selectedStop || !pickedCoords) return;
    setSaving(true);
    setFeedback(null);

    try {
      const nextMap: GeocodedCoordMap = {
        ...loadGeocodedStopCoords(),
        [selectedStop.id]: {
          lat: pickedCoords.lat,
          lng: pickedCoords.lng,
          verified: true,
          quality: "manual_verified",
        },
      };
      saveGeocodedStopCoords(nextMap);
      setCoordMap(nextMap);

      const supaRes = await batchUpdateStopCoordsInSupabase([
        {
          id: selectedStop.id,
          lat: pickedCoords.lat,
          lng: pickedCoords.lng,
          verified: true,
        },
      ]);

      const msg = supaRes.error
        ? `✓ "${selectedStop.name}" guardada como esquina real (local; Supabase: ${supaRes.error})`
        : `✓ "${selectedStop.name}" guardada como esquina real verificada en Supabase.`;

      setFeedback({ type: "success", text: msg });
      onStopSaved?.(msg);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Error al guardar la ubicación de la parada.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-blue-700">
            <MapPin className="w-3.5 h-3.5" />
            Editor Visual de Esquinas Reales • 0 Paradas Inventadas
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Ubicar o Corregir Paradas en 1 Clic
          </h2>
          <p className="text-xs text-slate-500">
            Elegí una parada, hacé clic en su esquina real en el mapa (o arrastrá
            el pin verde) y guardala. En el mapa público solo se muestran paradas
            con esquina real verificada.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold shrink-0">
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            ✓ {counts.verified} verificadas
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            {counts.pending} pendientes
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Stop Selector */}
        <div className="lg:col-span-5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterMode("pendientes")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                filterMode === "pendientes"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              Pendientes ({counts.pending})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("todas")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                filterMode === "todas"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              Todas ({counts.total})
            </button>

            <select
              aria-label="Filtrar paradas por línea"
              value={lineFilter}
              onChange={(e) => setLineFilter(e.target.value)}
              className="flex-1 min-w-[130px] px-2.5 py-1.5 rounded-xl text-xs font-bold border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="todas">Todas las líneas</option>
              {RIVERA_ROUTES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} — {r.destination}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar calle o código (ej. Sarandí, R9146)..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="max-h-[260px] overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
            {filteredStops.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No hay paradas en este filtro.
              </div>
            ) : (
              filteredStops.slice(0, 80).map((s) => {
                const isSelected = selectedStop?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedStopId(s.id)}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? "bg-blue-50 text-blue-950"
                        : "hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{s.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {s.landmarks || s.locality}
                      </p>
                    </div>
                    {s.verified ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                        Pendiente
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Interactive Map Picker */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="relative rounded-xl overflow-hidden border border-slate-300 h-[280px] sm:h-[310px] bg-slate-100">
            <div ref={mapContainerRef} className="w-full h-full" />
            {selectedStop && (
              <div className="pointer-events-none absolute top-2.5 left-2.5 right-12 px-3 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs font-bold shadow-md truncate">
                Ubicando: {selectedStop.name}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-slate-600">
              {pickedCoords
                ? `GPS: ${pickedCoords.lat.toFixed(6)}, ${pickedCoords.lng.toFixed(6)}`
                : "Hacé clic en el mapa para elegir la esquina"}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseMyGps}
                disabled={locatingGps}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
              >
                {locatingGps ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5 text-blue-600" />
                )}
                Usar mi GPS actual
              </button>

              <button
                type="button"
                onClick={handleSaveManualCorner}
                disabled={saving || !selectedStop || !pickedCoords}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-xs font-extrabold shadow-sm transition-colors"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Guardar esquina real
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                feedback.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
