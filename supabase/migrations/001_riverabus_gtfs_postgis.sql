-- ============================================================================
-- RiveraBus - Esquema GTFS Static + PostGIS + Telemetría Híbrida + Crowd-Mapping
-- Migración: 001_riverabus_gtfs_postgis.sql
-- Motor: PostgreSQL 15+ / Supabase + PostGIS 3+
-- Estándar: GTFS Static & GTFS-Realtime adaptado a Rivera, Uruguay (EPSG:4326)
-- ============================================================================

-- 1. Extensiones requeridas
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Tipos ENUM del dominio
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'route_category') THEN
    CREATE TYPE route_category AS ENUM (
      'urbano',
      'suburbano',
      'rural_interior',
      'interdepartamental'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'telemetry_source') THEN
    CREATE TYPE telemetry_source AS ENUM (
      'gps_oficial',
      'app_chofer',
      'crowdsourcing',
      'estimado_horario'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_status') THEN
    CREATE TYPE report_status AS ENUM (
      'pendiente',
      'aprobada',
      'rechazada'
    );
  END IF;
END
$$;

-- 3. Función auxiliar para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 4. TABLAS GTFS STATIC
-- ============================================================================

-- 4.1 Empresas operadoras (GTFS agency.txt)
CREATE TABLE IF NOT EXISTS public.agencies (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  url         text,
  timezone    text NOT NULL DEFAULT 'America/Montevideo',
  lang        text NOT NULL DEFAULT 'es',
  phone       text,
  fare_url    text,
  email       text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 4.2 Líneas y rutas (GTFS routes.txt)
CREATE TABLE IF NOT EXISTS public.routes (
  id           text PRIMARY KEY,
  agency_id    text NOT NULL REFERENCES public.agencies(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  short_name   text NOT NULL,
  long_name    text NOT NULL,
  description  text,
  route_type   smallint NOT NULL DEFAULT 3, -- 3 = Bus (GTFS estándar)
  category     route_category NOT NULL DEFAULT 'urbano',
  color        text NOT NULL DEFAULT '0F766E', -- Hex sin '#'
  text_color   text NOT NULL DEFAULT 'FFFFFF',
  fare_uyu     numeric(8,2),
  is_active    boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT routes_color_hex_chk CHECK (color ~ '^[0-9A-Fa-f]{6}$'),
  CONSTRAINT routes_text_color_hex_chk CHECK (text_color ~ '^[0-9A-Fa-f]{6}$')
);

-- 4.3 Paradas (GTFS stops.txt + atributos locales de Rivera)
CREATE TABLE IF NOT EXISTS public.stops (
  id             text PRIMARY KEY,
  code           text UNIQUE,
  name           text NOT NULL,
  description    text,
  locality       text NOT NULL DEFAULT 'Rivera',
  zone_id        text,
  lat            double precision GENERATED ALWAYS AS (ST_Y(geom)) STORED,
  lng            double precision GENERATED ALWAYS AS (ST_X(geom)) STORED,
  geom           geometry(Point, 4326) NOT NULL,
  has_shelter    boolean NOT NULL DEFAULT false,
  is_accessible  boolean NOT NULL DEFAULT false,
  verified       boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- 4.4 Calendario de servicios (GTFS calendar.txt)
CREATE TABLE IF NOT EXISTS public.calendar (
  service_id   text PRIMARY KEY,
  monday       boolean NOT NULL DEFAULT true,
  tuesday      boolean NOT NULL DEFAULT true,
  wednesday    boolean NOT NULL DEFAULT true,
  thursday     boolean NOT NULL DEFAULT true,
  friday       boolean NOT NULL DEFAULT true,
  saturday     boolean NOT NULL DEFAULT false,
  sunday       boolean NOT NULL DEFAULT false,
  start_date   date NOT NULL DEFAULT CURRENT_DATE,
  end_date     date NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '5 years')::date,
  description  text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- 4.5 Trazados geográficos de recorridos (GTFS shapes.txt consolidado en LineString)
CREATE TABLE IF NOT EXISTS public.route_shapes (
  id            text PRIMARY KEY,
  route_id      text NOT NULL REFERENCES public.routes(id) ON UPDATE CASCADE ON DELETE CASCADE,
  direction_id  smallint NOT NULL DEFAULT 0 CHECK (direction_id IN (0, 1)),
  name          text,
  geom          geometry(LineString, 4326) NOT NULL,
  length_m      double precision GENERATED ALWAYS AS (ST_Length(geom::geography)) STORED,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- 4.6 Viajes / frecuencias (GTFS trips.txt)
CREATE TABLE IF NOT EXISTS public.trips (
  id                     text PRIMARY KEY,
  route_id               text NOT NULL REFERENCES public.routes(id) ON UPDATE CASCADE ON DELETE CASCADE,
  service_id             text NOT NULL REFERENCES public.calendar(service_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  shape_id               text REFERENCES public.route_shapes(id) ON UPDATE CASCADE ON DELETE SET NULL,
  headsign               text NOT NULL,
  short_name             text,
  direction_id           smallint NOT NULL DEFAULT 0 CHECK (direction_id IN (0, 1)),
  wheelchair_accessible  smallint NOT NULL DEFAULT 0 CHECK (wheelchair_accessible IN (0, 1, 2)),
  is_frequency_based     boolean NOT NULL DEFAULT false,
  headway_secs           integer CHECK (headway_secs IS NULL OR headway_secs > 0),
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

-- 4.7 Horarios por parada (GTFS stop_times.txt)
-- Soporta tiempos > 24:00:00 según especificación GTFS (ej. '24:15:00')
CREATE TABLE IF NOT EXISTS public.stop_times (
  id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trip_id              text NOT NULL REFERENCES public.trips(id) ON UPDATE CASCADE ON DELETE CASCADE,
  stop_id              text NOT NULL REFERENCES public.stops(id) ON UPDATE CASCADE ON DELETE CASCADE,
  stop_sequence        integer NOT NULL CHECK (stop_sequence >= 1),
  arrival_time         text NOT NULL,
  departure_time       text NOT NULL,
  pickup_type          smallint NOT NULL DEFAULT 0 CHECK (pickup_type IN (0, 1, 2, 3)),
  drop_off_type        smallint NOT NULL DEFAULT 0 CHECK (drop_off_type IN (0, 1, 2, 3)),
  shape_dist_traveled  double precision,
  timepoint            boolean NOT NULL DEFAULT true,
  CONSTRAINT stop_times_arrival_fmt_chk CHECK (arrival_time ~ '^\d{2}:\d{2}:\d{2}$'),
  CONSTRAINT stop_times_departure_fmt_chk CHECK (departure_time ~ '^\d{2}:\d{2}:\d{2}$'),
  CONSTRAINT stop_times_trip_seq_uniq UNIQUE (trip_id, stop_sequence)
);

-- ============================================================================
-- 5. TELEMETRÍA HÍBRIDA DE 3 NIVELES (GTFS-Realtime VehiclePositions)
--    Nivel 1: gps_oficial (confianza 0.90 - 1.00)
--    Nivel 2: app_chofer  (confianza 0.75 - 0.95)
--    Nivel 3: crowdsourcing (confianza 0.30 - 0.70) / estimado_horario (0.20 - 0.50)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.vehicle_telemetry (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id        text NOT NULL,
  route_id          text NOT NULL REFERENCES public.routes(id) ON UPDATE CASCADE ON DELETE CASCADE,
  trip_id           text REFERENCES public.trips(id) ON UPDATE CASCADE ON DELETE SET NULL,
  source            telemetry_source NOT NULL,
  confidence        numeric(3,2) NOT NULL DEFAULT 0.50 CHECK (confidence >= 0.00 AND confidence <= 1.00),
  speed_kmh         numeric(5,2) CHECK (speed_kmh IS NULL OR (speed_kmh >= 0 AND speed_kmh <= 160)),
  heading           numeric(5,2) CHECK (heading IS NULL OR (heading >= 0 AND heading <= 360)),
  occupancy_status  text CHECK (
    occupancy_status IS NULL OR occupancy_status IN (
      'EMPTY',
      'MANY_SEATS_AVAILABLE',
      'FEW_SEATS_AVAILABLE',
      'STANDING_ROOM_ONLY',
      'CRUSHED_STANDING_ROOM_ONLY',
      'FULL'
    )
  ),
  geom              geometry(Point, 4326) NOT NULL,
  recorded_at       timestamptz NOT NULL DEFAULT now(),
  received_at       timestamptz NOT NULL DEFAULT now(),
  is_offline_sync   boolean NOT NULL DEFAULT false,
  reporter_hash     text
);

-- ============================================================================
-- 6. RELEVAMIENTO CIUDADANO (CROWD-MAPPING DE PARADAS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.community_stop_reports (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_name  text,
  stop_name      text NOT NULL,
  locality       text NOT NULL DEFAULT 'Rivera',
  category       route_category NOT NULL DEFAULT 'urbano',
  lines_hint     text,
  has_shelter    boolean NOT NULL DEFAULT false,
  photo_url      text,
  notes          text,
  geom           geometry(Point, 4326) NOT NULL,
  status         report_status NOT NULL DEFAULT 'pendiente',
  reviewed_by    uuid,
  reviewed_at    timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. TRIGGERS DE AUDITORÍA (updated_at)
-- ============================================================================
DROP TRIGGER IF EXISTS trg_agencies_updated_at ON public.agencies;
CREATE TRIGGER trg_agencies_updated_at
  BEFORE UPDATE ON public.agencies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_routes_updated_at ON public.routes;
CREATE TRIGGER trg_routes_updated_at
  BEFORE UPDATE ON public.routes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_stops_updated_at ON public.stops;
CREATE TRIGGER trg_stops_updated_at
  BEFORE UPDATE ON public.stops
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_calendar_updated_at ON public.calendar;
CREATE TRIGGER trg_calendar_updated_at
  BEFORE UPDATE ON public.calendar
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_route_shapes_updated_at ON public.route_shapes;
CREATE TRIGGER trg_route_shapes_updated_at
  BEFORE UPDATE ON public.route_shapes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_trips_updated_at ON public.trips;
CREATE TRIGGER trg_trips_updated_at
  BEFORE UPDATE ON public.trips
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_community_stop_reports_updated_at ON public.community_stop_reports;
CREATE TRIGGER trg_community_stop_reports_updated_at
  BEFORE UPDATE ON public.community_stop_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. ÍNDICES ESPACIALES (GiST), TRIGRAM (pg_trgm) Y B-TREE
-- ============================================================================

-- Índices espaciales GiST en TODAS las columnas geom
CREATE INDEX IF NOT EXISTS idx_stops_geom_gist
  ON public.stops USING GIST (geom);

CREATE INDEX IF NOT EXISTS idx_route_shapes_geom_gist
  ON public.route_shapes USING GIST (geom);

CREATE INDEX IF NOT EXISTS idx_vehicle_telemetry_geom_gist
  ON public.vehicle_telemetry USING GIST (geom);

CREATE INDEX IF NOT EXISTS idx_community_stop_reports_geom_gist
  ON public.community_stop_reports USING GIST (geom);

-- Índices de búsqueda difusa (pg_trgm) para buscador de paradas y líneas
CREATE INDEX IF NOT EXISTS idx_stops_name_trgm
  ON public.stops USING GIN (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_stops_locality_trgm
  ON public.stops USING GIN (locality gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_routes_long_name_trgm
  ON public.routes USING GIN (long_name gin_trgm_ops);

-- Índices B-Tree para consultas operativas y GTFS
CREATE INDEX IF NOT EXISTS idx_routes_agency_category
  ON public.routes (agency_id, category) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_trips_route_service
  ON public.trips (route_id, service_id, direction_id);

CREATE INDEX IF NOT EXISTS idx_stop_times_stop_arrival
  ON public.stop_times (stop_id, arrival_time);

CREATE INDEX IF NOT EXISTS idx_stop_times_trip_seq
  ON public.stop_times (trip_id, stop_sequence);

CREATE INDEX IF NOT EXISTS idx_vehicle_telemetry_vehicle_time
  ON public.vehicle_telemetry (vehicle_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_vehicle_telemetry_route_time
  ON public.vehicle_telemetry (route_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_vehicle_telemetry_recorded_at
  ON public.vehicle_telemetry (recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_stop_reports_status
  ON public.community_stop_reports (status, created_at DESC);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Helper para verificar si el usuario autenticado es administrador
CREATE OR REPLACE FUNCTION public.is_riverabus_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT (
    auth.role() = 'service_role'
    OR COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
  );
$$;

-- Habilitar RLS en todas las tablas
ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_shapes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stop_times ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_stop_reports ENABLE ROW LEVEL SECURITY;

-- 9.1 Políticas de lectura pública para datos maestros GTFS
CREATE POLICY "agencies_public_read"
  ON public.agencies FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "routes_public_read"
  ON public.routes FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_riverabus_admin());

CREATE POLICY "stops_public_read"
  ON public.stops FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "calendar_public_read"
  ON public.calendar FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "route_shapes_public_read"
  ON public.route_shapes FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "trips_public_read"
  ON public.trips FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "stop_times_public_read"
  ON public.stop_times FOR SELECT
  TO anon, authenticated
  USING (true);

-- 9.2 Políticas de escritura solo para service_role / administradores en datos maestros
CREATE POLICY "agencies_admin_write"
  ON public.agencies FOR ALL
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

CREATE POLICY "routes_admin_write"
  ON public.routes FOR ALL
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

CREATE POLICY "stops_admin_write"
  ON public.stops FOR ALL
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

CREATE POLICY "calendar_admin_write"
  ON public.calendar FOR ALL
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

CREATE POLICY "route_shapes_admin_write"
  ON public.route_shapes FOR ALL
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

CREATE POLICY "trips_admin_write"
  ON public.trips FOR ALL
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

CREATE POLICY "stop_times_admin_write"
  ON public.stop_times FOR ALL
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

-- 9.3 Políticas para Telemetría Híbrida (vehicle_telemetry)
-- Lectura pública de telemetría reciente (últimas 6 horas) o total para admin
CREATE POLICY "vehicle_telemetry_public_read"
  ON public.vehicle_telemetry FOR SELECT
  TO anon, authenticated
  USING (
    recorded_at >= (now() - INTERVAL '6 hours')
    OR public.is_riverabus_admin()
  );

-- Inserción ciudadana controlada: solo source = 'crowdsourcing' y confianza <= 0.65
CREATE POLICY "vehicle_telemetry_public_crowdsourcing_insert"
  ON public.vehicle_telemetry FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (source = 'crowdsourcing' AND confidence <= 0.65)
    OR public.is_riverabus_admin()
  );

-- Actualización y borrado solo para admin / service_role
CREATE POLICY "vehicle_telemetry_admin_manage"
  ON public.vehicle_telemetry FOR UPDATE
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

CREATE POLICY "vehicle_telemetry_admin_delete"
  ON public.vehicle_telemetry FOR DELETE
  TO authenticated
  USING (public.is_riverabus_admin());

-- 9.4 Políticas para Relevamiento Ciudadano (community_stop_reports)
-- Lectura pública de reportes aprobados o pendientes (para transparencia comunitaria)
CREATE POLICY "community_stop_reports_public_read"
  ON public.community_stop_reports FOR SELECT
  TO anon, authenticated
  USING (
    status IN ('aprobada', 'pendiente')
    OR public.is_riverabus_admin()
  );

-- Inserción pública controlada: fuerza status = 'pendiente' y sin campos de revisión
CREATE POLICY "community_stop_reports_public_insert"
  ON public.community_stop_reports FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'pendiente'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND length(trim(stop_name)) >= 3
  );

-- Moderación (aprobar/rechazar/eliminar) solo para admin / service_role
CREATE POLICY "community_stop_reports_admin_update"
  ON public.community_stop_reports FOR UPDATE
  TO authenticated
  USING (public.is_riverabus_admin())
  WITH CHECK (public.is_riverabus_admin());

CREATE POLICY "community_stop_reports_admin_delete"
  ON public.community_stop_reports FOR DELETE
  TO authenticated
  USING (public.is_riverabus_admin());

-- ============================================================================
-- 10. FUNCIONES RPC POSTGIS
-- ============================================================================

-- 10.1 Paradas cercanas con distancia en metros y líneas que pasan por cada parada
CREATE OR REPLACE FUNCTION public.get_nearby_stops(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer DEFAULT 1000
)
RETURNS TABLE (
  id             text,
  code           text,
  name           text,
  locality       text,
  lat            double precision,
  lng            double precision,
  has_shelter    boolean,
  is_accessible  boolean,
  verified       boolean,
  distance_m     double precision,
  routes         jsonb
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH origin AS (
    SELECT ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography AS geog
  )
  SELECT
    s.id,
    s.code,
    s.name,
    s.locality,
    s.lat,
    s.lng,
    s.has_shelter,
    s.is_accessible,
    s.verified,
    ROUND(ST_Distance(s.geom::geography, o.geog)::numeric, 1)::double precision AS distance_m,
    COALESCE(
      (
        SELECT jsonb_agg(
          DISTINCT jsonb_build_object(
            'id', r.id,
            'short_name', r.short_name,
            'long_name', r.long_name,
            'category', r.category,
            'color', r.color
          )
        )
        FROM public.stop_times st
        JOIN public.trips t ON t.id = st.trip_id
        JOIN public.routes r ON r.id = t.route_id
        WHERE st.stop_id = s.id
          AND r.is_active = true
      ),
      '[]'::jsonb
    ) AS routes
  FROM public.stops s
  CROSS JOIN origin o
  WHERE ST_DWithin(s.geom::geography, o.geog, GREATEST(50, LEAST(p_radius_m, 50000)))
  ORDER BY ST_Distance(s.geom::geography, o.geog) ASC
  LIMIT 50;
$$;

-- 10.2 Vehículos activos (última posición conocida por vehículo dentro de la ventana activa)
CREATE OR REPLACE FUNCTION public.get_active_vehicles(
  p_max_age_minutes integer DEFAULT 20
)
RETURNS TABLE (
  telemetry_id      uuid,
  vehicle_id        text,
  route_id          text,
  route_short_name  text,
  route_long_name   text,
  route_category    route_category,
  route_color       text,
  agency_name       text,
  trip_id           text,
  headsign          text,
  source            telemetry_source,
  confidence        numeric,
  speed_kmh         numeric,
  heading           numeric,
  occupancy_status  text,
  lat               double precision,
  lng               double precision,
  recorded_at       timestamptz,
  is_offline_sync   boolean,
  age_seconds       integer
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT DISTINCT ON (vt.vehicle_id)
    vt.id AS telemetry_id,
    vt.vehicle_id,
    vt.route_id,
    r.short_name AS route_short_name,
    r.long_name AS route_long_name,
    r.category AS route_category,
    r.color AS route_color,
    a.name AS agency_name,
    vt.trip_id,
    t.headsign,
    vt.source,
    vt.confidence,
    vt.speed_kmh,
    vt.heading,
    vt.occupancy_status,
    ST_Y(vt.geom) AS lat,
    ST_X(vt.geom) AS lng,
    vt.recorded_at,
    vt.is_offline_sync,
    EXTRACT(EPOCH FROM (now() - vt.recorded_at))::integer AS age_seconds
  FROM public.vehicle_telemetry vt
  JOIN public.routes r ON r.id = vt.route_id
  JOIN public.agencies a ON a.id = r.agency_id
  LEFT JOIN public.trips t ON t.id = vt.trip_id
  WHERE vt.recorded_at >= (now() - make_interval(mins => GREATEST(1, LEAST(p_max_age_minutes, 360))))
  ORDER BY vt.vehicle_id, vt.recorded_at DESC;
$$;

-- 10.3 Snapping de posición GPS a recorrido oficial (ST_LineLocatePoint)
CREATE OR REPLACE FUNCTION public.snap_vehicle_to_route(
  p_route_id text,
  p_lat double precision,
  p_lng double precision,
  p_direction_id smallint DEFAULT 0
)
RETURNS TABLE (
  shape_id          text,
  progress_ratio    double precision,
  snapped_lat       double precision,
  snapped_lng       double precision,
  distance_off_m    double precision,
  remaining_m       double precision
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH pt AS (
    SELECT ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326) AS geom
  ),
  matched AS (
    SELECT
      rs.id AS shape_id,
      rs.geom AS line_geom,
      rs.length_m,
      ST_LineLocatePoint(rs.geom, pt.geom) AS frac
    FROM public.route_shapes rs
    CROSS JOIN pt
    WHERE rs.route_id = p_route_id
      AND rs.direction_id = p_direction_id
    LIMIT 1
  )
  SELECT
    m.shape_id,
    ROUND(m.frac::numeric, 4)::double precision AS progress_ratio,
    ST_Y(ST_LineInterpolatePoint(m.line_geom, m.frac)) AS snapped_lat,
    ST_X(ST_LineInterpolatePoint(m.line_geom, m.frac)) AS snapped_lng,
    ROUND(
      ST_Distance(
        (SELECT geom::geography FROM pt),
        ST_LineInterpolatePoint(m.line_geom, m.frac)::geography
      )::numeric,
      1
    )::double precision AS distance_off_m,
    ROUND((m.length_m * (1.0 - m.frac))::numeric, 1)::double precision AS remaining_m
  FROM matched m;
$$;

-- Permisos explícitos de ejecución de RPC para anon y authenticated
GRANT EXECUTE ON FUNCTION public.get_nearby_stops(double precision, double precision, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_vehicles(integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.snap_vehicle_to_route(text, double precision, double precision, smallint) TO anon, authenticated;

-- ============================================================================
-- 11. TABLA COMPATIBLE PARA REPORTES CIUDADANOS DESDE PWA (citizen_stop_reports)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.citizen_stop_reports (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  locality    text NOT NULL DEFAULT 'Rivera',
  category    text NOT NULL DEFAULT 'urbano',
  lat         double precision NOT NULL,
  lng         double precision NOT NULL,
  has_shelter boolean NOT NULL DEFAULT false,
  notes       text,
  status      text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'aprobada', 'rechazada')),
  geom        geometry(Point, 4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lng, lat), 4326)) STORED,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_citizen_stop_reports_geom ON public.citizen_stop_reports USING GIST (geom);

ALTER TABLE public.citizen_stop_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS citizen_stop_reports_public_read ON public.citizen_stop_reports;
CREATE POLICY citizen_stop_reports_public_read
  ON public.citizen_stop_reports FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS citizen_stop_reports_public_insert ON public.citizen_stop_reports;
CREATE POLICY citizen_stop_reports_public_insert
  ON public.citizen_stop_reports FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'pendiente');

DROP POLICY IF EXISTS citizen_stop_reports_public_update ON public.citizen_stop_reports;
CREATE POLICY citizen_stop_reports_public_update
  ON public.citizen_stop_reports FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (status IN ('pendiente', 'aprobada', 'rechazada'));

