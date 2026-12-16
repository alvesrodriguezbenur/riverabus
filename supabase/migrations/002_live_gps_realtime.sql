-- ============================================================================
-- RiveraBus - Migración 002: Telemetría GPS en Tiempo Real (Supabase Realtime)
-- Ejecutar en Supabase SQL Editor -> Run
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.live_bus_pings (
  vehicle_id      text PRIMARY KEY,
  line_id         text NOT NULL,
  line_code       text NOT NULL,
  line_name       text NOT NULL,
  company         text NOT NULL DEFAULT 'RiveraBus',
  category        text NOT NULL DEFAULT 'urbano',
  direction       text NOT NULL DEFAULT 'Ida',
  source          text NOT NULL DEFAULT 'app_chofer'
                    CHECK (source IN ('gps_oficial', 'app_chofer', 'crowdsourcing')),
  lat             double precision NOT NULL CHECK (lat BETWEEN -36 AND -29),
  lng             double precision NOT NULL CHECK (lng BETWEEN -59 AND -52),
  speed_kmh       double precision NOT NULL DEFAULT 0 CHECK (speed_kmh >= 0 AND speed_kmh <= 160),
  heading         double precision NOT NULL DEFAULT 0 CHECK (heading >= 0 AND heading <= 360),
  is_offline_sync boolean NOT NULL DEFAULT false,
  recorded_at     timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_live_bus_pings_updated_at
  ON public.live_bus_pings (updated_at DESC);

ALTER TABLE public.live_bus_pings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS live_bus_pings_public_read ON public.live_bus_pings;
CREATE POLICY live_bus_pings_public_read
  ON public.live_bus_pings FOR SELECT
  TO anon, authenticated
  USING (updated_at >= (now() - INTERVAL '30 minutes'));

DROP POLICY IF EXISTS live_bus_pings_public_insert ON public.live_bus_pings;
CREATE POLICY live_bus_pings_public_insert
  ON public.live_bus_pings FOR INSERT
  TO anon, authenticated
  WITH CHECK (source IN ('app_chofer', 'crowdsourcing'));

DROP POLICY IF EXISTS live_bus_pings_public_update ON public.live_bus_pings;
CREATE POLICY live_bus_pings_public_update
  ON public.live_bus_pings FOR UPDATE
  TO anon, authenticated
  USING (source IN ('app_chofer', 'crowdsourcing'))
  WITH CHECK (source IN ('app_chofer', 'crowdsourcing'));

-- Habilitar Supabase Realtime para actualizaciones instantáneas en el mapa
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'live_bus_pings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.live_bus_pings;
  END IF;
END
$$;
