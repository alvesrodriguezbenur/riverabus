"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import {
  MAP_PRESETS,
  TRACKING_SOURCE_META,
  TransitRoute,
  TransitStop,
} from "@/data/riveraTransitData";
import { ActiveBus } from "@/lib/hybridTracker";

interface RiveraMapProps {
  stops: TransitStop[];
  routes: TransitRoute[];
  buses: ActiveBus[];
  selectedStopId: string | null;
  selectedBusId: string | null;
  viewTarget: { center: [number, number]; zoom: number; nonce: number } | null;
  onSelectStop: (stopId: string) => void;
  onSelectBus: (busId: string) => void;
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
      id: "osm-raster-layer",
      type: "raster",
      source: "osm",
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

export function RiveraMap({
  stops,
  routes,
  buses,
  selectedStopId,
  selectedBusId,
  viewTarget,
  onSelectStop,
  onSelectBus,
}: RiveraMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);

  const stopMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const busMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());

  const onSelectStopRef = useRef(onSelectStop);
  const onSelectBusRef = useRef(onSelectBus);
  onSelectStopRef.current = onSelectStop;
  onSelectBusRef.current = onSelectBus;

  // Initialize MapLibre GL JS instance once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: MAP_PRESETS.ciudad.center,
      zoom: MAP_PRESETS.ciudad.zoom,
      attributionControl: { compact: true },
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true }),
      "bottom-right"
    );

    map.on("load", () => {
      mapLoadedRef.current = true;

      map.addSource("rivera-routes", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

      // Outer white casing for high legibility over OSM map
      map.addLayer({
        id: "rivera-routes-casing",
        type: "line",
        source: "rivera-routes",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#ffffff",
          "line-width": ["case", ["get", "highlighted"], 8, 5.5],
          "line-opacity": 0.9,
        },
      });

      map.addLayer({
        id: "rivera-routes-line",
        type: "line",
        source: "rivera-routes",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["case", ["get", "highlighted"], 5, 3.2],
          "line-opacity": ["case", ["get", "highlighted"], 0.98, 0.78],
        },
      });
    });

    mapRef.current = map;

    return () => {
      stopMarkersRef.current.forEach((m) => m.remove());
      stopMarkersRef.current.clear();
      busMarkersRef.current.forEach((m) => m.remove());
      busMarkersRef.current.clear();
      map.remove();
      mapRef.current = null;
      mapLoadedRef.current = false;
    };
  }, []);

  // Update GeoJSON routes layer whenever filtered routes or selected bus changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const selectedBus = buses.find((b) => b.id === selectedBusId);
    const highlightedRouteId = selectedBus?.routeId ?? null;

    const updateSource = () => {
      const source = map.getSource("rivera-routes") as
        | maplibregl.GeoJSONSource
        | undefined;
      if (!source) return;

      source.setData({
        type: "FeatureCollection",
        features: routes.map((route) => ({
          type: "Feature",
          properties: {
            id: route.id,
            color: route.color,
            highlighted: highlightedRouteId === route.id,
          },
          geometry: {
            type: "LineString",
            coordinates: route.coordinates,
          },
        })),
      });
    };

    if (mapLoadedRef.current) {
      updateSource();
    } else {
      map.once("load", updateSource);
    }
  }, [routes, selectedBusId, buses]);

  // Sync Stop Markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const currentIds = new Set(stops.map((s) => s.id));

    // Remove stale stop markers
    for (const [id, marker] of stopMarkersRef.current.entries()) {
      if (!currentIds.has(id)) {
        marker.remove();
        stopMarkersRef.current.delete(id);
      }
    }

    const escapeHtml = (value: string) =>
      value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    stops.forEach((stop) => {
      const isSelected = stop.id === selectedStopId;
      let marker = stopMarkersRef.current.get(stop.id);

      if (!marker) {
        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute("aria-label", `Parada ${stop.name}`);
        el.className =
          "group relative flex items-center justify-center p-1 focus:outline-none cursor-pointer";
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onSelectStopRef.current(stop.id);
        });

        marker = new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([stop.lng, stop.lat])
          .addTo(map);
        stopMarkersRef.current.set(stop.id, marker);
      } else {
        marker.setLngLat([stop.lng, stop.lat]);
      }

      const el = marker.getElement();
      const isOsmStop =
        stop.landmarks?.includes("Fuente: OpenStreetMap") ?? false;
      const isIdrStop = stop.landmarks?.includes("Fuente: IDR 2026") ?? false;

      const baseColor = isOsmStop
        ? "#0891b2"
        : stop.isCitizenReported
        ? "#d97706"
        : stop.zone === "interior"
        ? "#059669"
        : isIdrStop
        ? "#2563eb"
        : "#1d4ed8";

      const borderColor = isSelected
        ? "#ffffff"
        : isOsmStop
        ? "#e0f2fe"
        : stop.isCitizenReported
        ? "#fef3c7"
        : "#ffffff";

      const sizePx = isSelected
        ? "22px"
        : isOsmStop || stop.isCitizenReported
        ? "14px"
        : "16px";

      const ringShadow =
        isOsmStop || stop.isCitizenReported
          ? `0 0 0 2px ${baseColor}44, 0 2px 6px rgba(15,23,42,0.42)`
          : "0 2px 8px rgba(15,23,42,0.45)";

      el.innerHTML = `
        <div style="
          width: ${sizePx};
          height: ${sizePx};
          background: ${isSelected ? "#0f172a" : baseColor};
          border: ${isSelected ? "3.5px" : "2.5px"} solid ${borderColor};
          border-radius: 9999px;
          box-shadow: ${ringShadow};
          transition: all 0.2s ease;
        "></div>
        <span style="
          position: absolute;
          top: ${isSelected ? "28px" : "22px"};
          white-space: nowrap;
          background: rgba(15, 23, 42, 0.9);
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 6px;
          pointer-events: none;
          opacity: ${isSelected ? "1" : "0"};
          transition: opacity 0.15s ease;
        " class="group-hover:!opacity-100">${escapeHtml(stop.name)}</span>
      `;
      el.style.zIndex = isSelected
        ? "25"
        : isOsmStop || stop.isCitizenReported
        ? "12"
        : "15";
    });
  }, [stops, selectedStopId]);

  // Sync Live / Estimated Bus Markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeIds = new Set(buses.map((b) => b.id));

    for (const [id, marker] of busMarkersRef.current.entries()) {
      if (!activeIds.has(id)) {
        marker.remove();
        busMarkersRef.current.delete(id);
      }
    }

    buses.forEach((bus) => {
      const isSelected = bus.id === selectedBusId;
      const meta = TRACKING_SOURCE_META[bus.trackingSource];
      let marker = busMarkersRef.current.get(bus.id);

      if (!marker) {
        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute("aria-label", `Ómnibus ${bus.routeCode} ${bus.destination}`);
        el.className =
          "relative flex items-center justify-center focus:outline-none cursor-pointer";
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onSelectBusRef.current(bus.id);
        });

        marker = new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([bus.lng, bus.lat])
          .addTo(map);
        busMarkersRef.current.set(bus.id, marker);
      } else {
        marker.setLngLat([bus.lng, bus.lat]);
      }

      const el = marker.getElement();
      el.style.zIndex = isSelected ? "40" : "30";

      el.innerHTML = `
        <div style="position:relative; display:flex; align-items:center; justify-content:center;">
          ${
            meta.isLive
              ? `<span class="bus-live-ring" style="
                  position:absolute;
                  width:34px;
                  height:34px;
                  border-radius:9999px;
                  background:${meta.hex};
                "></span>`
              : ""
          }
          <div style="
            position:relative;
            display:flex;
            align-items:center;
            gap:3px;
            padding: ${isSelected ? "4px 8px" : "3px 7px"};
            border-radius: 9999px;
            background: ${meta.hex};
            color: #ffffff;
            font-size: 11px;
            font-weight: 800;
            border: 2px solid ${isSelected ? "#0f172a" : "#ffffff"};
            box-shadow: 0 4px 12px rgba(15,23,42,0.4);
            transform: scale(${isSelected ? "1.15" : "1"});
            transition: transform 0.2s ease;
          ">
            <span>🚌</span>
            <span>${bus.routeCode}</span>
          </div>
        </div>
      `;
    });
  }, [buses, selectedBusId]);

  // Smooth camera transitions
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !viewTarget) return;

    map.flyTo({
      center: viewTarget.center,
      zoom: viewTarget.zoom,
      speed: 1.4,
      curve: 1.25,
      essential: true,
    });
  }, [viewTarget]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      aria-label="Mapa interactivo de transporte público de Rivera"
    />
  );
}
