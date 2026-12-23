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
  is3DMode?: boolean;
  directionFilter?: "ambos" | "ida" | "vuelta";
  onSelectStop: (stopId: string) => void;
  onSelectBus: (busId: string) => void;
}

interface BusAnimState {
  fromLng: number;
  fromLat: number;
  toLng: number;
  toLat: number;
  currentLng: number;
  currentLat: number;
  startTime: number;
  durationMs: number;
}

interface BusMarkerRecord {
  marker: maplibregl.Marker;
  rotatorEl: HTMLDivElement;
  svgHostEl: HTMLDivElement;
  liveHostEl: HTMLDivElement;
  labelHostEl: HTMLDivElement;
  lastRenderKey: string;
  lastBearingDeg: number;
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function truncateDestination(value: string, maxChars = 16): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars - 1).trimEnd()}…`;
}

/**
 * Unwraps target bearing (0..360) relative to previous continuous angle
 * so CSS rotation takes the shortest angular path without spinning 350°.
 */
function shortestAngleTarget(prevAngle: number, nextBearing: number): number {
  const normalizedNext = ((nextBearing % 360) + 360) % 360;
  const normalizedPrev = ((prevAngle % 360) + 360) % 360;
  let delta = normalizedNext - normalizedPrev;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return prevAngle + delta;
}

/**
 * Renders a crisp, modern transit-app bus stop pin (Moovit / Transit / Google Maps style)
 * as a 64x76 SVG (loaded at pixelRatio: 2 => 32x38 logical px in MapLibre WebGL).
 */
function buildBusStopPinSvg(options: {
  bgTop: string;
  bgBottom: string;
  ringColor: string;
  accentColor?: string;
  hasShelter?: boolean;
  isSelected?: boolean;
}): string {
  const { bgTop, bgBottom, ringColor, accentColor, hasShelter, isSelected } =
    options;
  const uid = `${bgTop.replace("#", "")}${hasShelter ? "s" : ""}${
    isSelected ? "x" : ""
  }`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="76" viewBox="0 0 64 76">
    <defs>
      <linearGradient id="g-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bgTop}"/>
        <stop offset="100%" stop-color="${bgBottom}"/>
      </linearGradient>
    </defs>
    <!-- Ground shadow right under pin tip -->
    <ellipse cx="32" cy="70" rx="${isSelected ? 14 : 10}" ry="4" fill="rgba(15,23,42,0.32)"/>
    ${
      isSelected
        ? `<circle cx="32" cy="30" r="28" fill="${
            accentColor ?? "#10b981"
          }" opacity="0.24"/>`
        : ""
    }
    <!-- Teardrop transit stop pin -->
    <path d="M32 69 C32 69 54 46.5 54 30 C54 17.85 44.15 8 32 8 C19.85 8 10 17.85 10 30 C10 46.5 32 69 32 69 Z"
      fill="url(#g-${uid})" stroke="${ringColor}" stroke-width="${
    isSelected ? 4.5 : 3.5
  }" stroke-linejoin="round"/>
    ${
      hasShelter
        ? `<!-- Subtle shelter roof arc -->
           <path d="M21 19.5 L32 15.2 L43 19.5" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.95"/>`
        : ""
    }
    <!-- Minimalist bus front silhouette inside pin -->
    <rect x="21.5" y="${hasShelter ? 22.5 : 20}" width="21" height="17.5" rx="4" fill="#ffffff"/>
    <!-- Windshield -->
    <rect x="24" y="${hasShelter ? 24.8 : 22.5}" width="16" height="7.2" rx="1.6" fill="${bgBottom}"/>
    <!-- Headlights -->
    <circle cx="25.8" cy="${hasShelter ? 35.6 : 33.4}" r="1.7" fill="${bgBottom}"/>
    <circle cx="38.2" cy="${hasShelter ? 35.6 : 33.4}" r="1.7" fill="${bgBottom}"/>
    <!-- Wheels -->
    <rect x="23.5" y="${hasShelter ? 39.4 : 37}" width="4" height="3.2" rx="1.2" fill="#ffffff"/>
    <rect x="36.5" y="${hasShelter ? 39.4 : 37}" width="4" height="3.2" rx="1.2" fill="#ffffff"/>
  </svg>`;
}

function registerBusStopIcons(map: maplibregl.Map): Promise<void> {
  const iconSpecs: { id: string; svg: string }[] = [
    {
      id: "stop-oficial",
      svg: buildBusStopPinSvg({
        bgTop: "#2563eb",
        bgBottom: "#1d4ed8",
        ringColor: "#ffffff",
      }),
    },
    {
      id: "stop-oficial-shelter",
      svg: buildBusStopPinSvg({
        bgTop: "#1d4ed8",
        bgBottom: "#1e3a8a",
        ringColor: "#ffffff",
        hasShelter: true,
      }),
    },
    {
      id: "stop-interior",
      svg: buildBusStopPinSvg({
        bgTop: "#10b981",
        bgBottom: "#047857",
        ringColor: "#ffffff",
      }),
    },
    {
      id: "stop-osm",
      svg: buildBusStopPinSvg({
        bgTop: "#06b6d4",
        bgBottom: "#0e7490",
        ringColor: "#ffffff",
      }),
    },
    {
      id: "stop-citizen",
      svg: buildBusStopPinSvg({
        bgTop: "#f59e0b",
        bgBottom: "#b45309",
        ringColor: "#ffffff",
      }),
    },
    {
      id: "stop-selected",
      svg: buildBusStopPinSvg({
        bgTop: "#0f172a",
        bgBottom: "#020617",
        ringColor: "#34d399",
        accentColor: "#10b981",
        isSelected: true,
      }),
    },
    {
      id: "route-arrow-ida",
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        <path d="M7 5 L17 12 L7 19" fill="none" stroke="#0f172a" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>
        <path d="M7 5 L17 12 L7 19" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    },
    {
      id: "route-arrow-vuelta",
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        <path d="M7 5 L17 12 L7 19" fill="none" stroke="#0f172a" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"/>
        <path d="M7 5 L17 12 L7 19" fill="none" stroke="#fef08a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    },
  ];

  return Promise.all(
    iconSpecs.map(
      ({ id, svg }) =>
        new Promise<void>((resolve) => {
          if (map.hasImage(id)) {
            resolve();
            return;
          }
          const isArrow = id.startsWith("route-arrow-");
          const img = new Image(isArrow ? 24 : 64, isArrow ? 24 : 76);
          img.onload = () => {
            try {
              if (!map.hasImage(id)) {
                map.addImage(id, img, { pixelRatio: 2 });
              }
            } catch {
              // Ignore if map unmounted mid-load
            }
            resolve();
          };
          img.onerror = () => resolve();
          img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        })
    )
  ).then(() => undefined);
}

/**
 * Renders a sleek, proportionate top-down 3D-perspective illustrated mini-bus SVG oriented upward (0° North).
 * Dimensions: 22x33 px (26x39 px when selected).
 */
function renderMiniBus3DSvg(colorHex: string, isSelected: boolean): string {
  const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(colorHex) ? colorHex : "#1d4ed8";
  const width = isSelected ? 26 : 22;
  const height = isSelected ? 39 : 33;

  return `
    <svg
      width="${width}"
      height="${height}"
      viewBox="0 0 36 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style="display:block; overflow:visible; filter: drop-shadow(0 2px 3px rgba(15,23,42,0.26));"
    >
      <!-- Soft asphalt shadow -->
      <ellipse cx="18" cy="30" rx="12.5" ry="20.5" fill="rgba(15,23,42,0.34)" />

      <!-- Selection aura -->
      ${
        isSelected
          ? `<rect x="4" y="3" width="28" height="46" rx="9" fill="none" stroke="#38bdf8" stroke-width="2.5" opacity="0.95" />`
          : ""
      }

      <!-- Subtle headlight beam cones -->
      <polygon points="10.5,7 7.5,1 13.5,1" fill="rgba(254,249,195,0.38)" />
      <polygon points="25.5,7 22.5,1 28.5,1" fill="rgba(254,249,195,0.38)" />

      <!-- Side mirrors -->
      <rect x="4.2" y="12.5" width="2.6" height="4.2" rx="1.1" fill="#0f172a" />
      <rect x="29.2" y="12.5" width="2.6" height="4.2" rx="1.1" fill="#0f172a" />

      <!-- Main 3D lower chassis / body -->
      <rect
        x="6.5"
        y="5.5"
        width="23"
        height="42"
        rx="6.5"
        fill="${safeColor}"
        stroke="${isSelected ? "#0f172a" : "#ffffff"}"
        stroke-width="1.6"
      />

      <!-- Side shading for 3D depth -->
      <rect x="6.5" y="11" width="3" height="31" rx="1.5" fill="rgba(15,23,42,0.22)" />
      <rect x="26.5" y="11" width="3" height="31" rx="1.5" fill="rgba(15,23,42,0.22)" />

      <!-- Side windows -->
      <rect x="7.4" y="16" width="2.1" height="6.5" rx="0.9" fill="#0f172a" opacity="0.82" />
      <rect x="7.4" y="24" width="2.1" height="6.5" rx="0.9" fill="#0f172a" opacity="0.82" />
      <rect x="7.4" y="32" width="2.1" height="6.5" rx="0.9" fill="#0f172a" opacity="0.82" />

      <rect x="26.5" y="16" width="2.1" height="6.5" rx="0.9" fill="#0f172a" opacity="0.82" />
      <rect x="26.5" y="24" width="2.1" height="6.5" rx="0.9" fill="#0f172a" opacity="0.82" />
      <rect x="26.5" y="32" width="2.1" height="6.5" rx="0.9" fill="#0f172a" opacity="0.82" />

      <!-- Panoramic dark front windshield -->
      <path
        d="M9.6 14.5C9.6 10.7 11.4 8.7 18 8.7C24.6 8.7 26.4 10.7 26.4 14.5L25.4 16.5H10.6L9.6 14.5Z"
        fill="#0f172a"
      />
      <!-- Windshield glass reflection -->
      <path
        d="M11.6 11.3C13.6 10.2 16.5 10.0 19.6 10.4L16.5 14.8H11.4L11.6 11.3Z"
        fill="rgba(148,163,184,0.38)"
      />

      <!-- Raised 3D roof panel -->
      <rect
        x="10.2"
        y="16.4"
        width="15.6"
        height="24.2"
        rx="3.4"
        fill="${safeColor}"
      />
      <!-- Roof 3D highlight sheen -->
      <rect
        x="10.8"
        y="17"
        width="14.4"
        height="22.8"
        rx="2.9"
        fill="rgba(255,255,255,0.24)"
      />
      <!-- Center roof highlight stripe -->
      <rect
        x="12.6"
        y="18.2"
        width="5"
        height="20.4"
        rx="2"
        fill="rgba(255,255,255,0.18)"
      />

      <!-- Rooftop A/C unit -->
      <rect
        x="12.3"
        y="22.5"
        width="11.4"
        height="11"
        rx="2.4"
        fill="#f8fafc"
        stroke="rgba(15,23,42,0.25)"
        stroke-width="0.9"
      />
      <!-- A/C vents -->
      <line x1="14.3" y1="25.2" x2="21.7" y2="25.2" stroke="#94a3b8" stroke-width="1.1" stroke-linecap="round" />
      <line x1="14.3" y1="28" x2="21.7" y2="28" stroke="#94a3b8" stroke-width="1.1" stroke-linecap="round" />
      <line x1="14.3" y1="30.8" x2="21.7" y2="30.8" stroke="#94a3b8" stroke-width="1.1" stroke-linecap="round" />

      <!-- Rear window -->
      <rect x="10.8" y="41.2" width="14.4" height="3.2" rx="1.4" fill="#0f172a" opacity="0.88" />

      <!-- Bright white front headlights -->
      <rect x="8.6" y="6.2" width="4.4" height="2.2" rx="1.1" fill="#fef9c3" />
      <rect x="23" y="6.2" width="4.4" height="2.2" rx="1.1" fill="#fef9c3" />

      <!-- Red rear taillights -->
      <rect x="8.8" y="45.1" width="4.2" height="2" rx="1" fill="#ef4444" />
      <rect x="23" y="45.1" width="4.2" height="2" rx="1" fill="#ef4444" />
    </svg>
  `;
}

export function RiveraMap({
  stops,
  routes,
  buses,
  selectedStopId,
  selectedBusId,
  viewTarget,
  is3DMode = true,
  directionFilter = "ambos",
  onSelectStop,
  onSelectBus,
}: RiveraMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);

  const busMarkersRef = useRef<Map<string, BusMarkerRecord>>(new Map());
  const busAnimRef = useRef<Map<string, BusAnimState>>(new Map());
  const rafIdRef = useRef<number | null>(null);
  const stopPopupRef = useRef<maplibregl.Popup | null>(null);

  const is3DModeRef = useRef(is3DMode);
  const didInit3DRef = useRef(false);
  is3DModeRef.current = is3DMode;

  const onSelectStopRef = useRef(onSelectStop);
  const onSelectBusRef = useRef(onSelectBus);
  onSelectStopRef.current = onSelectStop;
  onSelectBusRef.current = onSelectBus;

  // Initialize MapLibre GL JS instance once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initial3D = is3DModeRef.current;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: MAP_PRESETS.ciudad.center,
      zoom: MAP_PRESETS.ciudad.zoom,
      pitch: initial3D ? 52 : 0,
      bearing: initial3D ? -15 : 0,
      maxPitch: 65,
      dragRotate: true,
      touchPitch: true,
      pitchWithRotate: true,
      canvasContextAttributes: { antialias: true },
      attributionControl: { compact: true },
    });

    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        visualizePitch: true,
      }),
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

      // Translucent highlighter-style Ida (solid) & Vuelta (dashed) lines so street names stay 100% readable underneath
      map.addLayer({
        id: "rivera-routes-ida",
        type: "line",
        source: "rivera-routes",
        filter: ["==", ["get", "direction"], "ida"],
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["case", ["get", "highlighted"], 5.2, 4.0],
          "line-opacity": ["case", ["get", "highlighted"], 0.56, 0.42],
          "line-offset": -1.5,
        },
      });

      map.addLayer({
        id: "rivera-routes-vuelta",
        type: "line",
        source: "rivera-routes",
        filter: ["==", ["get", "direction"], "vuelta"],
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["case", ["get", "highlighted"], 4.6, 3.5],
          "line-opacity": ["case", ["get", "highlighted"], 0.52, 0.38],
          "line-dasharray": [2.2, 1.8],
          "line-offset": 1.5,
        },
      });

      // Native WebGL GeoJSON source & symbol layer for transit stops (0px drift on zoom/pan)
      map.addSource("rivera-stops", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

      // Subtle ground pulse ring only for the currently selected stop
      map.addLayer({
        id: "rivera-stops-halo",
        type: "circle",
        source: "rivera-stops",
        filter: ["==", ["get", "stopType"], "selected"],
        paint: {
          "circle-radius": 18,
          "circle-color": "#10b981",
          "circle-opacity": 0.25,
          "circle-stroke-color": "#10b981",
          "circle-stroke-width": 1.5,
          "circle-stroke-opacity": 0.55,
        },
      });

      void registerBusStopIcons(map).then(() => {
        if (!mapRef.current || map.getLayer("rivera-stops-symbol")) return;

        // Subtle directional chevrons along Ida & Vuelta routes (never obscuring street labels)
        if (!map.getLayer("rivera-routes-arrows")) {
          map.addLayer({
            id: "rivera-routes-arrows",
            type: "symbol",
            source: "rivera-routes",
            minzoom: 12.2,
            layout: {
              "symbol-placement": "line",
              "symbol-spacing": 115,
              "icon-image": [
                "case",
                ["==", ["get", "direction"], "vuelta"],
                "route-arrow-vuelta",
                "route-arrow-ida",
              ],
              "icon-size": [
                "interpolate",
                ["linear"],
                ["zoom"],
                12.2,
                0.55,
                15,
                0.8,
              ],
              "icon-rotation-alignment": "map",
              "icon-allow-overlap": false,
            },
            paint: {
              "icon-opacity": 0.85,
            },
          });
        }

        map.addLayer({
          id: "rivera-stops-symbol",
          type: "symbol",
          source: "rivera-stops",
          layout: {
            "icon-image": ["get", "iconId"],
            "icon-anchor": "bottom",
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            "symbol-sort-key": [
              "case",
              ["==", ["get", "stopType"], "selected"],
              100,
              1,
            ],
            "icon-size": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10.5,
              ["case", ["==", ["get", "stopType"], "selected"], 0.85, 0.52],
              13,
              ["case", ["==", ["get", "stopType"], "selected"], 1.05, 0.72],
              15,
              ["case", ["==", ["get", "stopType"], "selected"], 1.2, 0.9],
              17,
              ["case", ["==", ["get", "stopType"], "selected"], 1.32, 1.05],
            ],
          },
        });

        map.on("click", "rivera-stops-symbol", (e) => {
          const feature = e.features?.[0];
          const stopId = feature?.properties?.id;
          if (typeof stopId === "string" && stopId) {
            onSelectStopRef.current(stopId);
          }
        });

        map.on("mouseenter", "rivera-stops-symbol", (e) => {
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

        map.on("mouseleave", "rivera-stops-symbol", () => {
          map.getCanvas().style.cursor = "";
          stopPopup.remove();
        });
      });
    });

    mapRef.current = map;

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      stopPopup.remove();
      stopPopupRef.current = null;
      busMarkersRef.current.forEach((rec) => rec.marker.remove());
      busMarkersRef.current.clear();
      busAnimRef.current.clear();
      map.remove();
      mapRef.current = null;
      mapLoadedRef.current = false;
    };
  }, []);

  // Smoothly toggle 3D / 2D camera perspective
  useEffect(() => {
    if (!didInit3DRef.current) {
      didInit3DRef.current = true;
      return;
    }
    const map = mapRef.current;
    if (!map) return;

    map.easeTo({
      pitch: is3DMode ? 52 : 0,
      bearing: is3DMode ? -15 : 0,
      duration: 750,
    });
  }, [is3DMode]);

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

      const isSingleLineFocus = routes.length === 1;
      const routeFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [];

      for (const route of routes) {
        const isHighlighted =
          highlightedRouteId === route.id || isSingleLineFocus;

        if (directionFilter !== "vuelta" && route.coordinates.length >= 2) {
          routeFeatures.push({
            type: "Feature",
            properties: {
              id: `${route.id}-ida`,
              routeId: route.id,
              direction: "ida",
              color: route.color,
              highlighted: isHighlighted,
            },
            geometry: {
              type: "LineString",
              coordinates: route.coordinates,
            },
          });
        }

        const returnCoords =
          route.returnCoordinates && route.returnCoordinates.length >= 2
            ? route.returnCoordinates
            : (isSingleLineFocus || directionFilter === "vuelta") &&
              route.coordinates.length >= 2
            ? [...route.coordinates].reverse()
            : null;

        if (directionFilter !== "ida" && returnCoords) {
          routeFeatures.push({
            type: "Feature",
            properties: {
              id: `${route.id}-vuelta`,
              routeId: route.id,
              direction: "vuelta",
              color: route.color,
              highlighted: isHighlighted,
            },
            geometry: {
              type: "LineString",
              coordinates: returnCoords,
            },
          });
        }
      }

      source.setData({
        type: "FeatureCollection",
        features: routeFeatures,
      });
    };

    if (mapLoadedRef.current) {
      updateSource();
    } else {
      map.once("load", updateSource);
    }
  }, [routes, selectedBusId, buses, directionFilter]);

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

          const iconId =
            stopType === "selected"
              ? "stop-selected"
              : stopType === "osm"
              ? "stop-osm"
              : stopType === "citizen"
              ? "stop-citizen"
              : stopType === "interior"
              ? "stop-interior"
              : stop.hasShelter
              ? "stop-oficial-shelter"
              : "stop-oficial";

          return {
            type: "Feature" as const,
            properties: {
              id: stop.id,
              name: stop.name,
              locality: stop.locality,
              stopType,
              iconId,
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

  // Sync 3D Mini-Bus Markers + 60 FPS requestAnimationFrame interpolation loop
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const now = performance.now();
    const activeIds = new Set(buses.map((b) => b.id));

    // Remove stale bus markers & animations
    for (const [id, rec] of busMarkersRef.current.entries()) {
      if (!activeIds.has(id)) {
        rec.marker.remove();
        busMarkersRef.current.delete(id);
        busAnimRef.current.delete(id);
      }
    }

    buses.forEach((bus) => {
      if (!Number.isFinite(bus.lat) || !Number.isFinite(bus.lng)) return;

      const isSelected = bus.id === selectedBusId;
      const meta = TRACKING_SOURCE_META[bus.trackingSource];
      const busColor = bus.color || meta.hex;
      const shortDest = truncateDestination(bus.destination, 13);
      const rawHeading = Number.isFinite(bus.bearing) ? bus.bearing : 0;

      let rec = busMarkersRef.current.get(bus.id);

      if (!rec) {
        // CRITICAL ZERO-DRIFT RULE: marker root element must NOT have relative/flex classes
        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute(
          "aria-label",
          `Ómnibus ${bus.routeCode} ${bus.destination}`
        );
        el.className =
          "cursor-pointer focus:outline-none bg-transparent border-0 p-0";
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onSelectBusRef.current(bus.id);
        });

        // Inner relative wrapper (all layout & positioning stays inside here)
        const wrapper = document.createElement("div");
        wrapper.style.position = "relative";
        wrapper.style.display = "flex";
        wrapper.style.alignItems = "center";
        wrapper.style.justifyContent = "center";
        wrapper.style.width = "26px";
        wrapper.style.height = "38px";

        const liveHostEl = document.createElement("div");
        liveHostEl.style.position = "absolute";
        liveHostEl.style.inset = "0";
        liveHostEl.style.display = "flex";
        liveHostEl.style.alignItems = "center";
        liveHostEl.style.justifyContent = "center";
        liveHostEl.style.pointerEvents = "none";

        const rotatorEl = document.createElement("div");
        rotatorEl.style.position = "relative";
        rotatorEl.style.display = "flex";
        rotatorEl.style.alignItems = "center";
        rotatorEl.style.justifyContent = "center";
        rotatorEl.style.transition = "transform 0.6s linear";
        rotatorEl.style.willChange = "transform";
        rotatorEl.style.transform = `rotate(${Math.round(rawHeading)}deg)`;

        const svgHostEl = document.createElement("div");
        svgHostEl.style.display = "flex";
        svgHostEl.style.alignItems = "center";
        svgHostEl.style.justifyContent = "center";
        rotatorEl.appendChild(svgHostEl);

        // Upright floating label above the mini-bus (outside rotated container)
        const labelHostEl = document.createElement("div");
        labelHostEl.style.position = "absolute";
        labelHostEl.style.bottom = "100%";
        labelHostEl.style.left = "50%";
        labelHostEl.style.transform = "translateX(-50%)";
        labelHostEl.style.marginBottom = "1px";
        labelHostEl.style.whiteSpace = "nowrap";
        labelHostEl.style.pointerEvents = "none";

        wrapper.appendChild(liveHostEl);
        wrapper.appendChild(rotatorEl);
        wrapper.appendChild(labelHostEl);
        el.appendChild(wrapper);

        const marker = new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([bus.lng, bus.lat])
          .addTo(map);

        rec = {
          marker,
          rotatorEl,
          svgHostEl,
          liveHostEl,
          labelHostEl,
          lastRenderKey: "",
          lastBearingDeg: rawHeading,
        };
        busMarkersRef.current.set(bus.id, rec);

        busAnimRef.current.set(bus.id, {
          fromLng: bus.lng,
          fromLat: bus.lat,
          toLng: bus.lng,
          toLat: bus.lat,
          currentLng: bus.lng,
          currentLat: bus.lat,
          startTime: now,
          durationMs: 1300,
        });
      } else {
        // Schedule smooth 60 FPS interpolation from current rendered coordinate to new target
        const prevAnim = busAnimRef.current.get(bus.id);
        if (
          !prevAnim ||
          prevAnim.toLng !== bus.lng ||
          prevAnim.toLat !== bus.lat
        ) {
          const fromLng = prevAnim ? prevAnim.currentLng : bus.lng;
          const fromLat = prevAnim ? prevAnim.currentLat : bus.lat;
          busAnimRef.current.set(bus.id, {
            fromLng,
            fromLat,
            toLng: bus.lng,
            toLat: bus.lat,
            currentLng: fromLng,
            currentLat: fromLat,
            startTime: now,
            durationMs: 1300,
          });
        }

        // Smooth shortest-path rotation on persistent rotator element
        const nextAngle = shortestAngleTarget(rec.lastBearingDeg, rawHeading);
        rec.lastBearingDeg = nextAngle;
        rec.rotatorEl.style.transform = `rotate(${Math.round(nextAngle)}deg)`;
      }

      const el = rec.marker.getElement();
      el.style.zIndex = isSelected ? "40" : "30";

      const renderKey = `${busColor}|${meta.hex}|${meta.isLive ? 1 : 0}|${
        isSelected ? 1 : 0
      }|${bus.routeCode}|${shortDest}`;

      if (rec.lastRenderKey !== renderKey) {
        rec.lastRenderKey = renderKey;

        rec.liveHostEl.innerHTML = meta.isLive
          ? `<span class="bus-live-ring" style="
              width:28px;
              height:28px;
              border-radius:9999px;
              background:${meta.hex};
            "></span>`
          : "";

        rec.svgHostEl.innerHTML = renderMiniBus3DSvg(busColor, isSelected);

        const safeCode = escapeHtml(bus.routeCode);
        const safeDest = escapeHtml(shortDest);

        rec.labelHostEl.innerHTML = `
          <div style="
            display:inline-flex;
            align-items:center;
            gap:3.5px;
            padding:1.5px 6px;
            border-radius:9999px;
            background:${isSelected ? "#0f172a" : "rgba(15,23,42,0.88)"};
            color:#ffffff;
            font-family:system-ui,-apple-system,sans-serif;
            font-size:9.5px;
            line-height:1.15;
            font-weight:700;
            letter-spacing:-0.01em;
            border:1px solid ${isSelected ? "#38bdf8" : "rgba(255,255,255,0.82)"};
            box-shadow:0 2px 7px rgba(15,23,42,0.32);
            backdrop-filter:blur(4px);
          ">
            ${
              meta.isLive
                ? `<span style="
                    width:5px;
                    height:5px;
                    border-radius:9999px;
                    background:${meta.hex};
                    box-shadow:0 0 0 1.5px rgba(255,255,255,0.45);
                    display:inline-block;
                    flex-shrink:0;
                  "></span>`
                : `<span style="
                    width:4.5px;
                    height:4.5px;
                    border-radius:9999px;
                    background:${busColor};
                    display:inline-block;
                    flex-shrink:0;
                  "></span>`
            }
            <span style="font-weight:800; color:#ffffff;">${safeCode}</span>
            <span style="opacity:0.5;">·</span>
            <span style="color:#e2e8f0; font-weight:600;">${safeDest}</span>
          </div>
        `;
      }
    });

    // Manage single 60 FPS animation loop while active buses exist
    if (busAnimRef.current.size > 0 && rafIdRef.current === null) {
      const tick = (frameNow: number) => {
        if (busAnimRef.current.size === 0) {
          rafIdRef.current = null;
          return;
        }

        for (const [id, anim] of busAnimRef.current.entries()) {
          const rec = busMarkersRef.current.get(id);
          if (!rec) continue;

          const elapsed = frameNow - anim.startTime;
          const t =
            anim.durationMs > 0
              ? Math.min(1, Math.max(0, elapsed / anim.durationMs))
              : 1;

          const lng = anim.fromLng + (anim.toLng - anim.fromLng) * t;
          const lat = anim.fromLat + (anim.toLat - anim.fromLat) * t;

          if (lng !== anim.currentLng || lat !== anim.currentLat) {
            anim.currentLng = lng;
            anim.currentLat = lat;
            rec.marker.setLngLat([lng, lat]);
          }
        }

        rafIdRef.current = requestAnimationFrame(tick);
      };

      rafIdRef.current = requestAnimationFrame(tick);
    } else if (busAnimRef.current.size === 0 && rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, [buses, selectedBusId]);

  // Smooth camera transitions preserving 3D perspective and user rotation
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !viewTarget) return;

    const use3D = is3DModeRef.current;

    map.flyTo({
      center: viewTarget.center,
      zoom: viewTarget.zoom,
      pitch: use3D ? (viewTarget.zoom >= 12 ? 54 : 26) : 0,
      bearing: map.getBearing(),
      speed: 1.4,
      curve: 1.25,
      essential: true,
    });
  }, [viewTarget]);

  const handleRotateBy = (deltaDeg: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      bearing: map.getBearing() + deltaDeg,
      duration: 380,
      essential: true,
    });
  };

  const handleResetNorth = () => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      bearing: 0,
      duration: 420,
      essential: true,
    });
  };

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="Mapa interactivo de transporte público de Rivera"
      />

      {/* Sleek 1-Click Map Rotation Controls (above bottom-right zoom controls) */}
      <div className="pointer-events-auto absolute bottom-[126px] right-[10px] z-10 flex flex-col bg-white/95 backdrop-blur-md rounded-xl border border-slate-300 shadow-md overflow-hidden">
        <button
          type="button"
          onClick={() => handleRotateBy(-45)}
          title="Girar mapa a la izquierda (45°)"
          aria-label="Girar mapa a la izquierda"
          className="w-[30px] h-[30px] flex items-center justify-center text-slate-800 hover:bg-slate-100 active:bg-slate-200 text-sm font-extrabold border-b border-slate-200 transition-colors"
        >
          ↺
        </button>
        <button
          type="button"
          onClick={handleResetNorth}
          title="Enderezar al Norte (0°)"
          aria-label="Enderezar al Norte"
          className="w-[30px] h-[26px] flex items-center justify-center text-[10px] font-black text-blue-700 hover:bg-blue-50 active:bg-blue-100 border-b border-slate-200 transition-colors"
        >
          N
        </button>
        <button
          type="button"
          onClick={() => handleRotateBy(45)}
          title="Girar mapa a la derecha (45°)"
          aria-label="Girar mapa a la derecha"
          className="w-[30px] h-[30px] flex items-center justify-center text-slate-800 hover:bg-slate-100 active:bg-slate-200 text-sm font-extrabold transition-colors"
        >
          ↻
        </button>
      </div>
    </div>
  );
}
