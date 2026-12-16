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
  firstDeparture: string; // HH:MM
  lastDeparture: string; // HH:MM
  departures: string[]; // HH:MM
  defaultTrackingSource: TrackingSource;
  /** GeoJSON LineString coordinates: [lng, lat] */
  coordinates: [number, number][];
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
    labelEs: "Suburbano / Frontera",
    labelPt: "Suburbano / Fronteira",
    shortEs: "Frontera",
    color: "#0891b2",
    badgeBg: "bg-cyan-100",
    badgeText: "text-cyan-800",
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

export const RIVERA_STOPS: TransitStop[] = [
  // === CIUDAD DE RIVERA ===
  {
    id: "terminal-rivera",
    name: "Terminal de Ómnibus de Rivera",
    locality: "Centro, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.9025,
    lng: -55.5446,
    categories: ["urbano", "suburbano", "rural_interior", "interdepartamental"],
    hasShelter: true,
    accessibility: true,
    landmarks: "Andenes interdepartamentales, rurales y conexión urbana",
  },
  {
    id: "plaza-artigas",
    name: "Plaza Artigas",
    locality: "Centro, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.9053,
    lng: -55.5508,
    categories: ["urbano", "suburbano"],
    hasShelter: true,
    accessibility: true,
    landmarks: "Av. Sarandí • Intendencia Departamental",
  },
  {
    id: "plaza-internacional",
    name: "Plaza Internacional",
    locality: "Frontera Rivera - Livramento",
    zone: "ciudad",
    lat: -30.8926,
    lng: -55.5393,
    categories: ["urbano", "suburbano"],
    hasShelter: true,
    accessibility: true,
    landmarks: "Línea divisoria Uruguay - Brasil • Obelisco",
  },
  {
    id: "hospital-rivera",
    name: "Hospital Departamental de Rivera",
    locality: "Centro Sur, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.9088,
    lng: -55.5482,
    categories: ["urbano", "rural_interior"],
    hasShelter: true,
    accessibility: true,
    landmarks: "ASSE / Emergencia • Parada accesible",
  },
  {
    id: "shopping-melancia",
    name: "Shopping Melancia",
    locality: "Zona Sur, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.9278,
    lng: -55.549,
    categories: ["urbano", "suburbano", "rural_interior", "interdepartamental"],
    hasShelter: true,
    accessibility: true,
    landmarks: "Ruta 5 • Acceso Sur",
  },
  {
    id: "campus-utec-udelar",
    name: "Campus UTEC / UDELAR",
    locality: "Polo Educativo, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.9165,
    lng: -55.5415,
    categories: ["urbano", "rural_interior"],
    hasShelter: true,
    accessibility: true,
    landmarks: "ITR Norte UTEC • CENUR Noreste",
  },
  {
    id: "barrio-mandubi",
    name: "Barrio Mandubí",
    locality: "Mandubí, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.935,
    lng: -55.558,
    categories: ["urbano"],
    hasShelter: true,
    landmarks: "Av. Italia • Zona residencial oeste",
  },
  {
    id: "rivera-chico",
    name: "Rivera Chico",
    locality: "Rivera Chico, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.914,
    lng: -55.531,
    categories: ["urbano", "suburbano"],
    hasShelter: false,
    landmarks: "Av. Cuaró • Zona este",
  },
  {
    id: "santa-isabel",
    name: "Barrio Santa Isabel",
    locality: "Santa Isabel, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.9235,
    lng: -55.538,
    categories: ["urbano"],
    hasShelter: true,
    landmarks: "Escuela y policlínica barrial",
  },
  {
    id: "lagunon",
    name: "Barrio Lagunón",
    locality: "Lagunón, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.941,
    lng: -55.542,
    categories: ["urbano"],
    hasShelter: false,
    landmarks: "Zona sur • Acceso Ruta 5",
  },
  {
    id: "cerro-marconi",
    name: "Cerro Marconi",
    locality: "Cerro Marconi, Ciudad de Rivera",
    zone: "ciudad",
    lat: -30.901,
    lng: -55.559,
    categories: ["urbano"],
    hasShelter: false,
    landmarks: "Mirador Cerro Marconi",
  },

  // === INTERIOR PROFUNDO ===
  {
    id: "paso-ataques",
    name: "Paso Ataques",
    locality: "Ruta 27 Km 24, Interior",
    zone: "interior",
    lat: -31.089,
    lng: -55.555,
    categories: ["rural_interior"],
    hasShelter: false,
    landmarks: "Empalme rural sobre Ruta 27",
  },
  {
    id: "tranqueras",
    name: "Terminal Tranqueras",
    locality: "Tranqueras, Rivera",
    zone: "interior",
    lat: -31.1981,
    lng: -55.7556,
    categories: ["rural_interior", "interdepartamental"],
    hasShelter: true,
    accessibility: true,
    landmarks: "Ruta 30 • Municipio de Tranqueras",
  },
  {
    id: "masoller",
    name: "Masoller",
    locality: "Masoller, Límite Departamental",
    zone: "interior",
    lat: -31.1194,
    lng: -55.9844,
    categories: ["rural_interior", "interdepartamental"],
    hasShelter: false,
    landmarks: "Empalme Ruta 30 • Zona histórica",
  },
  {
    id: "minas-de-corrales",
    name: "Minas de Corrales",
    locality: "Minas de Corrales, Rivera",
    zone: "interior",
    lat: -31.5736,
    lng: -55.4706,
    categories: ["rural_interior"],
    hasShelter: true,
    accessibility: true,
    landmarks: "Plaza Libertad • Ruta 28",
  },
  {
    id: "las-flores",
    name: "Las Flores",
    locality: "Las Flores, Interior de Rivera",
    zone: "interior",
    lat: -31.425,
    lng: -54.99,
    categories: ["rural_interior"],
    hasShelter: false,
    landmarks: "Poblado rural • Acceso Ruta 27/44",
  },
  {
    id: "lapuente",
    name: "Lapuente",
    locality: "Lapuente, Interior de Rivera",
    zone: "interior",
    lat: -31.503,
    lng: -55.025,
    categories: ["rural_interior"],
    hasShelter: false,
    landmarks: "Parada Escuela Rural • Ruta 27",
  },
  {
    id: "vichadero",
    name: "Terminal Vichadero",
    locality: "Vichadero, Rivera",
    zone: "interior",
    lat: -31.7803,
    lng: -54.6914,
    categories: ["rural_interior"],
    hasShelter: true,
    accessibility: true,
    landmarks: "Municipio de Vichadero • Ruta 27 y Ruta 6",
  },
];

export const RIVERA_ROUTES: TransitRoute[] = [
  // === URBANAS ===
  {
    id: "linea-1",
    code: "L1",
    name: "Línea 1 • Centro – Mandubí – Shopping",
    operator: "COIT Urbano / Rivera",
    category: "urbano",
    color: "#2563eb",
    origin: "Terminal de Rivera",
    destination: "Barrio Mandubí",
    frequencyMinutes: 20,
    durationMinutes: 30,
    firstDeparture: "06:00",
    lastDeparture: "22:40",
    departures: [
      "06:00", "06:20", "06:40", "07:00", "07:20", "07:40", "08:00", "08:20",
      "08:40", "09:00", "09:20", "09:40", "10:00", "10:20", "10:40", "11:00",
      "11:20", "11:40", "12:00", "12:20", "12:40", "13:00", "13:20", "13:40",
      "14:00", "14:20", "14:40", "15:00", "15:20", "15:40", "16:00", "16:20",
      "16:40", "17:00", "17:20", "17:40", "18:00", "18:20", "18:40", "19:00",
      "19:30", "20:00", "20:30", "21:00", "21:30", "22:00", "22:40",
    ],
    defaultTrackingSource: "gps_oficial",
    coordinates: [
      [-55.5446, -30.9025],
      [-55.5480, -30.9040],
      [-55.5508, -30.9053],
      [-55.5498, -30.9072],
      [-55.5482, -30.9088],
      [-55.5450, -30.9130],
      [-55.5415, -30.9165],
      [-55.5452, -30.9225],
      [-55.5490, -30.9278],
      [-55.5538, -30.9318],
      [-55.5580, -30.9350],
    ],
    stops: [
      { stopId: "terminal-rivera", offsetMinutes: 0 },
      { stopId: "plaza-artigas", offsetMinutes: 5 },
      { stopId: "hospital-rivera", offsetMinutes: 9 },
      { stopId: "campus-utec-udelar", offsetMinutes: 15 },
      { stopId: "shopping-melancia", offsetMinutes: 22 },
      { stopId: "barrio-mandubi", offsetMinutes: 30 },
    ],
  },
  {
    id: "linea-2",
    code: "L2",
    name: "Línea 2 • Plaza Internacional – Rivera Chico – Santa Isabel",
    operator: "Transporte Urbano Rivera",
    category: "urbano",
    color: "#0284c7",
    origin: "Plaza Internacional",
    destination: "Barrio Santa Isabel",
    frequencyMinutes: 25,
    durationMinutes: 28,
    firstDeparture: "06:15",
    lastDeparture: "22:15",
    departures: [
      "06:15", "06:40", "07:05", "07:30", "07:55", "08:20", "08:45", "09:10",
      "09:35", "10:00", "10:25", "10:50", "11:15", "11:40", "12:05", "12:30",
      "12:55", "13:20", "13:45", "14:10", "14:35", "15:00", "15:25", "15:50",
      "16:15", "16:40", "17:05", "17:30", "17:55", "18:20", "18:45", "19:15",
      "19:45", "20:15", "20:45", "21:15", "21:45", "22:15",
    ],
    defaultTrackingSource: "app_chofer",
    coordinates: [
      [-55.5393, -30.8926],
      [-55.5418, -30.8978],
      [-55.5446, -30.9025],
      [-55.5385, -30.9082],
      [-55.5310, -30.9140],
      [-55.5342, -30.9192],
      [-55.5380, -30.9235],
      [-55.5415, -30.9165],
    ],
    stops: [
      { stopId: "plaza-internacional", offsetMinutes: 0 },
      { stopId: "terminal-rivera", offsetMinutes: 7 },
      { stopId: "rivera-chico", offsetMinutes: 15 },
      { stopId: "santa-isabel", offsetMinutes: 22 },
      { stopId: "campus-utec-udelar", offsetMinutes: 28 },
    ],
  },
  {
    id: "linea-3",
    code: "L3",
    name: "Línea 3 • Terminal – Hospital – Lagunón – Cerro Marconi",
    operator: "Transporte Urbano Rivera",
    category: "urbano",
    color: "#3b82f6",
    origin: "Cerro Marconi",
    destination: "Barrio Lagunón",
    frequencyMinutes: 30,
    durationMinutes: 35,
    firstDeparture: "06:10",
    lastDeparture: "22:10",
    departures: [
      "06:10", "06:40", "07:10", "07:40", "08:10", "08:40", "09:10", "09:40",
      "10:10", "10:40", "11:10", "11:40", "12:10", "12:40", "13:10", "13:40",
      "14:10", "14:40", "15:10", "15:40", "16:10", "16:40", "17:10", "17:40",
      "18:10", "18:40", "19:10", "19:40", "20:10", "20:40", "21:10", "21:40",
      "22:10",
    ],
    defaultTrackingSource: "crowdsourcing",
    coordinates: [
      [-55.5590, -30.9010],
      [-55.5542, -30.9032],
      [-55.5508, -30.9053],
      [-55.5446, -30.9025],
      [-55.5482, -30.9088],
      [-55.5475, -30.9185],
      [-55.5490, -30.9278],
      [-55.5455, -30.9348],
      [-55.5420, -30.9410],
    ],
    stops: [
      { stopId: "cerro-marconi", offsetMinutes: 0 },
      { stopId: "plaza-artigas", offsetMinutes: 6 },
      { stopId: "terminal-rivera", offsetMinutes: 11 },
      { stopId: "hospital-rivera", offsetMinutes: 16 },
      { stopId: "shopping-melancia", offsetMinutes: 26 },
      { stopId: "lagunon", offsetMinutes: 35 },
    ],
  },

  // === SUBURBANO / FRONTERA ===
  {
    id: "linea-frontera",
    code: "F1",
    name: "Frontera • Rivera – Livramento / Paso de la Estiba",
    operator: "Línea Binacional Rivera-Livramento",
    category: "suburbano",
    color: "#0891b2",
    origin: "Shopping Melancia",
    destination: "Plaza Internacional (Livramento)",
    frequencyMinutes: 25,
    durationMinutes: 24,
    firstDeparture: "06:30",
    lastDeparture: "21:30",
    departures: [
      "06:30", "06:55", "07:20", "07:45", "08:10", "08:35", "09:00", "09:25",
      "09:50", "10:15", "10:40", "11:05", "11:30", "11:55", "12:20", "12:45",
      "13:10", "13:35", "14:00", "14:25", "14:50", "15:15", "15:40", "16:05",
      "16:30", "16:55", "17:20", "17:45", "18:10", "18:35", "19:00", "19:30",
      "20:00", "20:30", "21:00", "21:30",
    ],
    defaultTrackingSource: "app_chofer",
    coordinates: [
      [-55.5490, -30.9278],
      [-55.5425, -30.9200],
      [-55.5310, -30.9140],
      [-55.5380, -30.9050],
      [-55.5446, -30.9025],
      [-55.5508, -30.9053],
      [-55.5450, -30.8975],
      [-55.5393, -30.8926],
      [-55.5355, -30.8898],
    ],
    stops: [
      { stopId: "shopping-melancia", offsetMinutes: 0 },
      { stopId: "rivera-chico", offsetMinutes: 7 },
      { stopId: "terminal-rivera", offsetMinutes: 13 },
      { stopId: "plaza-artigas", offsetMinutes: 17 },
      { stopId: "plaza-internacional", offsetMinutes: 24 },
    ],
    notes: "Conexión directa con Santana do Livramento y zona de Free Shops.",
  },

  // === INTERIOR PROFUNDO (RURAL) ===
  {
    id: "rural-vichadero",
    code: "R27",
    name: "Rivera – Vichadero (por Ruta 27)",
    operator: "Jota Turismo",
    category: "rural_interior",
    color: "#059669",
    origin: "Terminal de Rivera",
    destination: "Terminal Vichadero",
    frequencyMinutes: 180,
    durationMinutes: 135,
    firstDeparture: "06:30",
    lastDeparture: "18:30",
    departures: ["06:30", "10:00", "13:30", "16:30", "18:30"],
    defaultTrackingSource: "estimado_horario",
    coordinates: [
      [-55.5446, -30.9025],
      [-55.5415, -30.9165],
      [-55.5490, -30.9278],
      [-55.5550, -31.0890],
      [-55.4400, -31.2200],
      [-55.2600, -31.3450],
      [-55.1200, -31.4300],
      [-55.0250, -31.5030],
      [-54.8800, -31.6350],
      [-54.6914, -31.7803],
    ],
    stops: [
      { stopId: "terminal-rivera", offsetMinutes: 0 },
      { stopId: "campus-utec-udelar", offsetMinutes: 10 },
      { stopId: "shopping-melancia", offsetMinutes: 16 },
      { stopId: "paso-ataques", offsetMinutes: 35 },
      { stopId: "lapuente", offsetMinutes: 90 },
      { stopId: "vichadero", offsetMinutes: 135 },
    ],
    notes: "Servicio esencial para Ruta 27. En zonas sin cobertura celular usa estimación por horario.",
  },
  {
    id: "rural-minas-corrales",
    code: "R28",
    name: "Rivera – Minas de Corrales (Rutas 27/28)",
    operator: "Machado Trans / Onda Marina",
    category: "rural_interior",
    color: "#10b981",
    origin: "Terminal de Rivera",
    destination: "Minas de Corrales",
    frequencyMinutes: 150,
    durationMinutes: 95,
    firstDeparture: "06:00",
    lastDeparture: "19:30",
    departures: ["06:00", "08:30", "11:30", "14:00", "17:00", "19:30"],
    defaultTrackingSource: "app_chofer",
    coordinates: [
      [-55.5446, -30.9025],
      [-55.5482, -30.9088],
      [-55.5490, -30.9278],
      [-55.5550, -31.0890],
      [-55.5250, -31.2600],
      [-55.4980, -31.4100],
      [-55.4706, -31.5736],
    ],
    stops: [
      { stopId: "terminal-rivera", offsetMinutes: 0 },
      { stopId: "hospital-rivera", offsetMinutes: 8 },
      { stopId: "shopping-melancia", offsetMinutes: 16 },
      { stopId: "paso-ataques", offsetMinutes: 32 },
      { stopId: "minas-de-corrales", offsetMinutes: 95 },
    ],
  },
  {
    id: "rural-tranqueras-masoller",
    code: "R30",
    name: "Rivera – Tranqueras – Masoller (Rutas 5/30)",
    operator: "COIT / Rutas de Oro",
    category: "rural_interior",
    color: "#047857",
    origin: "Terminal de Rivera",
    destination: "Masoller",
    frequencyMinutes: 120,
    durationMinutes: 85,
    firstDeparture: "06:15",
    lastDeparture: "20:00",
    departures: ["06:15", "08:15", "10:30", "12:45", "15:00", "17:30", "20:00"],
    defaultTrackingSource: "gps_oficial",
    coordinates: [
      [-55.5446, -30.9025],
      [-55.5490, -30.9278],
      [-55.6050, -31.0450],
      [-55.6700, -31.1500],
      [-55.7556, -31.1981],
      [-55.8650, -31.1620],
      [-55.9844, -31.1194],
    ],
    stops: [
      { stopId: "terminal-rivera", offsetMinutes: 0 },
      { stopId: "shopping-melancia", offsetMinutes: 14 },
      { stopId: "tranqueras", offsetMinutes: 52 },
      { stopId: "masoller", offsetMinutes: 85 },
    ],
  },
  {
    id: "rural-las-flores",
    code: "R44",
    name: "Rivera – Las Flores – Lapuente (Rutas 27/44)",
    operator: "MB Viajes",
    category: "rural_interior",
    color: "#16a34a",
    origin: "Terminal de Rivera",
    destination: "Las Flores",
    frequencyMinutes: 240,
    durationMinutes: 105,
    firstDeparture: "07:00",
    lastDeparture: "17:30",
    departures: ["07:00", "12:00", "17:30"],
    defaultTrackingSource: "estimado_horario",
    coordinates: [
      [-55.5446, -30.9025],
      [-55.5490, -30.9278],
      [-55.5550, -31.0890],
      [-55.3400, -31.2500],
      [-55.1400, -31.3600],
      [-54.9900, -31.4250],
      [-55.0250, -31.5030],
    ],
    stops: [
      { stopId: "terminal-rivera", offsetMinutes: 0 },
      { stopId: "shopping-melancia", offsetMinutes: 15 },
      { stopId: "paso-ataques", offsetMinutes: 35 },
      { stopId: "las-flores", offsetMinutes: 88 },
      { stopId: "lapuente", offsetMinutes: 105 },
    ],
  },

  // === INTERDEPARTAMENTAL ===
  {
    id: "inter-montevideo",
    code: "R5-MVD",
    name: "Rivera – Montevideo (Ruta 5)",
    operator: "Turil / Agencia Central / Núñez",
    category: "interdepartamental",
    color: "#7c3aed",
    origin: "Terminal de Rivera",
    destination: "Tres Cruces, Montevideo",
    frequencyMinutes: 90,
    durationMinutes: 420,
    firstDeparture: "01:00",
    lastDeparture: "23:30",
    departures: [
      "01:00", "05:30", "08:00", "10:30", "13:00", "15:30", "18:00", "21:30", "23:30",
    ],
    defaultTrackingSource: "gps_oficial",
    coordinates: [
      [-55.5446, -30.9025],
      [-55.5490, -30.9278],
      [-55.6050, -31.0600],
      [-55.6800, -31.2200],
      [-55.7600, -31.4300],
      [-55.8900, -31.6500],
    ],
    stops: [
      { stopId: "terminal-rivera", offsetMinutes: 0 },
      { stopId: "shopping-melancia", offsetMinutes: 12 },
    ],
    notes: "Servicios directos y semidirectos por Ruta 5 con paradas en Tacuarembó, Paso de los Toros y Durazno.",
  },
  {
    id: "inter-artigas",
    code: "R30-ART",
    name: "Rivera – Artigas (por Tranqueras y Masoller)",
    operator: "Rutas de Oro",
    category: "interdepartamental",
    color: "#9333ea",
    origin: "Terminal de Rivera",
    destination: "Terminal Artigas",
    frequencyMinutes: 180,
    durationMinutes: 170,
    firstDeparture: "06:45",
    lastDeparture: "18:45",
    departures: ["06:45", "11:15", "15:15", "18:45"],
    defaultTrackingSource: "gps_oficial",
    coordinates: [
      [-55.5446, -30.9025],
      [-55.5490, -30.9278],
      [-55.6600, -31.1400],
      [-55.7556, -31.1981],
      [-55.9844, -31.1194],
      [-56.2200, -30.8900],
    ],
    stops: [
      { stopId: "terminal-rivera", offsetMinutes: 0 },
      { stopId: "shopping-melancia", offsetMinutes: 14 },
      { stopId: "tranqueras", offsetMinutes: 50 },
      { stopId: "masoller", offsetMinutes: 82 },
    ],
  },
  {
    id: "inter-tacuarembo",
    code: "R5-TBO",
    name: "Rivera – Tacuarembó (Ruta 5)",
    operator: "Turil",
    category: "interdepartamental",
    color: "#6d28d9",
    origin: "Terminal de Rivera",
    destination: "Terminal Tacuarembó",
    frequencyMinutes: 120,
    durationMinutes: 105,
    firstDeparture: "06:00",
    lastDeparture: "20:30",
    departures: ["06:00", "08:30", "11:00", "13:30", "16:00", "18:30", "20:30"],
    defaultTrackingSource: "app_chofer",
    coordinates: [
      [-55.5446, -30.9025],
      [-55.5490, -30.9278],
      [-55.6100, -31.0800],
      [-55.7100, -31.3000],
      [-55.8300, -31.5200],
      [-55.9500, -31.7100],
    ],
    stops: [
      { stopId: "terminal-rivera", offsetMinutes: 0 },
      { stopId: "shopping-melancia", offsetMinutes: 12 },
    ],
  },
];

export const MAP_PRESETS = {
  ciudad: {
    center: [-55.5465, -30.9145] as [number, number],
    zoom: 12.7,
    labelEs: "Ciudad de Rivera",
    labelPt: "Cidade de Rivera",
  },
  departamento: {
    center: [-55.34, -31.32] as [number, number],
    zoom: 8.6,
    labelEs: "Todo el Departamento",
    labelPt: "Todo o Departamento",
  },
};
