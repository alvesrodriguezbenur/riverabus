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

  const busMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const stopPopupRef = useRef<maplibregl.Popup | null>(null);

  const onSelectStopRef = useRef(onSelectStop);
  const onSelectBusRef = useRef(onSelectBus);
  onSelectStopRef.current = onSelectStop;
  onSelectBusRef.current = onSelectBus;

  // Initialize MapLibre GL JS instance once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const escapeHtml = (value: string) =>
      value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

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

    const stopPopup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12,
    });
    stopPopupRef.current = stopPopup;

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

      // Native WebGL GeoJSON source & layers for transit stops (0px drift on zoom/pan)
      map.addSource("rivera-stops", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

      map.addLayer({
        id: "rivera-stops-halo",
        type: "circle",
        source: "rivera-stops",
        paint: {
          "circle-radius": [
            "match",
            ["get", "stopType"],
            "selected",
            17,
            "osm",
            10.5,
            "citizen",
            10.5,
            "interior",
            12,
            "oficial",
            12,
            11,
          ],
          "circle-color": [
            "match",
            ["get", "stopType"],
            "selected",
            "#0f172a",
            "osm",
            "#0891b2",
            "citizen",
            "#d97706",
            "interior",
            "#059669",
            "oficial",
            "#1d4ed8",
            "#1d4ed8",
          ],
          "circle-opacity": [
            "match",
            ["get", "stopType"],
            "selected",
            0.28,
            0.18,
          ],
        },
      });

      map.addLayer({
        id: "rivera-stops-circle",
        type: "circle",
        source: "rivera-stops",
        paint: {
          "circle-radius": [
            "match",
            ["get", "stopType"],
            "selected",
            10,
            "osm",
            6.5,
            "citizen",
            6.5,
            "interior",
            7.5,
            "oficial",
            7.5,
            7.5,
          ],
          "circle-color": [
            "match",
            ["get", "stopType"],
            "selected",
            "#0f172a",
            "osm",
            "#0891b2",
            "citizen",
            "#d97706",
            "interior",
            "#059669",
            "oficial",
            "#1d4ed8",
            "#1d4ed8",
          ],
          "circle-stroke-color": [
            "match",
            ["get", "stopType"],
            "selected",
            "#ffffff",
            "osm",
            "#e0f2fe",
            "citizen",
            "#fef3c7",
            "interior",
            "#ffffff",
            "oficial",
            "#ffffff",
            "#ffffff",
          ],
          "circle-stroke-width": [
            "match",
            ["get", "stopType"],
            "selected",
            3.5,
            "osm",
            2,
            "citizen",
            2,
            "interior",
            2.5,
            "oficial",
            2.5,
            2.5,
          ],
        },
      });

      map.on("click", "rivera-stops-circle", (e) => {
        const feature = e.features?.[0];
        const stopId = feature?.properties?.id;
        if (typeof stopId === "string" && stopId) {
          onSelectStopRef.current(stopId);
        }
      });

      map.on("mouseenter", "rivera-stops-circle", (e) => {
        map.getCanvas().style.cursor = "pointer";
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
        const coords = feature.geometry.coordinates as [number, number];
        const name = String(feature.properties?.name ?? "Parada");
        const locality = String(feature.properties?.locality ?? "");

        stopPopup
          .setLngLat(coords)
          .setHTML(
            `<div style="font-family:system-ui,-apple-system,sans-serif;line-height:1.25;padding:1px 2px;">
              <div style="font-size:12px;font-weight:700;color:#0f172a;">${escapeHtml(name)}</div>
              ${
                locality
                  ? `<div style="font-size:11px;font-weight:500;color:#475569;margin-top:1px;">${escapeHtml(locality)}</div>`
                  : ""
              }
            </div>`
          )
          .addTo(map);
      });

      map.on("mouseleave", "rivera-stops-circle", () => {
        map.getCanvas().style.cursor = "";
        stopPopup.remove();
      });
    });

    mapRef.current = map;

    return () => {
      stopPopup.remove();
      stopPopupRef.current = null;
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

  // Update GeoJSON stops layer whenever filtered stops or selected stop changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateStopsSource = () => {
      const source = map.getSource("rivera-stops") as
        | maplibregl.GeoJSONSource
        | undefined;
      if (!source) return;

      const features = stops
        .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng))
        .map((stop) => {
          const isSelected = stop.id === selectedStopId;
          const isOsmStop =
            stop.landmarks?.includes("Fuente: OpenStreetMap") ?? false;

          const stopType = isSelected
            ? "selected"
            : isOsmStop
            ? "osm"
            : stop.isCitizenReported
            ? "citizen"
            : stop.zone === "interior"
            ? "interior"
            : "oficial";

          return {
            type: "Feature" as const,
            properties: {
              id: stop.id,
              name: stop.name,
              locality: stop.locality,
              stopType,
            },
            geometry: {
              type: "Point" as const,
              coordinates: [stop.lng, stop.lat] as [number, number],
            },
          };
        });

      // Draw selected stop on top of all other circles
      features.sort((a, b) =>
        a.properties.stopType === "selected"
          ? 1
          : b.properties.stopType === "selected"
          ? -1
          : 0
      );

      source.setData({
        type: "FeatureCollection",
        features,
      });
    };

    if (mapLoadedRef.current) {
      updateStopsSource();
    } else {
      map.once("load", updateStopsSource);
    }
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
        el.className = "cursor-pointer focus:outline-none bg-transparent border-0 p-0";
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
