-- ============================================================================
-- RiveraBus - Migración 004: Actualización masiva de coordenadas de paradas
-- Permite al Geocodificador Automático de /admin/paradas guardar las 305
-- coordenadas exactas de esquinas en 1 sola llamada rápida a Supabase.
-- Ejecutar en Supabase SQL Editor -> Run
-- ============================================================================

CREATE OR REPLACE FUNCTION public.batch_update_stop_coords(p_updates jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item jsonb;
  v_count integer := 0;
  v_lat double precision;
  v_lng double precision;
BEGIN
  IF p_updates IS NULL OR jsonb_typeof(p_updates) <> 'array' THEN
    RETURN 0;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_updates)
  LOOP
    v_lat := (v_item ->> 'lat')::double precision;
    v_lng := (v_item ->> 'lng')::double precision;

    -- Validar que la coordenada esté estrictamente dentro del Departamento de Rivera
    IF v_lat BETWEEN -32.2 AND -30.8 AND v_lng BETWEEN -56.2 AND -54.4 THEN
      UPDATE public.stops
      SET
        geom = ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326),
        updated_at = now()
      WHERE id = (v_item ->> 'id');

      IF FOUND THEN
        v_count := v_count + 1;
      END IF;
    END IF;
  END LOOP;

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.batch_update_stop_coords(jsonb) TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
