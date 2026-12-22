-- ============================================================================
-- RiveraBus - Migración 003: Sincronización 100% Real con Supabase
-- Permite lectura, inserción y moderación (UPDATE) en citizen_stop_reports
-- desde /admin/paradas y activa Supabase Realtime para paradas y GPS en vivo.
-- Ejecutar en Supabase SQL Editor -> Run
-- ============================================================================

-- Asegurar que la tabla citizen_stop_reports existe con todas sus columnas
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

ALTER TABLE public.citizen_stop_reports ENABLE ROW LEVEL SECURITY;

-- Lectura pública de todos los reportes
DROP POLICY IF EXISTS citizen_stop_reports_public_read ON public.citizen_stop_reports;
CREATE POLICY citizen_stop_reports_public_read
  ON public.citizen_stop_reports FOR SELECT
  TO anon, authenticated
  USING (true);

-- Inserción pública (vecinos e importador OpenStreetMap / IDR)
DROP POLICY IF EXISTS citizen_stop_reports_public_insert ON public.citizen_stop_reports;
CREATE POLICY citizen_stop_reports_public_insert
  ON public.citizen_stop_reports FOR INSERT
  TO anon, authenticated
  WITH CHECK (status IN ('pendiente', 'aprobada'));

-- Actualización de estado desde /admin/paradas (aprobar / rechazar)
DROP POLICY IF EXISTS citizen_stop_reports_public_update ON public.citizen_stop_reports;
CREATE POLICY citizen_stop_reports_public_update
  ON public.citizen_stop_reports FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (status IN ('pendiente', 'aprobada', 'rechazada'));

-- Borrado para limpiar duplicados o paradas viejas al re-importar
DROP POLICY IF EXISTS citizen_stop_reports_public_delete ON public.citizen_stop_reports;
CREATE POLICY citizen_stop_reports_public_delete
  ON public.citizen_stop_reports FOR DELETE
  TO anon, authenticated
  USING (true);

-- Habilitar Supabase Realtime para citizen_stop_reports
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'citizen_stop_reports'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.citizen_stop_reports;
  END IF;
END
$$;

-- Permisos explícitos de esquema y tablas para roles anon y authenticated (PostgREST)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.citizen_stop_reports TO anon, authenticated;
GRANT INSERT, UPDATE ON public.live_bus_pings TO anon, authenticated;
GRANT INSERT ON public.community_stop_reports TO anon, authenticated;
NOTIFY pgrst, 'reload schema';

