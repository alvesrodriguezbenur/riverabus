-- ============================================================================
-- RiveraBus - Pack Oficial IDR 2026 (Intendencia Departamental de Rivera)
-- Nuevas paradas modelo accesibles (Plan 110 paradas 2026), localidades del
-- interior profundo y empresas/horarios de la Terminal de Rivera.
-- Idempotente: puede ejecutarse múltiples veces sin duplicar registros.
-- ============================================================================

BEGIN;

-- 1. Empresas adicionales de la Terminal de Rivera (IDR)
INSERT INTO public.agencies (id, name, url, timezone, lang, phone)
VALUES
  ('copay',         'COPAY',         'https://www.copay.com.uy',  'America/Montevideo', 'es', '+598 4722 2050'),
  ('duarte_nunez',  'Duarte Núñez',  NULL,                        'America/Montevideo', 'es', '+598 4622 6466'),
  ('nossar',        'Nossar',        'https://www.nossar.com.uy', 'America/Montevideo', 'es', NULL)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  url = EXCLUDED.url,
  phone = EXCLUDED.phone;

-- 2. Nuevas paradas urbanas modelo IDR 2026 + Localidades del Interior Profundo
INSERT INTO public.stops (id, code, name, description, locality, zone_id, geom, has_shelter, is_accessible, verified)
VALUES
  -- Paradas modelo accesibles Plan 110 IDR (marzo 2026)
  ('IDR-AGRA', 'R012', 'Parada IDR Calle Agraciada',      'Plan 110 paradas accesibles IDR — Zona Intendencia / Centro',   'Rivera', 'ZONA_CENTRO', ST_SetSRID(ST_MakePoint(-55.5488, -30.9036), 4326), true, true, true),
  ('IDR-CEBA', 'R013', 'Parada IDR Calle Ceballos',       'Plan 110 paradas accesibles IDR — Eje Ceballos',                  'Rivera', 'ZONA_CENTRO', ST_SetSRID(ST_MakePoint(-55.5522, -30.9065), 4326), true, true, true),
  ('IDR-CEME', 'R014', 'Parada IDR Detrás del Cementerio','Plan 110 paradas accesibles IDR — Zona Cementerio Central',       'Rivera', 'ZONA_ESTE',   ST_SetSRID(ST_MakePoint(-55.5378, -30.9102), 4326), true, true, true),
  ('IDR-SERR', 'R015', 'Parada IDR Serralta',             'Plan 110 paradas accesibles IDR — Zona Serralta / Pres. Viera',   'Rivera', 'ZONA_SUR',    ST_SetSRID(ST_MakePoint(-55.5472, -30.9138), 4326), true, true, true),
  ('IDR-ITUZ', 'R016', 'Parada IDR Calle Ituzaingó',      'Circuito Hospital – Ituzaingó – Centro (Plan IDR 2026)',          'Rivera', 'ZONA_CENTRO', ST_SetSRID(ST_MakePoint(-55.5448, -30.9062), 4326), true, true, true),
  ('IDR-BISI', 'R017', 'Parada Barrio Bisio',             'Acceso Barrio Bisio — Zona Suroeste de Rivera',                   'Rivera', 'ZONA_OESTE',  ST_SetSRID(ST_MakePoint(-55.5645, -30.9292), 4326), false, false, true),
  ('IDR-PNUE', 'R018', 'Parada Pueblo Nuevo',             'Barrio Pueblo Nuevo — Zona Norte/Oeste',                          'Rivera', 'ZONA_NOROESTE', ST_SetSRID(ST_MakePoint(-55.5575, -30.8978), 4326), false, false, true),

  -- Interior Profundo adicional (IDR Transporte Rural)
  ('INT-CERR', 'I008', 'Parada Cerrillada',               'Localidad Cerrillada — Línea rural Jota Turismo (06:00 / 16:00)', 'Cerrillada',         'INTERIOR_ESTE',  ST_SetSRID(ST_MakePoint(-55.0750, -31.0850), 4326), false, false, true),
  ('INT-CURT', 'I009', 'Parada Curticeiras (Ruta 5)',     'Localidad Curticeiras — Ruta 5 km 484',                           'Curticeiras',        'INTERIOR_OESTE', ST_SetSRID(ST_MakePoint(-55.5730, -31.0450), 4326), true,  false, true),
  ('INT-AMAR', 'I010', 'Empalme Amarillo (Ruta 27)',      'Paraje Amarillo — Ruta 27 y acceso a La Caillava / Las Flores',   'Amarillo',           'INTERIOR_ESTE',  ST_SetSRID(ST_MakePoint(-55.2680, -31.2850), 4326), false, false, true),
  ('INT-MOIR', 'I011', 'Parada Moirones',                 'Localidad Moirones — Interior Profundo (Zona Ruta 27/44)',        'Moirones',           'INTERIOR_ESTE',  ST_SetSRID(ST_MakePoint(-54.9250, -31.3950), 4326), false, false, true),
  ('INT-CALE', 'I012', 'Parada Cerros de la Calera',      'Localidad Cerros de la Calera — Zona Minas de Corrales',          'Cerros de la Calera','INTERIOR_SUR',   ST_SetSRID(ST_MakePoint(-55.3450, -31.5950), 4326), false, false, true),
  ('INT-PHOS', 'I013', 'Parada Paso Hospital',            'Localidad Paso Hospital — Límite departamental / Ruta 6',         'Paso Hospital',      'INTERIOR_ESTE',  ST_SetSRID(ST_MakePoint(-54.5650, -31.6950), 4326), false, false, true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  locality = EXCLUDED.locality,
  geom = EXCLUDED.geom,
  has_shelter = EXCLUDED.has_shelter,
  is_accessible = EXCLUDED.is_accessible,
  verified = EXCLUDED.verified;

-- 3. Líneas adicionales verificadas de la Terminal de Rivera (IDR)
INSERT INTO public.routes (id, agency_id, short_name, long_name, description, category, color, text_color, fare_uyu, is_active)
VALUES
  ('RUR-JOTA-CERR', 'jota_turismo', 'CERR',  'Rivera - Cerrillada (Jota Turismo)',             'Salida 16:00 lun-vie / 17:00 dom; regreso 06:00',       'rural_interior',     '059669', 'FFFFFF', 220.00, true),
  ('RUR-DNUN-VICH', 'duarte_nunez', 'VICH',  'Rivera - Vichadero (Duarte Núñez)',              'Salida 12:00 desde Terminal Rivera por Ruta 27',        'rural_interior',     '0891B2', 'FFFFFF', 390.00, true),
  ('INT-COPAY-PAY', 'copay',        'COP-P', 'Rivera - Tacuarembó - Paysandú (COPAY)',         'Salidas 04:00 y 16:00 (Paysandú), 18:00 (Tacuarembó)',  'interdepartamental', '2563EB', 'FFFFFF', 980.00, true),
  ('INT-NOSS-BUE',  'nossar',       'NOS-B', 'Rivera - Buenos Aires (Nossar Internacional)',   'Lun, Mié y Vie 19:00 desde Terminal Rivera',            'interdepartamental', '4F46E5', 'FFFFFF', 2400.00, true)
ON CONFLICT (id) DO UPDATE SET
  short_name = EXCLUDED.short_name,
  long_name = EXCLUDED.long_name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  color = EXCLUDED.color,
  is_active = EXCLUDED.is_active;

COMMIT;
