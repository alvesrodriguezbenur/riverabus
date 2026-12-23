export type TransitCategory =
  | "urbano"
  | "suburbano"
  | "rural_interior"
  | "interdepartamental";

export type TrackingSource =
  | "gps_oficial"
  | "app_chofer"
  | "crowdsourcing"
  | "estimado_horario";

export interface TransitStop {
  id: string;
  name: string;
  locality: string;
  zone: "ciudad" | "interior";
  lat: number;
  lng: number;
  categories: TransitCategory[];
  hasShelter: boolean;
  accessibility?: boolean;
  landmarks?: string;
  isCitizenReported?: boolean;
  verified?: boolean;
}

export interface RouteStopOffset {
  stopId: string;
  offsetMinutes: number;
}

export interface TransitRoute {
  id: string;
  code: string;
  name: string;
  operator: string;
  category: TransitCategory;
  color: string;
  origin: string;
  destination: string;
  frequencyMinutes: number;
  durationMinutes: number;
  firstDeparture: string;
  lastDeparture: string;
  departures: string[];
  defaultTrackingSource: TrackingSource;
  /** GeoJSON LineString coordinates (Ida): [lng, lat] */
  coordinates: [number, number][];
  /** Optional GeoJSON LineString coordinates (Vuelta / return path): [lng, lat] */
  returnCoordinates?: [number, number][];
  stops: RouteStopOffset[];
  notes?: string;
}

export interface CitizenStopReport {
  id: string;
  name: string;
  locality: string;
  category: TransitCategory;
  lat: number;
  lng: number;
  hasShelter: boolean;
  notes?: string;
  createdAt: string;
  synced: boolean;
}

export const CATEGORY_META: Record<
  TransitCategory,
  {
    labelEs: string;
    labelPt: string;
    shortEs: string;
    color: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  urbano: {
    labelEs: "Urbano",
    labelPt: "Urbano",
    shortEs: "Urbano",
    color: "#2563eb",
    badgeBg: "bg-blue-100",
    badgeText: "text-blue-800",
  },
  suburbano: {
    labelEs: "Lagos / Suburbano",
    labelPt: "Lagos / Suburbano",
    shortEs: "Suburbano",
    color: "#ea580c",
    badgeBg: "bg-orange-100",
    badgeText: "text-orange-800",
  },
  rural_interior: {
    labelEs: "Interior Profundo",
    labelPt: "Interior Profundo",
    shortEs: "Interior",
    color: "#059669",
    badgeBg: "bg-emerald-100",
    badgeText: "text-emerald-800",
  },
  interdepartamental: {
    labelEs: "Interdepartamental",
    labelPt: "Interdepartamental",
    shortEs: "Interdep.",
    color: "#7c3aed",
    badgeBg: "bg-violet-100",
    badgeText: "text-violet-800",
  },
};

export const TRACKING_SOURCE_META: Record<
  TrackingSource,
  {
    labelEs: string;
    labelPt: string;
    isLive: boolean;
    dotColor: string;
    hex: string;
    pillClass: string;
  }
> = {
  gps_oficial: {
    labelEs: "En vivo • GPS",
    labelPt: "Ao vivo • GPS",
    isLive: true,
    dotColor: "bg-emerald-500",
    hex: "#10b981",
    pillClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  app_chofer: {
    labelEs: "En vivo • Chofer",
    labelPt: "Ao vivo • Motorista",
    isLive: true,
    dotColor: "bg-blue-500",
    hex: "#3b82f6",
    pillClass: "bg-blue-50 text-blue-800 border-blue-200",
  },
  crowdsourcing: {
    labelEs: "Reportado por pasajero",
    labelPt: "Reportado por passageiro",
    isLive: true,
    dotColor: "bg-amber-500",
    hex: "#f59e0b",
    pillClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  estimado_horario: {
    labelEs: "Posición estimada por horario",
    labelPt: "Posição estimada por horário",
    isLive: false,
    dotColor: "bg-violet-500",
    hex: "#8b5cf6",
    pillClass: "bg-violet-50 text-violet-800 border-violet-200",
  },
};

// === 305 PARADAS REALES DE MICRO LTDA. RIVERA ===
export const RIVERA_STOPS: TransitStop[] = [
  {
    "id": "a-lussich-c-m-damborearena-r9325",
    "name": "A. Lussich - C. M. Damborearena",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.905259,
    "lng": -55.55588,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9325 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "a-saravia-g-perez-r9146",
    "name": "A. Saravia - G. Pérez",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.923474,
    "lng": -55.555595,
    "categories": [
      "urbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9146 • Micro Ltda. • Líneas: 3, 8, 9"
  },
  {
    "id": "a-saravia-i-nunez-r9156",
    "name": "A. Saravia - I. Nuñez",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.926615,
    "lng": -55.558022,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9156 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-i-nunez-r9157",
    "name": "A. Saravia - I. Núñez",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.927962,
    "lng": -55.558967,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9157 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-j-arteaga-r9110",
    "name": "A. Saravia - J. Arteaga",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.916014,
    "lng": -55.550351,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9110 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-j-arteaga-r9113",
    "name": "A. Saravia - J. Arteaga",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.917128,
    "lng": -55.55119,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9113 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-j-leguizamon-r9130",
    "name": "A. Saravia - J. Leguizamon",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.91834,
    "lng": -55.55189,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9130 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-j-leguizamon-r9135",
    "name": "A. Saravia - J. Leguizamon",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.919382,
    "lng": -55.552459,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9135 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-l-romero-r9141",
    "name": "A. Saravia - L. Romero",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.920293,
    "lng": -55.553038,
    "categories": [
      "urbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9141 • Micro Ltda. • Líneas: 3, 8, 9"
  },
  {
    "id": "a-saravia-r-araujo-r9163",
    "name": "A. Saravia - R. Araújo",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.929823,
    "lng": -55.560329,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9163 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-r-e-tal-r9149",
    "name": "A. Saravia - R. E. Tal",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.924502,
    "lng": -55.55649,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9149 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-r-e-tal-r9154",
    "name": "A. Saravia - R. E. Tal",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.925736,
    "lng": -55.557209,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9154 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-rondeau-r9084",
    "name": "A. Saravia - Rondeau",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.911844,
    "lng": -55.547678,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9084 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-rondeau-r9085",
    "name": "A. Saravia - Rondeau",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.912665,
    "lng": -55.548233,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9085 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-s-blanco-r9034",
    "name": "A. Saravia - S. Blanco",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.905849,
    "lng": -55.546505,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9034 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-s-nievas-r9160",
    "name": "A. Saravia - S. Nievas",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.928701,
    "lng": -55.559762,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9160 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-s-velloso-r9089",
    "name": "A. Saravia - S. Velloso",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.913743,
    "lng": -55.548861,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9089 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-s-velloso-r9090",
    "name": "A. Saravia - S. Velloso",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.914896,
    "lng": -55.549804,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9090 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-v-benavidez-r9046",
    "name": "A. Saravia - V. Benavídez",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.906918,
    "lng": -55.546382,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9046 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-v-benavidez-r9047",
    "name": "A. Saravia - V. Benavídez",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.90732,
    "lng": -55.546237,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9047 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "a-saravia-s-blanco-r9035",
    "name": "A.Saravia - S. Blanco",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.906142,
    "lng": -55.546275,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9035 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "abasto-r9005",
    "name": "Abasto",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.9162,
    "lng": -55.550862,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9005 • Micro Ltda. • Líneas: 2, 3"
  },
  {
    "id": "abasto-r9006",
    "name": "Abasto",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.916785,
    "lng": -55.551231,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9006 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "agraciada-brasil-r9227",
    "name": "Agraciada - Brasil",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904669,
    "lng": -55.543597,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9227 • Micro Ltda. • Líneas: 1, 3, 5, 13, 26"
  },
  {
    "id": "agraciada-f-a-de-figueroa-r9191",
    "name": "Agraciada - F. A. de Figueroa",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.902848,
    "lng": -55.545904,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9191 • Micro Ltda. • Líneas: 1, 2, 3, 5, 6, 8, 9, 13, 26"
  },
  {
    "id": "agraciada-j-e-rodo-r9215",
    "name": "Agraciada - J. E. Rodó",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904177,
    "lng": -55.54378,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9215 • Micro Ltda. • Líneas: 1, 3, 5, 8, 9, 13, 26"
  },
  {
    "id": "altivo-esteves-bonilla-r9249",
    "name": "Altivo Estéves - Bonilla",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.91195,
    "lng": -55.53166,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9249 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "altivo-esteves-e-pachiarotti-r9271",
    "name": "Altivo Estéves - E. Pachiarotti",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.913943,
    "lng": -55.529256,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9271 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "altivo-esteves-f-cotteins-r9235",
    "name": "Altivo Estéves - F. Cotteins",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.910483,
    "lng": -55.534167,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9235 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "alrivo-esteves-s-queirolo-r9228",
    "name": "Altivo Esteves - S. Queirolo",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.909613,
    "lng": -55.535405,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9228 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "altivo-esteves-z-michelini-r9294",
    "name": "Altivo Esteves - Zelmar Michelini",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.916474,
    "lng": -55.526345,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9294 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "apadir-r9008",
    "name": "Apadir",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.917861,
    "lng": -55.552077,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9008 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "apadir-r9009",
    "name": "Apadir",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.91855,
    "lng": -55.552617,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9009 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "atilio-paiva-f-a-de-figueroa-r9208",
    "name": "Atilio Paiva - F. A. de Figueroa",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904064,
    "lng": -55.533126,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9208 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "atilio-paiva-j-e-rodo-r9232",
    "name": "Atilio Paiva - J. E. Rodó",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903435,
    "lng": -55.535366,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9232 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "atilio-paiva-monsenor-vera-r9222",
    "name": "Atilio Paiva - Monseñor Vera",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.901793,
    "lng": -55.539971,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9222 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "atilio-paiva-p-harris-r9197",
    "name": "Atilio Paiva - P. Harris",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.90207,
    "lng": -55.538921,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9197 • Micro Ltda. • Líneas: 5, 26"
  },
  {
    "id": "parada-r26-r26",
    "name": "Atilio Paiva Olivera y Francisco Acuña de Figueroa",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903588,
    "lng": -55.547776,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R26 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r283-r283",
    "name": "Avenida Ceibal",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.909636,
    "lng": -55.549278,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R283 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "parada-r296-r296",
    "name": "Avenida Ceibal",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.910839,
    "lng": -55.549652,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R296 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "av-italia-a-nunez-r9314",
    "name": "Avenida Italia - A. Núñez",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.909566,
    "lng": -55.547891,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9314 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-a-nunez-r9315",
    "name": "Avenida Italia - A. Núñez",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.911143,
    "lng": -55.548135,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9315 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-bacacay-r9317",
    "name": "Avenida Italia - Bacacay",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.912256,
    "lng": -55.548486,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9317 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-bacacay-r9318",
    "name": "Avenida Italia - Bacacay",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.913543,
    "lng": -55.548537,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9318 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-e-mendoca-r9326",
    "name": "Avenida Italia - E. Mendoça",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.919487,
    "lng": -55.546941,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9326 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-e-regules-r9301",
    "name": "Avenida Italia - E. Regules",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.902488,
    "lng": -55.546831,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9301 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-e-regules-r9302",
    "name": "Avenida Italia - E. Regules",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.903063,
    "lng": -55.547241,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9302 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-j-cairello-r9310",
    "name": "Avenida Italia - J. Cairello",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.906835,
    "lng": -55.547548,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9310 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-j-cairello-r9311",
    "name": "Avenida Italia - J. Cairello",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.9082,
    "lng": -55.547729,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9311 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-l-m-techera-r9328",
    "name": "Avenida Italia - L. M. Techera",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.920897,
    "lng": -55.546736,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9328 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-o-riera-r9293",
    "name": "Avenida Italia - O. Riera",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.901763,
    "lng": -55.543519,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9293 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-polocastro-r9319",
    "name": "Avenida Italia - Polocastro",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.915035,
    "lng": -55.548054,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9319 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-pte-viera-r9260",
    "name": "Avenida Italia - Presidente Viera",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.901741,
    "lng": -55.541926,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9260 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-s-sierra-r9333",
    "name": "Avenida Italia - S. Sierra",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.922375,
    "lng": -55.546653,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9333 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-s-sierra-r9334",
    "name": "Avenida Italia - S. Sierra",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.923831,
    "lng": -55.546287,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9334 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-sotelo-r9298",
    "name": "Avenida Italia - Sotelo",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.902011,
    "lng": -55.544815,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9298 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-sotelo-r9300",
    "name": "Avenida Italia - Sotelo",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.902326,
    "lng": -55.54598,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9300 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-vaz-ferreira-r9306",
    "name": "Avenida Italia - Vaz Ferreira",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.904473,
    "lng": -55.547363,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9306 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-vaz-ferreira-r9307",
    "name": "Avenida Italia - Vaz Ferreira",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.905667,
    "lng": -55.547606,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9307 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-vidal-r9323",
    "name": "Avenida Italia - Vidal",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.918175,
    "lng": -55.547483,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9323 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "av-italia-polocastro-j-vidal-r9320",
    "name": "Avenida Italia Polocastro / J. Vidal",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.91672,
    "lng": -55.54753,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9320 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "b-freitas-e-pachiarotti-r9313",
    "name": "B.Freitas - E. Pachiarotti",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.917399,
    "lng": -55.525348,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9313 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "punto-barrio",
    "name": "Barrio",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.902834,
    "lng": -55.536461,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada BARRIO • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "biblioteca-r9205",
    "name": "Biblioteca",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.93502,
    "lng": -55.56767,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9205 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "brasil-19-de-junio-r9266",
    "name": "Brasil - 19 de junio",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904656,
    "lng": -55.543541,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9266 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "brasil-a-carambula-r9287",
    "name": "Brasil - A. Carámbula",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.906362,
    "lng": -55.540525,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9287 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "brasil-cuaro-r9162",
    "name": "Brasil - Cuaró",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.902682,
    "lng": -55.547136,
    "categories": [
      "urbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9162 • Micro Ltda. • Líneas: 3, 8, 9"
  },
  {
    "id": "brasil-d-f-crespo-r9251",
    "name": "Brasil - D. F. Crespo",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.902794,
    "lng": -55.546839,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9251 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "brasil-las-piedras-r9258",
    "name": "Brasil - Las Piedras",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903813,
    "lng": -55.544836,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9258 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "c-de-los-santos-d-oribe-r9073",
    "name": "C. de los Santos - D. Oribe",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.931381,
    "lng": -55.562824,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9073 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "c-de-los-santos-d-oribe-r9074",
    "name": "C. de los Santos - D. Oribe",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.932058,
    "lng": -55.563966,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9074 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "c-m-damborearena-a-bisio-r9324",
    "name": "C. M. Damborearena - A. Bisio",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.904582,
    "lng": -55.554454,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9324 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "caif-la-pedrera-r9365",
    "name": "CAIF La Pedrera",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.909916,
    "lng": -55.565861,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9365 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "cam-arroyo-sauzal-m-barreiro-r9360",
    "name": "Camino Arroyo Sauzal - M. Barreiro",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.933677,
    "lng": -55.544774,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9360 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "casa-de-la-cultura-r9259",
    "name": "Casa de la Cultura",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.906592,
    "lng": -55.546973,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9259 • Micro Ltda. • Líneas: 1, 13, 26"
  },
  {
    "id": "ceballos-dr-g-anolles-r9193",
    "name": "Ceballos - Doctor G. Anollés",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903355,
    "lng": -55.545237,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9193 • Micro Ltda. • Líneas: 1, 2, 5, 26"
  },
  {
    "id": "ceballos-sarandi-r9181",
    "name": "Ceballos - Sarandí",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.90278,
    "lng": -55.546595,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9181 • Micro Ltda. • Líneas: 1, 2, 3, 5, 6, 8, 9, 26"
  },
  {
    "id": "ceibal-anacahuita-r9278",
    "name": "Ceibal - Anacahuita",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.926546,
    "lng": -55.554776,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9278 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "ceibal-arrayan-r9281",
    "name": "Ceibal - Arrayán",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.926714,
    "lng": -55.55522,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9281 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "ceibal-f-munoz-r9304",
    "name": "Ceibal - F. Muñoz",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.927416,
    "lng": -55.555129,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9304 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "ceibal-f-munoz-r9305",
    "name": "Ceibal - F. Muñoz",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.927732,
    "lng": -55.555479,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9305 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "ceibal-molles-r9263",
    "name": "Ceibal - Molles",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.925799,
    "lng": -55.554817,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9263 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "ceibal-piedra-furada-r9218",
    "name": "Ceibal - Piedra Furada",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.924595,
    "lng": -55.554384,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9218 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "ceibal-quebracho-r9243",
    "name": "Ceibal - Quebracho",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.924839,
    "lng": -55.554401,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9243 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "ceibal-quebracho-r9247",
    "name": "Ceibal - Quebracho",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.92515,
    "lng": -55.554454,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9247 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "punto-centro",
    "name": "Centro",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.90254,
    "lng": -55.546877,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada CENTRO • Micro Ltda. • Líneas: 1, 2, 3, 6, 13, 26"
  },
  {
    "id": "cerro-marconi-r9238",
    "name": "Cerro Marconi",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.901593,
    "lng": -55.541201,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9238 • Micro Ltda. • Líneas: 5, 26"
  },
  {
    "id": "club-cunapiru-r9145",
    "name": "Club Cuñapirú",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.922375,
    "lng": -55.554511,
    "categories": [
      "urbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9145 • Micro Ltda. • Líneas: 3, 8, 9"
  },
  {
    "id": "club-lavalleja-r9231",
    "name": "Club Lavalleja",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903711,
    "lng": -55.546779,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9231 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "club-union-boulevard-r9272",
    "name": "Club Unión Boulevard",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.914521,
    "lng": -55.528236,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9272 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "comeri-r9164",
    "name": "Comeri",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.918751,
    "lng": -55.552638,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9164 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "cnel-n-escobar-a-lavin-r9340",
    "name": "Coronel N. Escobar - A. Lavin",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.916126,
    "lng": -55.561592,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9340 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "corralon-departamental-r9280",
    "name": "Corralón Departamental",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.901511,
    "lng": -55.542912,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9280 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "cuaro-a-ortega-r9187",
    "name": "Cuaró - A. Ortega",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.932022,
    "lng": -55.561996,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9187 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "cuaro-brasil-r9165",
    "name": "Cuaró - Brasil",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903237,
    "lng": -55.546825,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9165 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "cuaro-c-reyles-r9175",
    "name": "Cuaró - C. Reyles",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.930869,
    "lng": -55.561142,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9175 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "curva-de-la-ese-r9065",
    "name": "Curva de la eSe",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.908212,
    "lng": -55.546258,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9065 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "curva-de-la-ese-r9068",
    "name": "Curva de la eSe",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.908592,
    "lng": -55.545942,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9068 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "curva-lagunon-r9059",
    "name": "Curva Lagunón",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.929445,
    "lng": -55.560518,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9059 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "d-f-crespo-f-a-figueroa-r9220",
    "name": "D. F. Crespo - F. A. Figueroa",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903563,
    "lng": -55.534163,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9220 • Micro Ltda. • Líneas: 5, 26"
  },
  {
    "id": "parada-r245-r245",
    "name": "Doctor Miguel Aguerre Aristegui y José Enrique Rodó",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.902495,
    "lng": -55.547091,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R245 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "parada-r144-r144",
    "name": "Doctora Mirta Garat y Doctor Raul Parodi",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.903616,
    "lng": -55.550411,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R144 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "parada-r75-r75",
    "name": "Don Pedro de Ceballos y Avenida Ituzaingó",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.902438,
    "lng": -55.547843,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R75 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "e-sosa-a-lussich-r9331",
    "name": "E. Sosa - A. Lussich",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.906832,
    "lng": -55.559221,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9331 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "e-sosa-d-arena-r9330",
    "name": "E. Sosa - D. Arena",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.906016,
    "lng": -55.557674,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9330 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "parada-r410-r410",
    "name": "Ernesto P. Sosa y Manuel Oribe",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.950791,
    "lng": -55.578509,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R410 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "escuela-45-r9080",
    "name": "Escuela 45",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.910794,
    "lng": -55.547167,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9080 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "escuela-n-64-r9299",
    "name": "Escuela N.º 64",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.902074,
    "lng": -55.545679,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9299 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "escuela-n-111-r9124",
    "name": "Escuela N.º 111",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.91388,
    "lng": -55.550772,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9124 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "escuela-n-111-r9125",
    "name": "Escuela N.º 111",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.914272,
    "lng": -55.550798,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9125 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "escuela-n-9-r9245",
    "name": "Escuela N° 9",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.911147,
    "lng": -55.532884,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9245 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "escuela-n-45-r9078",
    "name": "Escuela N° 45",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.909685,
    "lng": -55.546183,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9078 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "escuela-n-54-r9308",
    "name": "Escuela N° 54",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.928088,
    "lng": -55.555546,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9308 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "escuela-n-64-r9295",
    "name": "Escuela N° 64",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.902015,
    "lng": -55.544158,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9295 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "escuela-n-132-r9221",
    "name": "Escuela N° 132",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.937289,
    "lng": -55.55928,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9221 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "escuela-n-149-r9381",
    "name": "Escuela N° 149",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.91556,
    "lng": -55.578142,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9381 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "escuela-n-44-r9312",
    "name": "Escuela Nº 44",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.912613,
    "lng": -55.555433,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9312 • Micro Ltda. • Líneas: 1, 13, 26"
  },
  {
    "id": "escuela-n-94-r9371",
    "name": "Escuela Nº 94",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.911633,
    "lng": -55.569312,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9371 • Micro Ltda. • Líneas: 13, 26"
  },
  {
    "id": "escuela-n-37-r9003",
    "name": "Escuela Nº37",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.914585,
    "lng": -55.549849,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9003 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "escuela-n-37-r9004",
    "name": "Escuela Nº37",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.914999,
    "lng": -55.550484,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9004 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "punto-estiba",
    "name": "Estiba",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.905244,
    "lng": -55.546777,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada ESTIBA • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "f-romero-a-perdomo-r9143",
    "name": "F. Romero - A. Perdomo",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.91643,
    "lng": -55.551615,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9143 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-romero-h-de-barros-r9144",
    "name": "F. Romero - H. de Barros",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.916503,
    "lng": -55.552055,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9144 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-romero-j-rosas-r9133",
    "name": "F. Romero - J. Rosas",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.915165,
    "lng": -55.551263,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9133 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-romero-l-cavia-r9109",
    "name": "F. Romero - L. Cavia",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.911974,
    "lng": -55.550247,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9109 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-romero-l-cavia-r9111",
    "name": "F. Romero - L. Cavia",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.912258,
    "lng": -55.550399,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9111 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-romero-m-luz-r9169",
    "name": "F. Romero - M. Luz",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.918927,
    "lng": -55.552659,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9169 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-romero-m-martinez-r9128",
    "name": "F. Romero - M. Martínez",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.914907,
    "lng": -55.551008,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9128 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-romero-s-nievas-r9121",
    "name": "F. Romero - S. Nievas",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.913028,
    "lng": -55.550204,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9121 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-romero-s-nievas-r9122",
    "name": "F. Romero - S. Nievas",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.913124,
    "lng": -55.550706,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9122 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-sanchez-agraciada-r9225",
    "name": "F. Sánchez - Agraciada",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.90824,
    "lng": -55.548652,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9225 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-sanchez-j-m-damborearena-r9161",
    "name": "F. Sánchez - J.M. Damborearena",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904661,
    "lng": -55.54795,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9161 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-sanchez-l-b-berres-r9170",
    "name": "F. Sánchez - L. B. Berres",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.905126,
    "lng": -55.548014,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9170 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-sanchez-o-d-gestido-r9189",
    "name": "F. Sánchez - O.D. Gestido",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.906925,
    "lng": -55.548525,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9189 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-sanchez-p-quesada-r9206",
    "name": "F. Sánchez - P. Quesada",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.90717,
    "lng": -55.548662,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9206 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-sanchez-v-piriz-r9183",
    "name": "F. Sánchez - V. Píriz",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.906093,
    "lng": -55.54813,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9183 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "f-serralta-ecobar-r9336",
    "name": "F. Serralta - Escobar",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.914722,
    "lng": -55.558971,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9336 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-g-dutra-r9366",
    "name": "F. Serralta - G. Dutra",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.921544,
    "lng": -55.57022,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9366 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-g-dutra-r9367",
    "name": "F. Serralta - G. Dutra",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.921852,
    "lng": -55.570998,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9367 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-j-lupi-r9353",
    "name": "F. Serralta - J. Lupi",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.91949,
    "lng": -55.567411,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9353 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-j-lupi-r9355",
    "name": "F. Serralta - J. Lupi",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.920104,
    "lng": -55.568383,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9355 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-j-torres-r9361",
    "name": "F. Serralta - J. Torres",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.921012,
    "lng": -55.56954,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9361 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-m-garragorry-r9348",
    "name": "F. Serralta - M. Garragorry",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.917996,
    "lng": -55.565224,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9348 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-n-suarez-r9358",
    "name": "F. Serralta - N. Suárez",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.920524,
    "lng": -55.568919,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9358 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-r-quepfert-r9338",
    "name": "F. Serralta - R. Quepfert",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.915304,
    "lng": -55.559821,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9338 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-r-seinswels-r9375",
    "name": "F. Serralta - R. Seinswels",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.922474,
    "lng": -55.571822,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9375 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "f-serralta-s-queirolo-r9352",
    "name": "F. Serralta - S. Queirolo",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.918913,
    "lng": -55.56697,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9352 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "g-machado-carlos-gamba-r9378",
    "name": "G. Machado - Carlos Gamba",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.960539,
    "lng": -55.587644,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9378 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "g-machado-ramon-ocano-r9350",
    "name": "G. Machado - Ramón Ocaño",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.918502,
    "lng": -55.565953,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9350 • Micro Ltda. • Líneas: 1, 13"
  },
  {
    "id": "g-machado-rotonda-r9359",
    "name": "G. Machado - Rotonda",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.908293,
    "lng": -55.562621,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9359 • Micro Ltda. • Líneas: 13, 26"
  },
  {
    "id": "g-machado-t-ramis-r9376",
    "name": "G. Machado - T. Ramis",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.913716,
    "lng": -55.574568,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9376 • Micro Ltda. • Líneas: 13, 26"
  },
  {
    "id": "gral-artigas-dr-ugon-r9184",
    "name": "General Artigas - Doctor Ugón",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.910143,
    "lng": -55.547082,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9184 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "gral-artigas-pedro-irigoyen-r9276",
    "name": "General Artigas - Pedro Irigoyen",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904909,
    "lng": -55.542774,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9276 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "giro-yapeyu-r9016",
    "name": "Giró - Yapeyú",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.920442,
    "lng": -55.553846,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9016 • Micro Ltda. • Líneas: 2, 3"
  },
  {
    "id": "instrucciones-del-ano-xiii-g-machado-r9344",
    "name": "Instrucciones del Año XIII - G. Machado",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.916659,
    "lng": -55.562725,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9344 • Micro Ltda. • Líneas: 1, 13, 26"
  },
  {
    "id": "ituzaingo-f-a-de-figueroa-r9196",
    "name": "Ituzaingó - F. A. de Figueroa",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903802,
    "lng": -55.544667,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9196 • Micro Ltda. • Líneas: 1, 2, 3, 5, 6, 8, 9, 26"
  },
  {
    "id": "ituzaingo-f-sanchez-r9230",
    "name": "Ituzaingó - F. Sánchez",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.905104,
    "lng": -55.544411,
    "categories": [
      "urbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9230 • Micro Ltda. • Líneas: 1, 3, 5, 6, 8, 9, 13"
  },
  {
    "id": "ituzaingo-gral-j-a-lavalleja-r9239",
    "name": "Ituzaingó - General J. A. Lavalleja",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.905821,
    "lng": -55.545179,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9239 • Micro Ltda. • Líneas: 1, 3, 5, 6, 8, 9, 13, 26"
  },
  {
    "id": "ituzaingo-monsenor-vera-r9212",
    "name": "Ituzaingó - Monseñor Vera",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904127,
    "lng": -55.544457,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9212 • Micro Ltda. • Líneas: 1, 2, 3, 5, 6, 8, 9, 13, 26"
  },
  {
    "id": "ituzaingo-pte-viera-r9262",
    "name": "Ituzaingó - Presidente Viera",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.907313,
    "lng": -55.547562,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9262 • Micro Ltda. • Líneas: 1, 3, 5, 6, 8, 9, 13, 26"
  },
  {
    "id": "j-b-y-ordodez-d-lamas-r9267",
    "name": "J. B. y Ordóñez - D. Lamas",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.91301,
    "lng": -55.530548,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9267 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "j-b-y-ordonez-gral-j-a-lavalleja-r9257",
    "name": "J. B. y Ordóñez - General J. A. Lavalleja",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903407,
    "lng": -55.545756,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9257 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "j-de-oriol-paysandu-r9134",
    "name": "J. de Oriol - Paysandú",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.908066,
    "lng": -55.54556,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9134 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "j-e-rodo-j-de-ibarbourou-r9153",
    "name": "J. E. Rodó - J. de Ibarbourou",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904537,
    "lng": -55.547957,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9153 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "j-e-rodo-j-de-oriol-r9177",
    "name": "J. E. Rodó - J. de Oriol",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.905587,
    "lng": -55.547985,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9177 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "j-e-rodo-m-aristegui-r9127",
    "name": "J. E. Rodó - M. Aristegui",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.90288,
    "lng": -55.54725,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9127 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "j-escobar-a-l-fernandez-r9339",
    "name": "J. Escobar - A. L. Fernández",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.915823,
    "lng": -55.560877,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9339 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "j-escobar-e-compte-r9345",
    "name": "J. Escobar - E. Compte",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.9173,
    "lng": -55.563565,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9345 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "j-escobar-tupambae-r9347",
    "name": "J. Escobar - Tupambae",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.917823,
    "lng": -55.564343,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9347 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "j-sosa-c-m-damboriarena-r9321",
    "name": "J. Sosa - C. M. Damboriarena",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.913636,
    "lng": -55.557492,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9321 • Micro Ltda. • Líneas: 1, 13, 26"
  },
  {
    "id": "j-sosa-e-p-sosa-r9327",
    "name": "J. Sosa - E. P. Sosa",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.914447,
    "lng": -55.558391,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9327 • Micro Ltda. • Líneas: 1, 13"
  },
  {
    "id": "j-e-rodo-cuaro-r9139",
    "name": "J.E. Rodó - Cuaró",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903647,
    "lng": -55.547648,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9139 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "j-e-rodo-leandro-gomez-r9185",
    "name": "J.E. Rodó - Leandro Gómez",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.906653,
    "lng": -55.548366,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9185 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "j-e-rodo-uruguay-r9210",
    "name": "J.E. Rodó - Uruguay",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.907721,
    "lng": -55.548538,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9210 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "l-a-de-herrera-misiones-r9303",
    "name": "L. A. de Herrera - Misiones",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.912022,
    "lng": -55.55493,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9303 • Micro Ltda. • Líneas: 1, 13"
  },
  {
    "id": "l-a-de-herrera-pdte-viera-r9292",
    "name": "L. A. de Herrera - Presidente Viera",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.910833,
    "lng": -55.552857,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9292 • Micro Ltda. • Líneas: 1, 13, 26"
  },
  {
    "id": "l-a-de-herrera-w-rodriguez-r9316",
    "name": "L. A. de Herrera - W. Rodríguez",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.912951,
    "lng": -55.556494,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9316 • Micro Ltda. • Líneas: 1, 13"
  },
  {
    "id": "l-romero-a-saravia-r9140",
    "name": "L. Romero - A. Saravia",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.91584,
    "lng": -55.551333,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9140 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "l-segui-t-de-medeiros-r9372",
    "name": "L. Seguí - T. de Medeiros",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.912481,
    "lng": -55.571287,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9372 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "l-a-de-herrera-25-de-agosto-r9296",
    "name": "L.A. de Herrera - 25 de Agosto",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.911275,
    "lng": -55.553684,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9296 • Micro Ltda. • Líneas: 1, 13, 26"
  },
  {
    "id": "la-virgencita-r9380",
    "name": "La Virgencita",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.914397,
    "lng": -55.576305,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9380 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "punto-lagos",
    "name": "Lagos",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.906166,
    "lng": -55.549153,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada LAGOS • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "punto-lagunon",
    "name": "Lagunón",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.912042,
    "lng": -55.548315,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada LAGUNON • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "leandro-gomez-f-carambula-r9167",
    "name": "Leandro Gómez - F. Carámbula",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.932735,
    "lng": -55.56433,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9167 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "libano-yamandu-r9226",
    "name": "Líbano - Yamandú",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.90868,
    "lng": -55.536569,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9226 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "liceo-1-r9195",
    "name": "Liceo 1",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.934428,
    "lng": -55.566649,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9195 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "liceo-dra-c-pomoli-r9200",
    "name": "Liceo Doctora C. Pomoli",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.922446,
    "lng": -55.5537,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9200 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "liceo-n-2-r9155",
    "name": "Liceo N° 2",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.917436,
    "lng": -55.552254,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9155 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "liceo-n-6-r9216",
    "name": "Liceo Nº6",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.924041,
    "lng": -55.554115,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9216 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "m-aristegui-brasil-r9147",
    "name": "M. Aristegui - Brasil",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903703,
    "lng": -55.547672,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9147 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "m-barreiro-a-lapido-r9349",
    "name": "M. Barreiro - A. Lapído",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.928897,
    "lng": -55.545429,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9349 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "m-barreiro-c-anaya-r9351",
    "name": "M. Barreiro - C. Anaya",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.930026,
    "lng": -55.545098,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9351 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "m-barreiro-gral-lavalle-r9354",
    "name": "M. Barreiro - General Lavalle",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.931186,
    "lng": -55.544901,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9354 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "m-barreiro-gral-lavalle-r9356",
    "name": "M. Barreiro - General Lavalle",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.932787,
    "lng": -55.544781,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9356 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "m-barreiro-j-j-vasquez-r9341",
    "name": "M. Barreiro - J.J. Vásquez",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.926299,
    "lng": -55.545746,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9341 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "m-barreiro-j-j-vazquez-r9343",
    "name": "M. Barreiro - J.J. Vazquez",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.927566,
    "lng": -55.545531,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9343 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "m-cuenca-a-amoros-r9363",
    "name": "M. Cuenca - a. Amoros",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.90914,
    "lng": -55.564376,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9363 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "m-luz-caminitos-r9203",
    "name": "M. Luz - Caminitos",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.922924,
    "lng": -55.554045,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9203 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "m-luz-caminitos-r9204",
    "name": "M. Luz - Caminitos",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.923478,
    "lng": -55.553954,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9204 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "m-luz-f-romero-r9171",
    "name": "M. Luz - F. Romero",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.919499,
    "lng": -55.553018,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9171 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "m-luz-i-nunez-r9188",
    "name": "M. Luz - I. Núñez",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.921,
    "lng": -55.553483,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9188 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "m-luz-i-nunez-r9190",
    "name": "M. Luz - I. Núñez",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.921468,
    "lng": -55.553657,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9190 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "m-luz-j-espaltes-r9100",
    "name": "M. Luz - J. Espaltes",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.90766,
    "lng": -55.545693,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9100 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "m-luz-j-espaltes-r9102",
    "name": "M. Luz - J. Espaltes",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.916536,
    "lng": -55.546842,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9102 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "m-luz-j-leguizamon-r9180",
    "name": "M. Luz - J. Leguizamon",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.919842,
    "lng": -55.553273,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9180 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "m-luz-j-leguizamon-r9182",
    "name": "M. Luz - J. Leguizamon",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.92077,
    "lng": -55.553115,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9182 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "m-luz-l-hofman-r9119",
    "name": "M. Luz - L. Hofman",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.927327,
    "lng": -55.549362,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9119 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "m-luz-l-hofman-r9120",
    "name": "M. Luz - L. Hofman",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.932402,
    "lng": -55.551107,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9120 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "m-luz-m-segui-r9131",
    "name": "M. Luz - M. Seguí",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.935423,
    "lng": -55.552072,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9131 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "m-luz-m-segui-r9136",
    "name": "M. Luz - M. Seguí",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.938167,
    "lng": -55.552871,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9136 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "punto-mandubi",
    "name": "Mandubi",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.908633,
    "lng": -55.549499,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada MANDUBI • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "punto-marconi",
    "name": "Marconi",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.902742,
    "lng": -55.537632,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada MARCONI • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "monsenor-vera-dr-ugon-r9176",
    "name": "Monseñor Vera. - Doctor Ugón",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.93316,
    "lng": -55.565337,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9176 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "o-d-gestido-f-a-de-figueroa-r9148",
    "name": "O. D. Gestido - F. A. de Figueroa",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.908415,
    "lng": -55.545736,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9148 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "o-d-gestido-f-a-de-figueroa-r9150",
    "name": "O. D. Gestido - F. A. de Figueroa",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.909225,
    "lng": -55.546497,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9150 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "p-irigoyen-j-e-rodo-r9285",
    "name": "P. Irigoyen - J.E. Rodó",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.905812,
    "lng": -55.541505,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9285 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "parada-r19-r19",
    "name": "Parada R19",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.931087,
    "lng": -55.562385,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R19 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r21-r21",
    "name": "Parada R21",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.934477,
    "lng": -55.565053,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R21 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r24-r24",
    "name": "Parada R24",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.937935,
    "lng": -55.567437,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R24 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r27-r27",
    "name": "Parada R27",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.941014,
    "lng": -55.570257,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R27 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r30-r30",
    "name": "Parada R30",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.944269,
    "lng": -55.572803,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R30 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r67-r67",
    "name": "Parada R67",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.908958,
    "lng": -55.550318,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R67 • Micro Ltda. • Líneas: 1"
  },
  {
    "id": "parada-r167-r167",
    "name": "Parada R167",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.913821,
    "lng": -55.553019,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R167 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r171-r171",
    "name": "Parada R171",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.91663,
    "lng": -55.554084,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R171 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r172-r172",
    "name": "Parada R172",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.919175,
    "lng": -55.555854,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R172 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r175-r175",
    "name": "Parada R175",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.922227,
    "lng": -55.557056,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R175 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r178-r178",
    "name": "Parada R178",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.925227,
    "lng": -55.558714,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R178 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r180-r180",
    "name": "Parada R180",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.928194,
    "lng": -55.560182,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R180 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r273-r273",
    "name": "Parada R273",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.908665,
    "lng": -55.548766,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R273 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "parada-r282-r282",
    "name": "Parada R282",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.909288,
    "lng": -55.548957,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R282 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "parada-r285-r285",
    "name": "Parada R285",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.91016,
    "lng": -55.549163,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R285 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "parada-r292-r292",
    "name": "Parada R292",
    "locality": "Ciudad de Rivera",
    "zone": "ciudad",
    "lat": -30.910329,
    "lng": -55.549542,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R292 • Micro Ltda. • Líneas: 8"
  },
  {
    "id": "parada-r308-r308",
    "name": "Parada R308",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.911528,
    "lng": -55.549911,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R308 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "parada-r411-r411",
    "name": "Parada R411",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.90402,
    "lng": -55.553245,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R411 • Micro Ltda. • Líneas: 13, 26"
  },
  {
    "id": "parada-r412-r412",
    "name": "Parada R412",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.954076,
    "lng": -55.581374,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R412 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r413-r413",
    "name": "Parada R413",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.95729,
    "lng": -55.584347,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R413 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parque-gran-bretana-r9001",
    "name": "Parque Gran Bretaña",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.912879,
    "lng": -55.548499,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9001 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "parque-gran-bretana-r9002",
    "name": "Parque Gran Bretaña",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.913356,
    "lng": -55.549273,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9002 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "parque-internacional-r9178",
    "name": "Parque Internacional",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.933945,
    "lng": -55.565943,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9178 • Micro Ltda. • Líneas: 2, 5"
  },
  {
    "id": "paul-harris-ceballos-r9192",
    "name": "Paul Harris - Ceballos",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903138,
    "lng": -55.545622,
    "categories": [
      "urbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9192 • Micro Ltda. • Líneas: 1, 2, 6"
  },
  {
    "id": "paul-harris-rep-argentina-r9224",
    "name": "Paul Harris - República Argentina",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.907801,
    "lng": -55.537796,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9224 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "paysandu-ansina-r9115",
    "name": "Paysandú - Ansina",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.905998,
    "lng": -55.546152,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9115 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-ansina-r9118",
    "name": "Paysandú - Ansina",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.906442,
    "lng": -55.545848,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9118 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-b-rivera-r9082",
    "name": "Paysandú - B. Rivera",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.902624,
    "lng": -55.547048,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9082 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-b-rivera-r9083",
    "name": "Paysandú - B. Rivera",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903036,
    "lng": -55.546955,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9083 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-cuaro-r9095",
    "name": "Paysandú - Cuaró",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904331,
    "lng": -55.546411,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9095 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-cuaro-r9096",
    "name": "Paysandú - Cuaró",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.90469,
    "lng": -55.546413,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9096 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-j-de-ibarbouru-r9103",
    "name": "Paysandú - J. de Ibarbourou",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.905264,
    "lng": -55.546504,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9103 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-j-de-ibarbouru-r9104",
    "name": "Paysandú - J. de Ibarbourou",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.905811,
    "lng": -55.546011,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9104 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-j-de-oriol-r9132",
    "name": "Paysandú - J. de Oriol",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.907343,
    "lng": -55.545446,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9132 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-j-m-briz-r9087",
    "name": "Paysandú - J. M. Briz",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903602,
    "lng": -55.546925,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9087 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-j-m-briz-r9088",
    "name": "Paysandú - J. M. Briz",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903789,
    "lng": -55.546877,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9088 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "paysandu-v-piriz-r9126",
    "name": "Paysandú - V. Píriz",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.906823,
    "lng": -55.545665,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9126 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "pedro-carballo-f-munoz-r9335",
    "name": "Pedro Carballo - F.Muñoz",
    "locality": "Santa Teresa / Marconi",
    "zone": "ciudad",
    "lat": -30.925026,
    "lng": -55.546064,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9335 • Micro Ltda. • Líneas: 5"
  },
  {
    "id": "piscina-sarandi-universitario-r9297",
    "name": "Piscina Sarandí Universitario",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.907435,
    "lng": -55.539095,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9297 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "plaza-artigas-r9214",
    "name": "Plaza Artigas",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.910899,
    "lng": -55.547662,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9214 • Micro Ltda. • Líneas: 2, 6"
  },
  {
    "id": "plaza-barrio-recreo-r9152",
    "name": "Plaza Barrio Recreo",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.917183,
    "lng": -55.551873,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9152 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "plaza-barrio-recreo-r9158",
    "name": "Plaza Barrio Recreo",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.918116,
    "lng": -55.552388,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9158 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "plaza-de-deportes-r9198",
    "name": "Plaza de Deportes",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.922095,
    "lng": -55.553768,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9198 • Micro Ltda. • Líneas: 8, 9"
  },
  {
    "id": "plaza-flores-r9241",
    "name": "Plaza Flores",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.90633,
    "lng": -55.545953,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9241 • Micro Ltda. • Líneas: 1, 3, 5, 8, 9, 13, 26"
  },
  {
    "id": "plazoleta-l-m-techera-r9332",
    "name": "Plazoleta L.M. Techera",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.907932,
    "lng": -55.561101,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9332 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "policlinica-lagunon-r9058",
    "name": "Policlínica Lagunón",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.929105,
    "lng": -55.560024,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9058 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "policlinica-lagunon-r9062",
    "name": "Policlínica Lagunón",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.930605,
    "lng": -55.562339,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9062 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "policlinica-rampla-r9291",
    "name": "Policlínica Rampla",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.915644,
    "lng": -55.527189,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9291 • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "policlinica-tres-cruces-r9015",
    "name": "Policlínica Tres Cruces",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.920011,
    "lng": -55.553304,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9015 • Micro Ltda. • Líneas: 2, 3"
  },
  {
    "id": "pdte-giro-a-saravia-r9025",
    "name": "Presidente Giró - A. Saravia",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.924314,
    "lng": -55.556031,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9025 • Micro Ltda. • Líneas: 2, 3"
  },
  {
    "id": "pdte-giro-cementerio-r9051",
    "name": "Presidente Giró - Cementerio",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.92745,
    "lng": -55.558361,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9051 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "pdte-giro-cementerio-r9052",
    "name": "Presidente Giró - Cementerio",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.928073,
    "lng": -55.559179,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9052 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "pdte-giro-j-rodriguez-r9024",
    "name": "Presidente Giró - J. Rodríguez",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.923468,
    "lng": -55.555791,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9024 • Micro Ltda. • Líneas: 2, 3"
  },
  {
    "id": "pdte-giro-j-zudanez-r9026",
    "name": "Presidente Giró - J. Zudañez",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.924844,
    "lng": -55.5566,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9026 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "pdte-giro-maciel-r9019",
    "name": "Presidente Giró - Maciel",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.922254,
    "lng": -55.554933,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9019 • Micro Ltda. • Líneas: 2, 3"
  },
  {
    "id": "pdte-giro-maciel-r9020",
    "name": "Presidente Giró - Maciel",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.922816,
    "lng": -55.55538,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9020 • Micro Ltda. • Líneas: 2, 3"
  },
  {
    "id": "pdte-giro-s-blanco-r9029",
    "name": "Presidente Giró - S. Blanco",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.925743,
    "lng": -55.556962,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9029 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "pdte-giro-s-garcia-r9039",
    "name": "Presidente Giró - S. García",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.926197,
    "lng": -55.557638,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9039 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "pdte-giro-s-garcia-r9043",
    "name": "Presidente Giró - S. García",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.926777,
    "lng": -55.558027,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9043 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "pdte-giro-yapeyu-r9018",
    "name": "Presidente Giró - Yapeyú",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.921117,
    "lng": -55.554486,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9018 • Micro Ltda. • Líneas: 2, 3"
  },
  {
    "id": "pte-viera-a-nieto-clavera-r9242",
    "name": "Presidente Viera - A. Nieto Clavera",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.941123,
    "lng": -55.557255,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9242 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-a-nieto-clavera-r9246",
    "name": "Presidente Viera - A. Nieto Clavera",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.942081,
    "lng": -55.556944,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9246 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-agraciada-r9255",
    "name": "Presidente Viera - Agraciada",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.904356,
    "lng": -55.546782,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9255 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-dr-l-guadalupe-r9274",
    "name": "Presidente Viera - Doctor L. Guadalupe",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.90953,
    "lng": -55.551424,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9274 • Micro Ltda. • Líneas: 1, 13, 26"
  },
  {
    "id": "pte-viera-dr-ugon-r9234",
    "name": "Presidente Viera - Doctor Ugón",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.939161,
    "lng": -55.558549,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9234 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-j-b-y-ordonez-r9277",
    "name": "Presidente Viera - J. B. y Ordóñez",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.908133,
    "lng": -55.548816,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": true,
    "landmarks": "Parada R9277 • Micro Ltda. • Líneas: 1, 6, 13, 26"
  },
  {
    "id": "pdte-viera-j-m-damborearena-r9201",
    "name": "Presidente Viera - J. M. Damborearena",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.933036,
    "lng": -55.562236,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9201 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-j-p-varela-r9217",
    "name": "Presidente Viera - J. P. Varela",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.936717,
    "lng": -55.559982,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9217 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-j-m-damborearena-r9202",
    "name": "Presidente Viera - J.M. Damborearena",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.933958,
    "lng": -55.561529,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9202 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-l-b-berres-r9207",
    "name": "Presidente Viera - L. B. Berres",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.934561,
    "lng": -55.561123,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9207 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-l-b-berres-r9209",
    "name": "Presidente Viera - L. B. Berres",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.935794,
    "lng": -55.560753,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9209 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-o-d-gestido-r9229",
    "name": "Presidente Viera - O. D. Gestido",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.938589,
    "lng": -55.558869,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9229 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "pdte-viera-olmedo-r9288",
    "name": "Presidente Viera - Olmedo",
    "locality": "Mandubí / Rivera",
    "zone": "ciudad",
    "lat": -30.910278,
    "lng": -55.552341,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": true,
    "accessibility": false,
    "landmarks": "Parada R9288 • Micro Ltda. • Líneas: 1, 13, 26"
  },
  {
    "id": "pdte-viera-san-martin-r9236",
    "name": "Presidente Viera - San Martín",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.940317,
    "lng": -55.557702,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9236 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "puente-lagunon-r9060",
    "name": "Puente Lagunón",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.930369,
    "lng": -55.561273,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9060 • Micro Ltda. • Líneas: 2"
  },
  {
    "id": "punto-puerto-seco",
    "name": "Puerto Seco",
    "locality": "Puerto Seco / Rivera",
    "zone": "ciudad",
    "lat": -30.917945,
    "lng": -55.524602,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada SECO • Micro Ltda. • Líneas: 6"
  },
  {
    "id": "parada-r146-r146",
    "name": "Ramón Ocaño Rodríguez",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.908624,
    "lng": -55.550129,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R146 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "parada-r153-r153",
    "name": "Ramón Ocaño Rodríguez y Melchor A. Cuencas",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.911206,
    "lng": -55.551682,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R153 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "rondeau-r9101",
    "name": "Rondeau",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.911266,
    "lng": -55.545257,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9101 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "rondeau-f-queirolo-r9112",
    "name": "Rondeau - F. Queirolo",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.92218,
    "lng": -55.54805,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9112 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "rondeau-m-luz-r9097",
    "name": "Rondeau - M. Luz",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.904233,
    "lng": -55.546747,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9097 • Micro Ltda. • Líneas: 9"
  },
  {
    "id": "ruta-5-rotonda-sarandi-r9382",
    "name": "Ruta 5 - Rotonda Sarandí",
    "locality": "Centro, Rivera",
    "zone": "ciudad",
    "lat": -30.903117,
    "lng": -55.549282,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9382 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "parada-r160-r160",
    "name": "Ruta 5 Brigadier General Fructuoso Rivera",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.903931,
    "lng": -55.551778,
    "categories": [
      "urbano",
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R160 • Micro Ltda. • Líneas: 13, 26"
  },
  {
    "id": "parada-r409-r409",
    "name": "Ruta 5 Brigadier General Fructuoso Rivera y Coronel José Nemecio Escobar",
    "locality": "Lagos del Norte, Rivera",
    "zone": "ciudad",
    "lat": -30.94738,
    "lng": -55.575505,
    "categories": [
      "suburbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R409 • Micro Ltda. • Líneas: 26"
  },
  {
    "id": "saravia-l-romero-r9142",
    "name": "Saravia - L. Romero",
    "locality": "Paso de la Estiba / Rivera",
    "zone": "ciudad",
    "lat": -30.921428,
    "lng": -55.553779,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9142 • Micro Ltda. • Líneas: 3"
  },
  {
    "id": "t-de-medeiros-a-torres-r9368",
    "name": "T. de Medeiros - A. Torres",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.910817,
    "lng": -55.567742,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9368 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "utec-r9374",
    "name": "UTEC",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.913188,
    "lng": -55.572961,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9374 • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "punto-virgencita",
    "name": "Virgencita",
    "locality": "Paso de Castro / Rivera",
    "zone": "ciudad",
    "lat": -30.916214,
    "lng": -55.580154,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada VIRGENCITA • Micro Ltda. • Líneas: 13"
  },
  {
    "id": "viviendas-tres-cruces-r9014",
    "name": "Viviendas Tres Cruces",
    "locality": "Lagunón / Rivera",
    "zone": "ciudad",
    "lat": -30.919305,
    "lng": -55.55297,
    "categories": [
      "urbano"
    ],
    "hasShelter": false,
    "accessibility": false,
    "landmarks": "Parada R9014 • Micro Ltda. • Líneas: 2, 3"
  }
];

// === 9 LÍNEAS OFICIALES DE MICRO LTDA. RIVERA CON HORARIOS REALES ===
export const RIVERA_ROUTES: TransitRoute[] = [
  {
    "id": "micro-l1",
    "code": "L1",
    "name": "Línea 1: Mandubi",
    "operator": "Micro Ltda. Rivera",
    "category": "urbano",
    "color": "#2563eb",
    "origin": "Centro",
    "destination": "Mandubi",
    "frequencyMinutes": 30,
    "durationMinutes": 30,
    "firstDeparture": "00:00",
    "lastDeparture": "23:30",
    "departures": [
      "00:00",
      "06:30",
      "07:00",
      "07:30",
      "08:00",
      "08:30",
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
      "13:30",
      "14:00",
      "14:30",
      "15:00",
      "15:30",
      "16:00",
      "16:30",
      "17:00",
      "17:30",
      "18:00",
      "18:30",
      "19:00",
      "19:30",
      "20:00",
      "20:30",
      "21:00",
      "21:30",
      "22:00",
      "22:30",
      "23:00",
      "23:30"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.5435,
        -30.9045
      ],
      [
        -55.551,
        -30.9095
      ],
      [
        -55.5585,
        -30.9145
      ],
      [
        -55.566,
        -30.9185
      ],
      [
        -55.572,
        -30.9225
      ]
    ],
    "stops": [
      {
        "stopId": "punto-centro",
        "offsetMinutes": 0
      },
      {
        "stopId": "ceballos-sarandi-r9181",
        "offsetMinutes": 1
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 1
      },
      {
        "stopId": "paul-harris-ceballos-r9192",
        "offsetMinutes": 2
      },
      {
        "stopId": "ceballos-dr-g-anolles-r9193",
        "offsetMinutes": 3
      },
      {
        "stopId": "ituzaingo-f-a-de-figueroa-r9196",
        "offsetMinutes": 4
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 4
      },
      {
        "stopId": "agraciada-j-e-rodo-r9215",
        "offsetMinutes": 5
      },
      {
        "stopId": "ituzaingo-f-sanchez-r9230",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-gral-j-a-lavalleja-r9239",
        "offsetMinutes": 6
      },
      {
        "stopId": "plaza-flores-r9241",
        "offsetMinutes": 7
      },
      {
        "stopId": "casa-de-la-cultura-r9259",
        "offsetMinutes": 8
      },
      {
        "stopId": "agraciada-brasil-r9227",
        "offsetMinutes": 9
      },
      {
        "stopId": "ituzaingo-pte-viera-r9262",
        "offsetMinutes": 9
      },
      {
        "stopId": "pdte-viera-j-b-y-ordonez-r9277",
        "offsetMinutes": 10
      },
      {
        "stopId": "punto-mandubi",
        "offsetMinutes": 11
      },
      {
        "stopId": "parada-r67-r67",
        "offsetMinutes": 11
      },
      {
        "stopId": "pdte-viera-dr-l-guadalupe-r9274",
        "offsetMinutes": 12
      },
      {
        "stopId": "pdte-viera-olmedo-r9288",
        "offsetMinutes": 13
      },
      {
        "stopId": "l-a-de-herrera-pdte-viera-r9292",
        "offsetMinutes": 14
      },
      {
        "stopId": "l-a-de-herrera-25-de-agosto-r9296",
        "offsetMinutes": 14
      },
      {
        "stopId": "l-a-de-herrera-misiones-r9303",
        "offsetMinutes": 15
      },
      {
        "stopId": "escuela-n-44-r9312",
        "offsetMinutes": 16
      },
      {
        "stopId": "l-a-de-herrera-w-rodriguez-r9316",
        "offsetMinutes": 16
      },
      {
        "stopId": "j-sosa-c-m-damboriarena-r9321",
        "offsetMinutes": 17
      },
      {
        "stopId": "j-sosa-e-p-sosa-r9327",
        "offsetMinutes": 18
      },
      {
        "stopId": "f-serralta-ecobar-r9336",
        "offsetMinutes": 19
      },
      {
        "stopId": "f-serralta-r-quepfert-r9338",
        "offsetMinutes": 19
      },
      {
        "stopId": "j-escobar-a-l-fernandez-r9339",
        "offsetMinutes": 20
      },
      {
        "stopId": "cnel-n-escobar-a-lavin-r9340",
        "offsetMinutes": 21
      },
      {
        "stopId": "instrucciones-del-ano-xiii-g-machado-r9344",
        "offsetMinutes": 21
      },
      {
        "stopId": "j-escobar-e-compte-r9345",
        "offsetMinutes": 22
      },
      {
        "stopId": "j-escobar-tupambae-r9347",
        "offsetMinutes": 23
      },
      {
        "stopId": "f-serralta-m-garragorry-r9348",
        "offsetMinutes": 24
      },
      {
        "stopId": "g-machado-ramon-ocano-r9350",
        "offsetMinutes": 24
      },
      {
        "stopId": "f-serralta-s-queirolo-r9352",
        "offsetMinutes": 25
      },
      {
        "stopId": "f-serralta-j-lupi-r9353",
        "offsetMinutes": 26
      },
      {
        "stopId": "f-serralta-j-lupi-r9355",
        "offsetMinutes": 26
      },
      {
        "stopId": "f-serralta-n-suarez-r9358",
        "offsetMinutes": 27
      },
      {
        "stopId": "f-serralta-j-torres-r9361",
        "offsetMinutes": 28
      },
      {
        "stopId": "f-serralta-g-dutra-r9366",
        "offsetMinutes": 29
      },
      {
        "stopId": "f-serralta-g-dutra-r9367",
        "offsetMinutes": 29
      },
      {
        "stopId": "f-serralta-r-seinswels-r9375",
        "offsetMinutes": 30
      }
    ],
    "notes": "Pasa por Paso de Castro • Horario Micro Ltda. Rivera"
  },
  {
    "id": "micro-l2",
    "code": "L2",
    "name": "Línea 2: Lagunón",
    "operator": "Micro Ltda. Rivera",
    "category": "urbano",
    "color": "#059669",
    "origin": "Centro",
    "destination": "Lagunón",
    "frequencyMinutes": 30,
    "durationMinutes": 30,
    "firstDeparture": "06:30",
    "lastDeparture": "22:30",
    "departures": [
      "06:30",
      "07:00",
      "07:30",
      "08:00",
      "08:30",
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
      "13:30",
      "14:00",
      "14:30",
      "15:00",
      "15:30",
      "16:00",
      "16:30",
      "17:00",
      "17:30",
      "18:00",
      "18:30",
      "19:00",
      "19:30",
      "20:00",
      "20:30",
      "21:00",
      "21:30",
      "22:00",
      "22:30"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.5455,
        -30.908
      ],
      [
        -55.5525,
        -30.9185
      ],
      [
        -55.5582,
        -30.9275
      ],
      [
        -55.568,
        -30.9355
      ]
    ],
    "stops": [
      {
        "stopId": "paysandu-b-rivera-r9082",
        "offsetMinutes": 0
      },
      {
        "stopId": "punto-centro",
        "offsetMinutes": 1
      },
      {
        "stopId": "paysandu-b-rivera-r9083",
        "offsetMinutes": 1
      },
      {
        "stopId": "ceballos-sarandi-r9181",
        "offsetMinutes": 2
      },
      {
        "stopId": "paysandu-j-m-briz-r9087",
        "offsetMinutes": 2
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 3
      },
      {
        "stopId": "paysandu-j-m-briz-r9088",
        "offsetMinutes": 3
      },
      {
        "stopId": "paul-harris-ceballos-r9192",
        "offsetMinutes": 4
      },
      {
        "stopId": "paysandu-cuaro-r9095",
        "offsetMinutes": 4
      },
      {
        "stopId": "ceballos-dr-g-anolles-r9193",
        "offsetMinutes": 5
      },
      {
        "stopId": "paysandu-cuaro-r9096",
        "offsetMinutes": 5
      },
      {
        "stopId": "ituzaingo-f-a-de-figueroa-r9196",
        "offsetMinutes": 6
      },
      {
        "stopId": "paysandu-j-de-ibarbouru-r9103",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 7
      },
      {
        "stopId": "paysandu-j-de-ibarbouru-r9104",
        "offsetMinutes": 7
      },
      {
        "stopId": "paysandu-ansina-r9115",
        "offsetMinutes": 8
      },
      {
        "stopId": "paysandu-ansina-r9118",
        "offsetMinutes": 8
      },
      {
        "stopId": "paysandu-v-piriz-r9126",
        "offsetMinutes": 9
      },
      {
        "stopId": "paysandu-j-de-oriol-r9132",
        "offsetMinutes": 9
      },
      {
        "stopId": "j-de-oriol-paysandu-r9134",
        "offsetMinutes": 10
      },
      {
        "stopId": "o-d-gestido-f-a-de-figueroa-r9148",
        "offsetMinutes": 11
      },
      {
        "stopId": "o-d-gestido-f-a-de-figueroa-r9150",
        "offsetMinutes": 11
      },
      {
        "stopId": "gral-artigas-dr-ugon-r9184",
        "offsetMinutes": 12
      },
      {
        "stopId": "plaza-artigas-r9214",
        "offsetMinutes": 12
      },
      {
        "stopId": "punto-lagunon",
        "offsetMinutes": 13
      },
      {
        "stopId": "parque-gran-bretana-r9001",
        "offsetMinutes": 13
      },
      {
        "stopId": "parque-gran-bretana-r9002",
        "offsetMinutes": 14
      },
      {
        "stopId": "escuela-n-37-r9003",
        "offsetMinutes": 14
      },
      {
        "stopId": "escuela-n-37-r9004",
        "offsetMinutes": 15
      },
      {
        "stopId": "abasto-r9005",
        "offsetMinutes": 15
      },
      {
        "stopId": "abasto-r9006",
        "offsetMinutes": 16
      },
      {
        "stopId": "apadir-r9008",
        "offsetMinutes": 16
      },
      {
        "stopId": "apadir-r9009",
        "offsetMinutes": 17
      },
      {
        "stopId": "viviendas-tres-cruces-r9014",
        "offsetMinutes": 17
      },
      {
        "stopId": "policlinica-tres-cruces-r9015",
        "offsetMinutes": 18
      },
      {
        "stopId": "giro-yapeyu-r9016",
        "offsetMinutes": 18
      },
      {
        "stopId": "pdte-giro-yapeyu-r9018",
        "offsetMinutes": 19
      },
      {
        "stopId": "pdte-giro-maciel-r9019",
        "offsetMinutes": 19
      },
      {
        "stopId": "pdte-giro-maciel-r9020",
        "offsetMinutes": 20
      },
      {
        "stopId": "pdte-giro-j-rodriguez-r9024",
        "offsetMinutes": 21
      },
      {
        "stopId": "pdte-giro-a-saravia-r9025",
        "offsetMinutes": 21
      },
      {
        "stopId": "pdte-giro-j-zudanez-r9026",
        "offsetMinutes": 22
      },
      {
        "stopId": "pdte-giro-s-blanco-r9029",
        "offsetMinutes": 22
      },
      {
        "stopId": "pdte-giro-s-garcia-r9039",
        "offsetMinutes": 23
      },
      {
        "stopId": "pdte-giro-s-garcia-r9043",
        "offsetMinutes": 23
      },
      {
        "stopId": "pdte-giro-cementerio-r9051",
        "offsetMinutes": 24
      },
      {
        "stopId": "pdte-giro-cementerio-r9052",
        "offsetMinutes": 24
      },
      {
        "stopId": "policlinica-lagunon-r9058",
        "offsetMinutes": 25
      },
      {
        "stopId": "curva-lagunon-r9059",
        "offsetMinutes": 25
      },
      {
        "stopId": "puente-lagunon-r9060",
        "offsetMinutes": 26
      },
      {
        "stopId": "policlinica-lagunon-r9062",
        "offsetMinutes": 26
      },
      {
        "stopId": "c-de-los-santos-d-oribe-r9073",
        "offsetMinutes": 27
      },
      {
        "stopId": "c-de-los-santos-d-oribe-r9074",
        "offsetMinutes": 27
      },
      {
        "stopId": "leandro-gomez-f-carambula-r9167",
        "offsetMinutes": 28
      },
      {
        "stopId": "monsenor-vera-dr-ugon-r9176",
        "offsetMinutes": 28
      },
      {
        "stopId": "parque-internacional-r9178",
        "offsetMinutes": 29
      },
      {
        "stopId": "liceo-1-r9195",
        "offsetMinutes": 29
      },
      {
        "stopId": "biblioteca-r9205",
        "offsetMinutes": 30
      }
    ],
    "notes": "Circuito Centro – Lagunón • Micro Ltda. Rivera"
  },
  {
    "id": "micro-l3",
    "code": "L3",
    "name": "Línea 3: Paso de la Estiba",
    "operator": "Micro Ltda. Rivera",
    "category": "urbano",
    "color": "#0891b2",
    "origin": "Centro",
    "destination": "Paso de la Estiba",
    "frequencyMinutes": 30,
    "durationMinutes": 35,
    "firstDeparture": "00:00",
    "lastDeparture": "23:30",
    "departures": [
      "00:00",
      "00:30",
      "06:30",
      "07:00",
      "07:30",
      "08:00",
      "08:30",
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
      "13:30",
      "14:00",
      "14:30",
      "15:00",
      "15:30",
      "16:00",
      "16:30",
      "17:00",
      "17:30",
      "18:00",
      "18:30",
      "19:00",
      "19:30",
      "20:00",
      "20:30",
      "21:00",
      "21:30",
      "22:00",
      "22:30",
      "23:00",
      "23:30"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.546,
        -30.909
      ],
      [
        -55.5535,
        -30.921
      ],
      [
        -55.5625,
        -30.9325
      ],
      [
        -55.5565,
        -30.9425
      ]
    ],
    "stops": [
      {
        "stopId": "brasil-cuaro-r9162",
        "offsetMinutes": 0
      },
      {
        "stopId": "punto-centro",
        "offsetMinutes": 1
      },
      {
        "stopId": "ceballos-sarandi-r9181",
        "offsetMinutes": 1
      },
      {
        "stopId": "cuaro-brasil-r9165",
        "offsetMinutes": 2
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 2
      },
      {
        "stopId": "club-lavalleja-r9231",
        "offsetMinutes": 3
      },
      {
        "stopId": "pdte-viera-agraciada-r9255",
        "offsetMinutes": 3
      },
      {
        "stopId": "punto-estiba",
        "offsetMinutes": 4
      },
      {
        "stopId": "ituzaingo-f-a-de-figueroa-r9196",
        "offsetMinutes": 4
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 5
      },
      {
        "stopId": "a-saravia-s-blanco-r9034",
        "offsetMinutes": 6
      },
      {
        "stopId": "agraciada-j-e-rodo-r9215",
        "offsetMinutes": 6
      },
      {
        "stopId": "a-saravia-s-blanco-r9035",
        "offsetMinutes": 7
      },
      {
        "stopId": "ituzaingo-f-sanchez-r9230",
        "offsetMinutes": 7
      },
      {
        "stopId": "ituzaingo-gral-j-a-lavalleja-r9239",
        "offsetMinutes": 8
      },
      {
        "stopId": "plaza-flores-r9241",
        "offsetMinutes": 8
      },
      {
        "stopId": "agraciada-brasil-r9227",
        "offsetMinutes": 9
      },
      {
        "stopId": "a-saravia-v-benavidez-r9046",
        "offsetMinutes": 9
      },
      {
        "stopId": "ituzaingo-pte-viera-r9262",
        "offsetMinutes": 10
      },
      {
        "stopId": "a-saravia-v-benavidez-r9047",
        "offsetMinutes": 11
      },
      {
        "stopId": "curva-de-la-ese-r9065",
        "offsetMinutes": 11
      },
      {
        "stopId": "curva-de-la-ese-r9068",
        "offsetMinutes": 12
      },
      {
        "stopId": "escuela-n-45-r9078",
        "offsetMinutes": 12
      },
      {
        "stopId": "escuela-45-r9080",
        "offsetMinutes": 13
      },
      {
        "stopId": "a-saravia-rondeau-r9084",
        "offsetMinutes": 13
      },
      {
        "stopId": "a-saravia-rondeau-r9085",
        "offsetMinutes": 14
      },
      {
        "stopId": "a-saravia-s-velloso-r9089",
        "offsetMinutes": 14
      },
      {
        "stopId": "a-saravia-s-velloso-r9090",
        "offsetMinutes": 15
      },
      {
        "stopId": "a-saravia-j-arteaga-r9110",
        "offsetMinutes": 16
      },
      {
        "stopId": "abasto-r9005",
        "offsetMinutes": 16
      },
      {
        "stopId": "a-saravia-j-arteaga-r9113",
        "offsetMinutes": 17
      },
      {
        "stopId": "a-saravia-j-leguizamon-r9130",
        "offsetMinutes": 17
      },
      {
        "stopId": "a-saravia-j-leguizamon-r9135",
        "offsetMinutes": 18
      },
      {
        "stopId": "viviendas-tres-cruces-r9014",
        "offsetMinutes": 18
      },
      {
        "stopId": "policlinica-tres-cruces-r9015",
        "offsetMinutes": 19
      },
      {
        "stopId": "a-saravia-l-romero-r9141",
        "offsetMinutes": 19
      },
      {
        "stopId": "giro-yapeyu-r9016",
        "offsetMinutes": 20
      },
      {
        "stopId": "pdte-giro-yapeyu-r9018",
        "offsetMinutes": 21
      },
      {
        "stopId": "saravia-l-romero-r9142",
        "offsetMinutes": 21
      },
      {
        "stopId": "club-cunapiru-r9145",
        "offsetMinutes": 22
      },
      {
        "stopId": "pdte-giro-maciel-r9019",
        "offsetMinutes": 22
      },
      {
        "stopId": "pdte-giro-maciel-r9020",
        "offsetMinutes": 23
      },
      {
        "stopId": "a-saravia-g-perez-r9146",
        "offsetMinutes": 23
      },
      {
        "stopId": "pdte-giro-j-rodriguez-r9024",
        "offsetMinutes": 24
      },
      {
        "stopId": "pdte-giro-a-saravia-r9025",
        "offsetMinutes": 24
      },
      {
        "stopId": "a-saravia-r-e-tal-r9149",
        "offsetMinutes": 25
      },
      {
        "stopId": "a-saravia-r-e-tal-r9154",
        "offsetMinutes": 26
      },
      {
        "stopId": "a-saravia-i-nunez-r9156",
        "offsetMinutes": 26
      },
      {
        "stopId": "a-saravia-i-nunez-r9157",
        "offsetMinutes": 27
      },
      {
        "stopId": "a-saravia-s-nievas-r9160",
        "offsetMinutes": 27
      },
      {
        "stopId": "a-saravia-r-araujo-r9163",
        "offsetMinutes": 28
      },
      {
        "stopId": "cuaro-c-reyles-r9175",
        "offsetMinutes": 28
      },
      {
        "stopId": "cuaro-a-ortega-r9187",
        "offsetMinutes": 29
      },
      {
        "stopId": "pdte-viera-j-m-damborearena-r9201",
        "offsetMinutes": 29
      },
      {
        "stopId": "pdte-viera-j-m-damborearena-r9202",
        "offsetMinutes": 30
      },
      {
        "stopId": "pdte-viera-l-b-berres-r9207",
        "offsetMinutes": 31
      },
      {
        "stopId": "pdte-viera-l-b-berres-r9209",
        "offsetMinutes": 31
      },
      {
        "stopId": "pdte-viera-j-p-varela-r9217",
        "offsetMinutes": 32
      },
      {
        "stopId": "escuela-n-132-r9221",
        "offsetMinutes": 32
      },
      {
        "stopId": "pdte-viera-o-d-gestido-r9229",
        "offsetMinutes": 33
      },
      {
        "stopId": "pte-viera-dr-ugon-r9234",
        "offsetMinutes": 33
      },
      {
        "stopId": "pdte-viera-san-martin-r9236",
        "offsetMinutes": 34
      },
      {
        "stopId": "pte-viera-a-nieto-clavera-r9242",
        "offsetMinutes": 34
      },
      {
        "stopId": "pdte-viera-a-nieto-clavera-r9246",
        "offsetMinutes": 35
      }
    ],
    "notes": "Pasa por Lagunón • Micro Ltda. Rivera"
  },
  {
    "id": "micro-l5",
    "code": "L5",
    "name": "Línea 5: Santa Teresa",
    "operator": "Micro Ltda. Rivera",
    "category": "urbano",
    "color": "#d97706",
    "origin": "Marconi",
    "destination": "Santa Teresa",
    "frequencyMinutes": 30,
    "durationMinutes": 32,
    "firstDeparture": "00:00",
    "lastDeparture": "23:30",
    "departures": [
      "00:00",
      "06:30",
      "07:00",
      "07:30",
      "08:00",
      "08:30",
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
      "13:30",
      "14:00",
      "14:30",
      "15:00",
      "15:30",
      "16:00",
      "16:30",
      "17:00",
      "17:30",
      "18:00",
      "18:30",
      "19:00",
      "19:30",
      "20:00",
      "20:30",
      "21:00",
      "21:30",
      "22:00",
      "22:30",
      "23:00",
      "23:30"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5325,
        -30.904
      ],
      [
        -55.5418,
        -30.9015
      ],
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.5485,
        -30.913
      ],
      [
        -55.546,
        -30.9245
      ],
      [
        -55.5445,
        -30.9345
      ]
    ],
    "stops": [
      {
        "stopId": "atilio-paiva-f-a-de-figueroa-r9208",
        "offsetMinutes": 0
      },
      {
        "stopId": "d-f-crespo-f-a-figueroa-r9220",
        "offsetMinutes": 1
      },
      {
        "stopId": "atilio-paiva-j-e-rodo-r9232",
        "offsetMinutes": 1
      },
      {
        "stopId": "punto-barrio",
        "offsetMinutes": 2
      },
      {
        "stopId": "punto-marconi",
        "offsetMinutes": 3
      },
      {
        "stopId": "atilio-paiva-p-harris-r9197",
        "offsetMinutes": 3
      },
      {
        "stopId": "atilio-paiva-monsenor-vera-r9222",
        "offsetMinutes": 4
      },
      {
        "stopId": "cerro-marconi-r9238",
        "offsetMinutes": 4
      },
      {
        "stopId": "av-italia-pte-viera-r9260",
        "offsetMinutes": 5
      },
      {
        "stopId": "corralon-departamental-r9280",
        "offsetMinutes": 6
      },
      {
        "stopId": "agraciada-brasil-r9227",
        "offsetMinutes": 6
      },
      {
        "stopId": "av-italia-o-riera-r9293",
        "offsetMinutes": 7
      },
      {
        "stopId": "agraciada-j-e-rodo-r9215",
        "offsetMinutes": 8
      },
      {
        "stopId": "escuela-n-64-r9295",
        "offsetMinutes": 8
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 9
      },
      {
        "stopId": "ituzaingo-f-sanchez-r9230",
        "offsetMinutes": 9
      },
      {
        "stopId": "ituzaingo-f-a-de-figueroa-r9196",
        "offsetMinutes": 10
      },
      {
        "stopId": "av-italia-sotelo-r9298",
        "offsetMinutes": 11
      },
      {
        "stopId": "ceballos-dr-g-anolles-r9193",
        "offsetMinutes": 11
      },
      {
        "stopId": "ituzaingo-gral-j-a-lavalleja-r9239",
        "offsetMinutes": 12
      },
      {
        "stopId": "escuela-n-64-r9299",
        "offsetMinutes": 13
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 13
      },
      {
        "stopId": "av-italia-sotelo-r9300",
        "offsetMinutes": 14
      },
      {
        "stopId": "plaza-flores-r9241",
        "offsetMinutes": 14
      },
      {
        "stopId": "ceballos-sarandi-r9181",
        "offsetMinutes": 15
      },
      {
        "stopId": "av-italia-e-regules-r9301",
        "offsetMinutes": 16
      },
      {
        "stopId": "av-italia-e-regules-r9302",
        "offsetMinutes": 16
      },
      {
        "stopId": "av-italia-vaz-ferreira-r9306",
        "offsetMinutes": 17
      },
      {
        "stopId": "av-italia-vaz-ferreira-r9307",
        "offsetMinutes": 18
      },
      {
        "stopId": "av-italia-j-cairello-r9310",
        "offsetMinutes": 18
      },
      {
        "stopId": "ituzaingo-pte-viera-r9262",
        "offsetMinutes": 19
      },
      {
        "stopId": "av-italia-j-cairello-r9311",
        "offsetMinutes": 19
      },
      {
        "stopId": "av-italia-a-nunez-r9314",
        "offsetMinutes": 20
      },
      {
        "stopId": "av-italia-a-nunez-r9315",
        "offsetMinutes": 21
      },
      {
        "stopId": "av-italia-bacacay-r9317",
        "offsetMinutes": 21
      },
      {
        "stopId": "av-italia-bacacay-r9318",
        "offsetMinutes": 22
      },
      {
        "stopId": "av-italia-polocastro-r9319",
        "offsetMinutes": 23
      },
      {
        "stopId": "av-italia-polocastro-j-vidal-r9320",
        "offsetMinutes": 23
      },
      {
        "stopId": "av-italia-vidal-r9323",
        "offsetMinutes": 24
      },
      {
        "stopId": "av-italia-e-mendoca-r9326",
        "offsetMinutes": 24
      },
      {
        "stopId": "av-italia-l-m-techera-r9328",
        "offsetMinutes": 25
      },
      {
        "stopId": "av-italia-s-sierra-r9333",
        "offsetMinutes": 26
      },
      {
        "stopId": "av-italia-s-sierra-r9334",
        "offsetMinutes": 26
      },
      {
        "stopId": "pedro-carballo-f-munoz-r9335",
        "offsetMinutes": 27
      },
      {
        "stopId": "m-barreiro-j-j-vasquez-r9341",
        "offsetMinutes": 28
      },
      {
        "stopId": "m-barreiro-j-j-vazquez-r9343",
        "offsetMinutes": 28
      },
      {
        "stopId": "m-barreiro-a-lapido-r9349",
        "offsetMinutes": 29
      },
      {
        "stopId": "m-barreiro-c-anaya-r9351",
        "offsetMinutes": 29
      },
      {
        "stopId": "m-barreiro-gral-lavalle-r9354",
        "offsetMinutes": 30
      },
      {
        "stopId": "m-barreiro-gral-lavalle-r9356",
        "offsetMinutes": 31
      },
      {
        "stopId": "cam-arroyo-sauzal-m-barreiro-r9360",
        "offsetMinutes": 31
      },
      {
        "stopId": "parque-internacional-r9178",
        "offsetMinutes": 32
      }
    ],
    "notes": "Circuito Cerro Marconi – Centro – Santa Teresa • Micro Ltda. Rivera"
  },
  {
    "id": "micro-l6",
    "code": "L6",
    "name": "Línea 6: Puerto Seco",
    "operator": "Micro Ltda. Rivera",
    "category": "urbano",
    "color": "#dc2626",
    "origin": "Centro",
    "destination": "Puerto Seco",
    "frequencyMinutes": 20,
    "durationMinutes": 25,
    "firstDeparture": "06:00",
    "lastDeparture": "22:00",
    "departures": [
      "06:00",
      "06:20",
      "06:40",
      "07:00",
      "07:20",
      "07:40",
      "08:00",
      "08:20",
      "08:40",
      "09:00",
      "09:20",
      "09:40",
      "10:00",
      "10:20",
      "10:40",
      "11:00",
      "11:20",
      "11:40",
      "12:00",
      "12:20",
      "12:40",
      "13:00",
      "13:20",
      "13:40",
      "14:00",
      "14:20",
      "14:40",
      "15:00",
      "15:20",
      "15:40",
      "16:00",
      "16:20",
      "16:40",
      "17:00",
      "17:20",
      "17:40",
      "18:00",
      "18:20",
      "18:40",
      "19:00",
      "19:20",
      "19:40",
      "20:00",
      "20:20",
      "20:40",
      "21:00",
      "21:20",
      "21:40",
      "22:00"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.5418,
        -30.9055
      ],
      [
        -55.5355,
        -30.9095
      ],
      [
        -55.529,
        -30.914
      ],
      [
        -55.524,
        -30.9185
      ]
    ],
    "stops": [
      {
        "stopId": "punto-centro",
        "offsetMinutes": 0
      },
      {
        "stopId": "brasil-d-f-crespo-r9251",
        "offsetMinutes": 1
      },
      {
        "stopId": "ceballos-sarandi-r9181",
        "offsetMinutes": 2
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 2
      },
      {
        "stopId": "paul-harris-ceballos-r9192",
        "offsetMinutes": 3
      },
      {
        "stopId": "j-b-y-ordonez-gral-j-a-lavalleja-r9257",
        "offsetMinutes": 4
      },
      {
        "stopId": "brasil-las-piedras-r9258",
        "offsetMinutes": 5
      },
      {
        "stopId": "ituzaingo-f-a-de-figueroa-r9196",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-f-sanchez-r9230",
        "offsetMinutes": 7
      },
      {
        "stopId": "ituzaingo-gral-j-a-lavalleja-r9239",
        "offsetMinutes": 8
      },
      {
        "stopId": "brasil-19-de-junio-r9266",
        "offsetMinutes": 9
      },
      {
        "stopId": "ituzaingo-pte-viera-r9262",
        "offsetMinutes": 10
      },
      {
        "stopId": "gral-artigas-pedro-irigoyen-r9276",
        "offsetMinutes": 10
      },
      {
        "stopId": "pdte-viera-j-b-y-ordonez-r9277",
        "offsetMinutes": 11
      },
      {
        "stopId": "p-irigoyen-j-e-rodo-r9285",
        "offsetMinutes": 12
      },
      {
        "stopId": "brasil-a-carambula-r9287",
        "offsetMinutes": 13
      },
      {
        "stopId": "plaza-artigas-r9214",
        "offsetMinutes": 14
      },
      {
        "stopId": "piscina-sarandi-universitario-r9297",
        "offsetMinutes": 15
      },
      {
        "stopId": "paul-harris-rep-argentina-r9224",
        "offsetMinutes": 15
      },
      {
        "stopId": "libano-yamandu-r9226",
        "offsetMinutes": 16
      },
      {
        "stopId": "alrivo-esteves-s-queirolo-r9228",
        "offsetMinutes": 17
      },
      {
        "stopId": "altivo-esteves-f-cotteins-r9235",
        "offsetMinutes": 18
      },
      {
        "stopId": "escuela-n-9-r9245",
        "offsetMinutes": 19
      },
      {
        "stopId": "altivo-esteves-bonilla-r9249",
        "offsetMinutes": 19
      },
      {
        "stopId": "j-b-y-ordodez-d-lamas-r9267",
        "offsetMinutes": 20
      },
      {
        "stopId": "altivo-esteves-e-pachiarotti-r9271",
        "offsetMinutes": 21
      },
      {
        "stopId": "club-union-boulevard-r9272",
        "offsetMinutes": 22
      },
      {
        "stopId": "policlinica-rampla-r9291",
        "offsetMinutes": 23
      },
      {
        "stopId": "altivo-esteves-z-michelini-r9294",
        "offsetMinutes": 23
      },
      {
        "stopId": "b-freitas-e-pachiarotti-r9313",
        "offsetMinutes": 24
      },
      {
        "stopId": "punto-puerto-seco",
        "offsetMinutes": 25
      }
    ],
    "notes": "Circuito Centro – Cinco Bocas – Puerto Seco • Micro Ltda. Rivera"
  },
  {
    "id": "micro-l8",
    "code": "L8",
    "name": "Línea 8: Escuela N54",
    "operator": "Micro Ltda. Rivera",
    "category": "urbano",
    "color": "#7c3aed",
    "origin": "Centro",
    "destination": "Escuela N54",
    "frequencyMinutes": 35,
    "durationMinutes": 28,
    "firstDeparture": "06:00",
    "lastDeparture": "21:35",
    "departures": [
      "06:00",
      "06:35",
      "07:00",
      "07:35",
      "08:00",
      "08:35",
      "09:00",
      "09:35",
      "10:00",
      "10:35",
      "11:00",
      "11:35",
      "12:00",
      "12:35",
      "13:00",
      "13:35",
      "14:00",
      "14:35",
      "15:00",
      "15:35",
      "16:00",
      "16:35",
      "17:00",
      "17:35",
      "18:00",
      "18:35",
      "19:00",
      "19:35",
      "20:00",
      "20:35",
      "21:00",
      "21:35"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.5495,
        -30.9105
      ],
      [
        -55.553,
        -30.9195
      ],
      [
        -55.5555,
        -30.9285
      ]
    ],
    "stops": [
      {
        "stopId": "parada-r245-r245",
        "offsetMinutes": 0
      },
      {
        "stopId": "brasil-cuaro-r9162",
        "offsetMinutes": 0
      },
      {
        "stopId": "j-e-rodo-m-aristegui-r9127",
        "offsetMinutes": 1
      },
      {
        "stopId": "ceballos-sarandi-r9181",
        "offsetMinutes": 1
      },
      {
        "stopId": "j-e-rodo-cuaro-r9139",
        "offsetMinutes": 2
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 2
      },
      {
        "stopId": "m-aristegui-brasil-r9147",
        "offsetMinutes": 2
      },
      {
        "stopId": "j-e-rodo-j-de-ibarbourou-r9153",
        "offsetMinutes": 3
      },
      {
        "stopId": "f-sanchez-j-m-damborearena-r9161",
        "offsetMinutes": 3
      },
      {
        "stopId": "f-sanchez-l-b-berres-r9170",
        "offsetMinutes": 4
      },
      {
        "stopId": "ituzaingo-f-a-de-figueroa-r9196",
        "offsetMinutes": 4
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 5
      },
      {
        "stopId": "j-e-rodo-j-de-oriol-r9177",
        "offsetMinutes": 5
      },
      {
        "stopId": "f-sanchez-v-piriz-r9183",
        "offsetMinutes": 5
      },
      {
        "stopId": "agraciada-j-e-rodo-r9215",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-f-sanchez-r9230",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-gral-j-a-lavalleja-r9239",
        "offsetMinutes": 7
      },
      {
        "stopId": "plaza-flores-r9241",
        "offsetMinutes": 7
      },
      {
        "stopId": "j-e-rodo-leandro-gomez-r9185",
        "offsetMinutes": 7
      },
      {
        "stopId": "f-sanchez-o-d-gestido-r9189",
        "offsetMinutes": 8
      },
      {
        "stopId": "ituzaingo-pte-viera-r9262",
        "offsetMinutes": 8
      },
      {
        "stopId": "f-sanchez-p-quesada-r9206",
        "offsetMinutes": 9
      },
      {
        "stopId": "j-e-rodo-uruguay-r9210",
        "offsetMinutes": 9
      },
      {
        "stopId": "f-sanchez-agraciada-r9225",
        "offsetMinutes": 9
      },
      {
        "stopId": "parada-r273-r273",
        "offsetMinutes": 10
      },
      {
        "stopId": "parada-r282-r282",
        "offsetMinutes": 10
      },
      {
        "stopId": "parada-r283-r283",
        "offsetMinutes": 11
      },
      {
        "stopId": "parada-r285-r285",
        "offsetMinutes": 11
      },
      {
        "stopId": "parada-r292-r292",
        "offsetMinutes": 12
      },
      {
        "stopId": "parada-r296-r296",
        "offsetMinutes": 12
      },
      {
        "stopId": "parada-r308-r308",
        "offsetMinutes": 12
      },
      {
        "stopId": "f-romero-l-cavia-r9109",
        "offsetMinutes": 13
      },
      {
        "stopId": "f-romero-l-cavia-r9111",
        "offsetMinutes": 13
      },
      {
        "stopId": "f-romero-s-nievas-r9121",
        "offsetMinutes": 14
      },
      {
        "stopId": "f-romero-s-nievas-r9122",
        "offsetMinutes": 14
      },
      {
        "stopId": "escuela-n-111-r9124",
        "offsetMinutes": 14
      },
      {
        "stopId": "escuela-n-111-r9125",
        "offsetMinutes": 15
      },
      {
        "stopId": "f-romero-m-martinez-r9128",
        "offsetMinutes": 15
      },
      {
        "stopId": "f-romero-j-rosas-r9133",
        "offsetMinutes": 16
      },
      {
        "stopId": "l-romero-a-saravia-r9140",
        "offsetMinutes": 16
      },
      {
        "stopId": "f-romero-a-perdomo-r9143",
        "offsetMinutes": 16
      },
      {
        "stopId": "f-romero-h-de-barros-r9144",
        "offsetMinutes": 17
      },
      {
        "stopId": "plaza-barrio-recreo-r9152",
        "offsetMinutes": 17
      },
      {
        "stopId": "liceo-n-2-r9155",
        "offsetMinutes": 18
      },
      {
        "stopId": "plaza-barrio-recreo-r9158",
        "offsetMinutes": 18
      },
      {
        "stopId": "comeri-r9164",
        "offsetMinutes": 19
      },
      {
        "stopId": "f-romero-m-luz-r9169",
        "offsetMinutes": 19
      },
      {
        "stopId": "m-luz-f-romero-r9171",
        "offsetMinutes": 19
      },
      {
        "stopId": "m-luz-j-leguizamon-r9180",
        "offsetMinutes": 20
      },
      {
        "stopId": "a-saravia-l-romero-r9141",
        "offsetMinutes": 20
      },
      {
        "stopId": "m-luz-j-leguizamon-r9182",
        "offsetMinutes": 21
      },
      {
        "stopId": "m-luz-i-nunez-r9188",
        "offsetMinutes": 21
      },
      {
        "stopId": "m-luz-i-nunez-r9190",
        "offsetMinutes": 21
      },
      {
        "stopId": "plaza-de-deportes-r9198",
        "offsetMinutes": 22
      },
      {
        "stopId": "liceo-dra-c-pomoli-r9200",
        "offsetMinutes": 22
      },
      {
        "stopId": "club-cunapiru-r9145",
        "offsetMinutes": 23
      },
      {
        "stopId": "m-luz-caminitos-r9203",
        "offsetMinutes": 23
      },
      {
        "stopId": "m-luz-caminitos-r9204",
        "offsetMinutes": 23
      },
      {
        "stopId": "a-saravia-g-perez-r9146",
        "offsetMinutes": 24
      },
      {
        "stopId": "liceo-n-6-r9216",
        "offsetMinutes": 24
      },
      {
        "stopId": "ceibal-piedra-furada-r9218",
        "offsetMinutes": 25
      },
      {
        "stopId": "ceibal-quebracho-r9243",
        "offsetMinutes": 25
      },
      {
        "stopId": "ceibal-quebracho-r9247",
        "offsetMinutes": 26
      },
      {
        "stopId": "ceibal-molles-r9263",
        "offsetMinutes": 26
      },
      {
        "stopId": "ceibal-anacahuita-r9278",
        "offsetMinutes": 26
      },
      {
        "stopId": "ceibal-arrayan-r9281",
        "offsetMinutes": 27
      },
      {
        "stopId": "ceibal-f-munoz-r9304",
        "offsetMinutes": 27
      },
      {
        "stopId": "ceibal-f-munoz-r9305",
        "offsetMinutes": 28
      },
      {
        "stopId": "escuela-n-54-r9308",
        "offsetMinutes": 28
      }
    ],
    "notes": "Horario por frecuencias • Micro Ltda. Rivera"
  },
  {
    "id": "micro-l9",
    "code": "L9",
    "name": "Línea 9: Comeri Paso de la Estiba",
    "operator": "Micro Ltda. Rivera",
    "category": "urbano",
    "color": "#db2777",
    "origin": "Centro",
    "destination": "Comeri / Estiba",
    "frequencyMinutes": 35,
    "durationMinutes": 32,
    "firstDeparture": "06:00",
    "lastDeparture": "21:35",
    "departures": [
      "06:00",
      "06:35",
      "07:00",
      "07:35",
      "08:00",
      "08:35",
      "09:00",
      "09:35",
      "10:00",
      "10:35",
      "11:00",
      "11:35",
      "12:00",
      "12:35",
      "13:00",
      "13:35",
      "14:00",
      "14:35",
      "15:00",
      "15:35",
      "16:00",
      "16:35",
      "17:00",
      "17:35",
      "18:00",
      "18:35",
      "19:00",
      "19:35",
      "20:00",
      "20:35",
      "21:00",
      "21:35"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.545,
        -30.91
      ],
      [
        -55.548,
        -30.922
      ],
      [
        -55.5515,
        -30.9335
      ],
      [
        -55.5535,
        -30.9395
      ]
    ],
    "stops": [
      {
        "stopId": "parada-r245-r245",
        "offsetMinutes": 0
      },
      {
        "stopId": "brasil-cuaro-r9162",
        "offsetMinutes": 1
      },
      {
        "stopId": "j-e-rodo-m-aristegui-r9127",
        "offsetMinutes": 1
      },
      {
        "stopId": "ceballos-sarandi-r9181",
        "offsetMinutes": 2
      },
      {
        "stopId": "j-e-rodo-cuaro-r9139",
        "offsetMinutes": 2
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 3
      },
      {
        "stopId": "m-aristegui-brasil-r9147",
        "offsetMinutes": 3
      },
      {
        "stopId": "rondeau-m-luz-r9097",
        "offsetMinutes": 4
      },
      {
        "stopId": "j-e-rodo-j-de-ibarbourou-r9153",
        "offsetMinutes": 4
      },
      {
        "stopId": "f-sanchez-j-m-damborearena-r9161",
        "offsetMinutes": 5
      },
      {
        "stopId": "f-sanchez-l-b-berres-r9170",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-f-a-de-figueroa-r9196",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 7
      },
      {
        "stopId": "j-e-rodo-j-de-oriol-r9177",
        "offsetMinutes": 7
      },
      {
        "stopId": "f-sanchez-v-piriz-r9183",
        "offsetMinutes": 8
      },
      {
        "stopId": "agraciada-j-e-rodo-r9215",
        "offsetMinutes": 8
      },
      {
        "stopId": "ituzaingo-f-sanchez-r9230",
        "offsetMinutes": 9
      },
      {
        "stopId": "ituzaingo-gral-j-a-lavalleja-r9239",
        "offsetMinutes": 10
      },
      {
        "stopId": "plaza-flores-r9241",
        "offsetMinutes": 10
      },
      {
        "stopId": "j-e-rodo-leandro-gomez-r9185",
        "offsetMinutes": 11
      },
      {
        "stopId": "f-sanchez-o-d-gestido-r9189",
        "offsetMinutes": 11
      },
      {
        "stopId": "ituzaingo-pte-viera-r9262",
        "offsetMinutes": 12
      },
      {
        "stopId": "f-sanchez-p-quesada-r9206",
        "offsetMinutes": 12
      },
      {
        "stopId": "m-luz-j-espaltes-r9100",
        "offsetMinutes": 13
      },
      {
        "stopId": "j-e-rodo-uruguay-r9210",
        "offsetMinutes": 13
      },
      {
        "stopId": "f-sanchez-agraciada-r9225",
        "offsetMinutes": 14
      },
      {
        "stopId": "parada-r273-r273",
        "offsetMinutes": 15
      },
      {
        "stopId": "rondeau-r9101",
        "offsetMinutes": 15
      },
      {
        "stopId": "parada-r308-r308",
        "offsetMinutes": 16
      },
      {
        "stopId": "f-romero-l-cavia-r9109",
        "offsetMinutes": 16
      },
      {
        "stopId": "f-romero-l-cavia-r9111",
        "offsetMinutes": 17
      },
      {
        "stopId": "f-romero-s-nievas-r9121",
        "offsetMinutes": 17
      },
      {
        "stopId": "f-romero-s-nievas-r9122",
        "offsetMinutes": 18
      },
      {
        "stopId": "escuela-n-111-r9124",
        "offsetMinutes": 19
      },
      {
        "stopId": "escuela-n-111-r9125",
        "offsetMinutes": 19
      },
      {
        "stopId": "f-romero-m-martinez-r9128",
        "offsetMinutes": 20
      },
      {
        "stopId": "f-romero-j-rosas-r9133",
        "offsetMinutes": 20
      },
      {
        "stopId": "l-romero-a-saravia-r9140",
        "offsetMinutes": 21
      },
      {
        "stopId": "m-luz-j-espaltes-r9102",
        "offsetMinutes": 21
      },
      {
        "stopId": "f-romero-a-perdomo-r9143",
        "offsetMinutes": 22
      },
      {
        "stopId": "f-romero-h-de-barros-r9144",
        "offsetMinutes": 22
      },
      {
        "stopId": "plaza-barrio-recreo-r9152",
        "offsetMinutes": 23
      },
      {
        "stopId": "liceo-n-2-r9155",
        "offsetMinutes": 24
      },
      {
        "stopId": "plaza-barrio-recreo-r9158",
        "offsetMinutes": 24
      },
      {
        "stopId": "comeri-r9164",
        "offsetMinutes": 25
      },
      {
        "stopId": "f-romero-m-luz-r9169",
        "offsetMinutes": 25
      },
      {
        "stopId": "m-luz-f-romero-r9171",
        "offsetMinutes": 26
      },
      {
        "stopId": "a-saravia-l-romero-r9141",
        "offsetMinutes": 26
      },
      {
        "stopId": "rondeau-f-queirolo-r9112",
        "offsetMinutes": 27
      },
      {
        "stopId": "plaza-de-deportes-r9198",
        "offsetMinutes": 28
      },
      {
        "stopId": "liceo-dra-c-pomoli-r9200",
        "offsetMinutes": 28
      },
      {
        "stopId": "club-cunapiru-r9145",
        "offsetMinutes": 29
      },
      {
        "stopId": "a-saravia-g-perez-r9146",
        "offsetMinutes": 29
      },
      {
        "stopId": "liceo-n-6-r9216",
        "offsetMinutes": 30
      },
      {
        "stopId": "m-luz-l-hofman-r9119",
        "offsetMinutes": 30
      },
      {
        "stopId": "m-luz-l-hofman-r9120",
        "offsetMinutes": 31
      },
      {
        "stopId": "m-luz-m-segui-r9131",
        "offsetMinutes": 31
      },
      {
        "stopId": "m-luz-m-segui-r9136",
        "offsetMinutes": 32
      }
    ],
    "notes": "Horario por frecuencias • Micro Ltda. Rivera"
  },
  {
    "id": "micro-l13",
    "code": "L13",
    "name": "Línea 13: Paso de Castro",
    "operator": "Micro Ltda. Rivera",
    "category": "urbano",
    "color": "#0d9488",
    "origin": "Centro",
    "destination": "Paso de Castro",
    "frequencyMinutes": 30,
    "durationMinutes": 32,
    "firstDeparture": "06:30",
    "lastDeparture": "22:00",
    "departures": [
      "06:30",
      "07:00",
      "07:30",
      "08:00",
      "08:30",
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
      "13:30",
      "14:00",
      "14:30",
      "15:00",
      "15:30",
      "16:00",
      "16:30",
      "17:00",
      "17:30",
      "18:00",
      "18:30",
      "19:00",
      "19:30",
      "20:00",
      "20:10",
      "20:30",
      "20:40",
      "21:00",
      "21:30",
      "22:00"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.554,
        -30.9045
      ],
      [
        -55.5625,
        -30.9085
      ],
      [
        -55.5715,
        -30.9125
      ],
      [
        -55.581,
        -30.9165
      ]
    ],
    "stops": [
      {
        "stopId": "punto-centro",
        "offsetMinutes": 0
      },
      {
        "stopId": "parada-r75-r75",
        "offsetMinutes": 1
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 2
      },
      {
        "stopId": "ruta-5-rotonda-sarandi-r9382",
        "offsetMinutes": 2
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 3
      },
      {
        "stopId": "parada-r144-r144",
        "offsetMinutes": 4
      },
      {
        "stopId": "agraciada-j-e-rodo-r9215",
        "offsetMinutes": 5
      },
      {
        "stopId": "ituzaingo-f-sanchez-r9230",
        "offsetMinutes": 5
      },
      {
        "stopId": "ituzaingo-gral-j-a-lavalleja-r9239",
        "offsetMinutes": 6
      },
      {
        "stopId": "plaza-flores-r9241",
        "offsetMinutes": 7
      },
      {
        "stopId": "casa-de-la-cultura-r9259",
        "offsetMinutes": 8
      },
      {
        "stopId": "agraciada-brasil-r9227",
        "offsetMinutes": 8
      },
      {
        "stopId": "parada-r160-r160",
        "offsetMinutes": 9
      },
      {
        "stopId": "ituzaingo-pte-viera-r9262",
        "offsetMinutes": 10
      },
      {
        "stopId": "pdte-viera-j-b-y-ordonez-r9277",
        "offsetMinutes": 11
      },
      {
        "stopId": "parada-r411-r411",
        "offsetMinutes": 11
      },
      {
        "stopId": "c-m-damborearena-a-bisio-r9324",
        "offsetMinutes": 12
      },
      {
        "stopId": "pdte-viera-dr-l-guadalupe-r9274",
        "offsetMinutes": 13
      },
      {
        "stopId": "a-lussich-c-m-damborearena-r9325",
        "offsetMinutes": 14
      },
      {
        "stopId": "pdte-viera-olmedo-r9288",
        "offsetMinutes": 14
      },
      {
        "stopId": "l-a-de-herrera-pdte-viera-r9292",
        "offsetMinutes": 15
      },
      {
        "stopId": "l-a-de-herrera-25-de-agosto-r9296",
        "offsetMinutes": 16
      },
      {
        "stopId": "e-sosa-d-arena-r9330",
        "offsetMinutes": 17
      },
      {
        "stopId": "l-a-de-herrera-misiones-r9303",
        "offsetMinutes": 18
      },
      {
        "stopId": "e-sosa-a-lussich-r9331",
        "offsetMinutes": 18
      },
      {
        "stopId": "escuela-n-44-r9312",
        "offsetMinutes": 19
      },
      {
        "stopId": "l-a-de-herrera-w-rodriguez-r9316",
        "offsetMinutes": 20
      },
      {
        "stopId": "plazoleta-l-m-techera-r9332",
        "offsetMinutes": 21
      },
      {
        "stopId": "j-sosa-c-m-damboriarena-r9321",
        "offsetMinutes": 21
      },
      {
        "stopId": "j-sosa-e-p-sosa-r9327",
        "offsetMinutes": 22
      },
      {
        "stopId": "g-machado-rotonda-r9359",
        "offsetMinutes": 23
      },
      {
        "stopId": "m-cuenca-a-amoros-r9363",
        "offsetMinutes": 24
      },
      {
        "stopId": "caif-la-pedrera-r9365",
        "offsetMinutes": 24
      },
      {
        "stopId": "instrucciones-del-ano-xiii-g-machado-r9344",
        "offsetMinutes": 25
      },
      {
        "stopId": "t-de-medeiros-a-torres-r9368",
        "offsetMinutes": 26
      },
      {
        "stopId": "escuela-n-94-r9371",
        "offsetMinutes": 27
      },
      {
        "stopId": "g-machado-ramon-ocano-r9350",
        "offsetMinutes": 27
      },
      {
        "stopId": "l-segui-t-de-medeiros-r9372",
        "offsetMinutes": 28
      },
      {
        "stopId": "utec-r9374",
        "offsetMinutes": 29
      },
      {
        "stopId": "g-machado-t-ramis-r9376",
        "offsetMinutes": 30
      },
      {
        "stopId": "la-virgencita-r9380",
        "offsetMinutes": 30
      },
      {
        "stopId": "escuela-n-149-r9381",
        "offsetMinutes": 31
      },
      {
        "stopId": "punto-virgencita",
        "offsetMinutes": 32
      }
    ],
    "notes": "Circuito Centro – Virgencita / Paso de Castro • Micro Ltda. Rivera"
  },
  {
    "id": "micro-l26",
    "code": "L26",
    "name": "Línea 26: Lagos del Norte",
    "operator": "Micro Ltda. Rivera",
    "category": "suburbano",
    "color": "#ea580c",
    "origin": "Centro",
    "destination": "Lagos del Norte",
    "frequencyMinutes": 60,
    "durationMinutes": 40,
    "firstDeparture": "06:00",
    "lastDeparture": "20:40",
    "departures": [
      "06:00",
      "06:40",
      "07:30",
      "13:00",
      "13:30",
      "13:40",
      "14:10",
      "14:30",
      "15:10",
      "16:00",
      "19:30",
      "20:10",
      "20:40"
    ],
    "defaultTrackingSource": "estimado_horario",
    "coordinates": [
      [
        -55.5472,
        -30.9024
      ],
      [
        -55.5535,
        -30.915
      ],
      [
        -55.561,
        -30.9295
      ],
      [
        -55.574,
        -30.946
      ],
      [
        -55.589,
        -30.962
      ]
    ],
    "stops": [
      {
        "stopId": "punto-centro",
        "offsetMinutes": 0
      },
      {
        "stopId": "ceballos-sarandi-r9181",
        "offsetMinutes": 1
      },
      {
        "stopId": "parada-r26-r26",
        "offsetMinutes": 2
      },
      {
        "stopId": "agraciada-f-a-de-figueroa-r9191",
        "offsetMinutes": 3
      },
      {
        "stopId": "ceballos-dr-g-anolles-r9193",
        "offsetMinutes": 3
      },
      {
        "stopId": "ituzaingo-f-a-de-figueroa-r9196",
        "offsetMinutes": 4
      },
      {
        "stopId": "ituzaingo-monsenor-vera-r9212",
        "offsetMinutes": 5
      },
      {
        "stopId": "agraciada-j-e-rodo-r9215",
        "offsetMinutes": 6
      },
      {
        "stopId": "ituzaingo-gral-j-a-lavalleja-r9239",
        "offsetMinutes": 7
      },
      {
        "stopId": "plaza-flores-r9241",
        "offsetMinutes": 8
      },
      {
        "stopId": "casa-de-la-cultura-r9259",
        "offsetMinutes": 9
      },
      {
        "stopId": "punto-lagos",
        "offsetMinutes": 9
      },
      {
        "stopId": "agraciada-brasil-r9227",
        "offsetMinutes": 10
      },
      {
        "stopId": "parada-r160-r160",
        "offsetMinutes": 11
      },
      {
        "stopId": "ituzaingo-pte-viera-r9262",
        "offsetMinutes": 12
      },
      {
        "stopId": "pdte-viera-j-b-y-ordonez-r9277",
        "offsetMinutes": 13
      },
      {
        "stopId": "cerro-marconi-r9238",
        "offsetMinutes": 14
      },
      {
        "stopId": "parada-r411-r411",
        "offsetMinutes": 14
      },
      {
        "stopId": "parada-r146-r146",
        "offsetMinutes": 15
      },
      {
        "stopId": "atilio-paiva-p-harris-r9197",
        "offsetMinutes": 16
      },
      {
        "stopId": "pdte-viera-dr-l-guadalupe-r9274",
        "offsetMinutes": 17
      },
      {
        "stopId": "pdte-viera-olmedo-r9288",
        "offsetMinutes": 18
      },
      {
        "stopId": "parada-r153-r153",
        "offsetMinutes": 19
      },
      {
        "stopId": "l-a-de-herrera-pdte-viera-r9292",
        "offsetMinutes": 20
      },
      {
        "stopId": "l-a-de-herrera-25-de-agosto-r9296",
        "offsetMinutes": 20
      },
      {
        "stopId": "parada-r167-r167",
        "offsetMinutes": 21
      },
      {
        "stopId": "d-f-crespo-f-a-figueroa-r9220",
        "offsetMinutes": 22
      },
      {
        "stopId": "escuela-n-44-r9312",
        "offsetMinutes": 23
      },
      {
        "stopId": "j-sosa-c-m-damboriarena-r9321",
        "offsetMinutes": 24
      },
      {
        "stopId": "parada-r171-r171",
        "offsetMinutes": 25
      },
      {
        "stopId": "g-machado-rotonda-r9359",
        "offsetMinutes": 26
      },
      {
        "stopId": "parada-r172-r172",
        "offsetMinutes": 26
      },
      {
        "stopId": "instrucciones-del-ano-xiii-g-machado-r9344",
        "offsetMinutes": 27
      },
      {
        "stopId": "parada-r175-r175",
        "offsetMinutes": 28
      },
      {
        "stopId": "escuela-n-94-r9371",
        "offsetMinutes": 29
      },
      {
        "stopId": "parada-r178-r178",
        "offsetMinutes": 30
      },
      {
        "stopId": "parada-r180-r180",
        "offsetMinutes": 31
      },
      {
        "stopId": "g-machado-t-ramis-r9376",
        "offsetMinutes": 31
      },
      {
        "stopId": "parada-r19-r19",
        "offsetMinutes": 32
      },
      {
        "stopId": "parada-r21-r21",
        "offsetMinutes": 33
      },
      {
        "stopId": "parada-r24-r24",
        "offsetMinutes": 34
      },
      {
        "stopId": "parada-r27-r27",
        "offsetMinutes": 35
      },
      {
        "stopId": "parada-r30-r30",
        "offsetMinutes": 36
      },
      {
        "stopId": "parada-r409-r409",
        "offsetMinutes": 37
      },
      {
        "stopId": "parada-r410-r410",
        "offsetMinutes": 37
      },
      {
        "stopId": "parada-r412-r412",
        "offsetMinutes": 38
      },
      {
        "stopId": "parada-r413-r413",
        "offsetMinutes": 39
      },
      {
        "stopId": "g-machado-carlos-gamba-r9378",
        "offsetMinutes": 40
      }
    ],
    "notes": "Pasa por Paso de Castro • Micro Ltda. Rivera"
  }
];

export const MAP_PRESETS = {
  ciudad: {
    center: [-55.5505, -30.9165] as [number, number],
    zoom: 13.0,
    labelEs: "Ciudad de Rivera",
    labelPt: "Cidade de Rivera",
  },
  departamento: {
    center: [-55.5580, -30.9280] as [number, number],
    zoom: 12.0,
    labelEs: "Red Micro Ltda.",
    labelPt: "Rede Micro Ltda.",
  },
};
