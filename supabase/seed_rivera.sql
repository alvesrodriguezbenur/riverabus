-- ============================================================================
-- RiveraBus - Datos Semilla Verificados del Departamento de Rivera, Uruguay
-- Archivo: supabase/seed_rivera.sql
-- Idempotente: puede ejecutarse múltiples veces sin duplicar registros maestros.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. EMPRESAS OPERADORAS (AGENCIES)
-- ----------------------------------------------------------------------------
INSERT INTO public.agencies (id, name, url, timezone, lang, phone)
VALUES
  ('tur_urbano',      'Transporte Urbano de Rivera', 'https://rivera.gub.uy',           'America/Montevideo', 'es', '+598 4622 3000'),
  ('jota_turismo',    'Jota Turismo',                NULL,                              'America/Montevideo', 'es', '+598 4622 4120'),
  ('machado_trans',   'Machado Trans',               NULL,                              'America/Montevideo', 'es', '+598 4658 2110'),
  ('onda_marina',     'Onda Marina',                 NULL,                              'America/Montevideo', 'es', '+598 4658 2340'),
  ('coit',            'COIT',                        'https://www.coit.com.uy',         'America/Montevideo', 'es', '+598 4622 3150'),
  ('rutas_de_oro',    'Rutas de Oro',                NULL,                              'America/Montevideo', 'es', '+598 4656 2080'),
  ('mb_viajes',       'MB Viajes',                   NULL,                              'America/Montevideo', 'es', '+598 4622 5190'),
  ('turil',           'Turil',                       'https://www.turil.com.uy',        'America/Montevideo', 'es', '+598 4622 3405'),
  ('agencia_central', 'Agencia Central',             'https://www.agenciacentral.com.uy','America/Montevideo', 'es', '+598 4622 3290'),
  ('nunez',           'Núñez Transporte y Turismo',  'https://www.nunez.com.uy',        'America/Montevideo', 'es', '+598 4622 3610')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  url = EXCLUDED.url,
  phone = EXCLUDED.phone;

-- ----------------------------------------------------------------------------
-- 2. CALENDARIOS DE SERVICIO (CALENDAR)
-- ----------------------------------------------------------------------------
INSERT INTO public.calendar (service_id, monday, tuesday, wednesday, thursday, friday, saturday, sunday, start_date, end_date, description)
VALUES
  ('HABILES',        true,  true,  true,  true,  true,  false, false, '2026-01-01', '2030-12-31', 'Lunes a Viernes hábiles'),
  ('SABADOS',        false, false, false, false, false, true,  false, '2026-01-01', '2030-12-31', 'Sábados'),
  ('DOMINGOS',       false, false, false, false, false, false, true,  '2026-01-01', '2030-12-31', 'Domingos y feriados'),
  ('TODOS_LOS_DIAS', true,  true,  true,  true,  true,  true,  true,  '2026-01-01', '2030-12-31', 'Todos los días de la semana')
ON CONFLICT (service_id) DO UPDATE SET
  description = EXCLUDED.description,
  end_date = EXCLUDED.end_date;

-- ----------------------------------------------------------------------------
-- 3. PARADAS CLAVE (CIUDAD DE RIVERA + INTERIOR PROFUNDO)
-- Coordenadas reales aproximadas (WGS84 / EPSG:4326: lon, lat)
-- ----------------------------------------------------------------------------
INSERT INTO public.stops (id, code, name, description, locality, zone_id, geom, has_shelter, is_accessible, verified)
VALUES
  -- Ciudad de Rivera
  ('RIV-TERM', 'R001', 'Terminal de Ómnibus de Rivera',     'Av. Ituzaingó y Carámbula — Andenes urbanos, rurales e interdepartamentales', 'Rivera', 'ZONA_CENTRO',   ST_SetSRID(ST_MakePoint(-55.5430, -30.9045), 4326), true,  true,  true),
  ('RIV-PART', 'R002', 'Plaza Artigas',                     'Av. Sarandí frente a Plaza Artigas — Nodo céntrico',                           'Rivera', 'ZONA_CENTRO',   ST_SetSRID(ST_MakePoint(-55.5507, -30.9025), 4326), true,  true,  true),
  ('RIV-PINT', 'R003', 'Plaza Internacional',               'Línea divisoria Rivera / Santana do Livramento',                              'Rivera', 'ZONA_FRONTERA', ST_SetSRID(ST_MakePoint(-55.5453, -30.8965), 4326), true,  true,  true),
  ('RIV-HOSP', 'R004', 'Hospital Departamental de Rivera',  'Av. Presidente Viera — Acceso principal ASSE',                                'Rivera', 'ZONA_CENTRO',   ST_SetSRID(ST_MakePoint(-55.5456, -30.9082), 4326), true,  true,  true),
  ('RIV-MELA', 'R005', 'Shopping Melancia',                 'Ruta 5 acceso sur — Rivera Shopping',                                         'Rivera', 'ZONA_SUR',      ST_SetSRID(ST_MakePoint(-55.5582, -30.9310), 4326), true,  true,  true),
  ('RIV-UTEC', 'R006', 'Campus UTEC / UDELAR',              'Polo de Educación Superior — Guido Machado Brum y Ruta 5',                    'Rivera', 'ZONA_SUR',      ST_SetSRID(ST_MakePoint(-55.5535, -30.9235), 4326), true,  true,  true),
  ('RIV-MAND', 'R007', 'Barrio Mandubí',                    'Av. Italia y Camino a Mandubí',                                               'Rivera', 'ZONA_OESTE',    ST_SetSRID(ST_MakePoint(-55.5695, -30.9190), 4326), true,  false, true),
  ('RIV-RCHI', 'R008', 'Rivera Chico',                      'Av. Cuaró y Figueroa — Barrio Rivera Chico',                                  'Rivera', 'ZONA_NOROESTE', ST_SetSRID(ST_MakePoint(-55.5620, -30.8930), 4326), true,  false, true),
  ('RIV-SISA', 'R009', 'Barrio Santa Isabel',               'Acceso Barrio Santa Isabel — Zona Norte/Este',                                'Rivera', 'ZONA_ESTE',     ST_SetSRID(ST_MakePoint(-55.5340, -30.8895), 4326), false, false, true),
  ('RIV-LAGU', 'R010', 'Barrio Lagunón',                    'Av. Paul Harris — Barrio Lagunón',                                            'Rivera', 'ZONA_SUROESTE', ST_SetSRID(ST_MakePoint(-55.5680, -30.9355), 4326), false, false, true),
  ('RIV-CMAR', 'R011', 'Cerro Marconi',                     'Barrio Cerro Marconi — Zona Sur/Este',                                        'Rivera', 'ZONA_ESTE',     ST_SetSRID(ST_MakePoint(-55.5320, -30.9165), 4326), false, false, true),

  -- Interior Profundo del Departamento de Rivera
  ('INT-TRAN', 'I001', 'Terminal / Plaza de Tranqueras',    'Av. 18 de Julio — Ciudad de Tranqueras (Ruta 30)',                            'Tranqueras',       'INTERIOR_OESTE', ST_SetSRID(ST_MakePoint(-55.7556, -31.1967), 4326), true,  true,  true),
  ('INT-MCOR', 'I002', 'Plaza de Minas de Corrales',        'Av. Davison — Villa Minas de Corrales (Ruta 28)',                             'Minas de Corrales','INTERIOR_SUR',   ST_SetSRID(ST_MakePoint(-55.4694, -31.5736), 4326), true,  false, true),
  ('INT-VICH', 'I003', 'Agencia / Centro de Vichadero',     'Bulevar Artigas — Villa Vichadero (Rutas 6 y 27)',                            'Vichadero',        'INTERIOR_ESTE',  ST_SetSRID(ST_MakePoint(-54.6914, -31.7789), 4326), true,  false, true),
  ('INT-MASO', 'I004', 'Empalme Masoller',                  'Ruta 30 — Paraje Masoller (Límite Rivera/Artigas/Salto)',                     'Masoller',         'INTERIOR_OESTE', ST_SetSRID(ST_MakePoint(-56.0125, -31.0972), 4326), false, false, true),
  ('INT-LAPU', 'I005', 'Parada Lapuente',                   'Ruta 27 / Camino a Lapuente',                                                 'Lapuente',         'INTERIOR_ESTE',  ST_SetSRID(ST_MakePoint(-55.1250, -31.4250), 4326), false, false, true),
  ('INT-LFLO', 'I006', 'Parada Las Flores',                 'Ruta 27 — Localidad Las Flores',                                              'Las Flores',       'INTERIOR_ESTE',  ST_SetSRID(ST_MakePoint(-55.2800, -31.3450), 4326), false, false, true),
  ('INT-PATA', 'I007', 'Parada Paso Ataques',               'Ruta 27 km 32 — Paso Ataques',                                                'Paso Ataques',     'INTERIOR_ESTE',  ST_SetSRID(ST_MakePoint(-55.3400, -31.1250), 4326), false, false, true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  locality = EXCLUDED.locality,
  geom = EXCLUDED.geom,
  has_shelter = EXCLUDED.has_shelter,
  is_accessible = EXCLUDED.is_accessible,
  verified = EXCLUDED.verified;

-- ----------------------------------------------------------------------------
-- 4. LÍNEAS / RUTAS (ROUTES)
-- ----------------------------------------------------------------------------
INSERT INTO public.routes (id, agency_id, short_name, long_name, description, category, color, text_color, fare_uyu, is_active)
VALUES
  -- Urbanas (Transporte Urbano de Rivera)
  ('URB-L1', 'tur_urbano',      'L1',    'Terminal - Centro - Mandubí - Lagunón',                'Recorrido troncal oeste/suroeste por Plaza Artigas y Av. Italia', 'urbano',            '0EA5E9', 'FFFFFF', 46.00, true),
  ('URB-L2', 'tur_urbano',      'L2',    'Terminal - Plaza Internacional - Rivera Chico',        'Conecta la Terminal con la frontera y barrio Rivera Chico',       'urbano',            '10B981', 'FFFFFF', 46.00, true),
  ('URB-L3', 'tur_urbano',      'L3',    'Terminal - Hospital - Cerro Marconi - Santa Isabel',   'Cobertura zona hospitalaria y barrios del este',                  'urbano',            'F59E0B', '111827', 46.00, true),
  ('URB-L4', 'tur_urbano',      'L4',    'Plaza Artigas - Campus UTEC/UDELAR - Shopping Melancia','Línea universitaria y comercial por eje Ruta 5',                 'suburbano',         '8B5CF6', 'FFFFFF', 46.00, true),

  -- Rural / Interior Profundo
  ('RUR-JOTA-VICH', 'jota_turismo',  'R27',   'Rivera - Paso Ataques - Las Flores - Lapuente - Vichadero', 'Servicio departamental por Ruta 27 hasta Vichadero', 'rural_interior', '0D9488', 'FFFFFF', 390.00, true),
  ('RUR-MACH-MCOR', 'machado_trans', 'MC-M',  'Rivera - Minas de Corrales (Machado Trans)',                'Servicio matutino y vespertino por Ruta 5 y Ruta 28', 'rural_interior', 'D97706', 'FFFFFF', 240.00, true),
  ('RUR-ONDA-MCOR', 'onda_marina',   'MC-O',  'Rivera - Minas de Corrales (Onda Marina)',                  'Servicio diario hacia Minas de Corrales',             'rural_interior', '0284C7', 'FFFFFF', 240.00, true),
  ('RUR-COIT-TRMA', 'coit',          'R30-C', 'Rivera - Tranqueras - Masoller - Artigas',                  'Corredor Ruta 30 hacia Tranqueras y Masoller',        'rural_interior', 'DC2626', 'FFFFFF', 210.00, true),
  ('RUR-RORO-TRAN', 'rutas_de_oro',  'R30-O', 'Rivera - Tranqueras (Rutas de Oro)',                        'Frecuencias diarias entre Rivera y Tranqueras',       'rural_interior', 'CA8A04', 'FFFFFF', 175.00, true),
  ('RUR-MBV-LFLO',  'mb_viajes',     'MB-LF', 'Rivera - Paso Ataques - Las Flores / La Caillava / Amarillo','Servicio rural de cercanía por Ruta 27 y caminos vecinales', 'rural_interior', '16A34A', 'FFFFFF', 195.00, true),

  -- Interdepartamentales desde Terminal Rivera
  ('INT-TURIL-MVD', 'turil',           'TUR-5', 'Rivera - Tacuarembó - Montevideo (Ruta 5)',    'Servicio interdepartamental directo y semicama desde Terminal Rivera', 'interdepartamental', '1D4ED8', 'FFFFFF', 1480.00, true),
  ('INT-ACEN-MVD',  'agencia_central', 'AC-5',  'Rivera - Montevideo (Agencia Central)',        'Servicio expreso nacional desde Terminal Rivera',                      'interdepartamental', 'B91C1C', 'FFFFFF', 1480.00, true),
  ('INT-NUNEZ-MVD', 'nunez',           'NUN-E', 'Rivera - Melo / Montevideo (Núñez)',           'Conexión interdepartamental hacia el este y Montevideo',               'interdepartamental', '7C3AED', 'FFFFFF', 1450.00, true)
ON CONFLICT (id) DO UPDATE SET
  short_name = EXCLUDED.short_name,
  long_name = EXCLUDED.long_name,
  category = EXCLUDED.category,
  color = EXCLUDED.color,
  fare_uyu = EXCLUDED.fare_uyu,
  is_active = EXCLUDED.is_active;

-- ----------------------------------------------------------------------------
-- 5. TRAZADOS GEOGRÁFICOS (ROUTE_SHAPES)
-- ----------------------------------------------------------------------------
INSERT INTO public.route_shapes (id, route_id, direction_id, name, geom)
VALUES
  (
    'SHP-URB-L1-0', 'URB-L1', 0, 'L1 Ida: Terminal -> Lagunón',
    ST_SetSRID(ST_MakeLine(ARRAY[
      ST_MakePoint(-55.5430, -30.9045),
      ST_MakePoint(-55.5507, -30.9025),
      ST_MakePoint(-55.5600, -30.9110),
      ST_MakePoint(-55.5695, -30.9190),
      ST_MakePoint(-55.5680, -30.9355)
    ]), 4326)
  ),
  (
    'SHP-URB-L2-0', 'URB-L2', 0, 'L2 Ida: Terminal -> Rivera Chico',
    ST_SetSRID(ST_MakeLine(ARRAY[
      ST_MakePoint(-55.5430, -30.9045),
      ST_MakePoint(-55.5453, -30.8965),
      ST_MakePoint(-55.5507, -30.9025),
      ST_MakePoint(-55.5620, -30.8930)
    ]), 4326)
  ),
  (
    'SHP-URB-L3-0', 'URB-L3', 0, 'L3 Ida: Terminal -> Hospital -> Cerro Marconi -> Santa Isabel',
    ST_SetSRID(ST_MakeLine(ARRAY[
      ST_MakePoint(-55.5430, -30.9045),
      ST_MakePoint(-55.5456, -30.9082),
      ST_MakePoint(-55.5320, -30.9165),
      ST_MakePoint(-55.5340, -30.8895)
    ]), 4326)
  ),
  (
    'SHP-URB-L4-0', 'URB-L4', 0, 'L4 Ida: Plaza Artigas -> UTEC/UDELAR -> Shopping Melancia',
    ST_SetSRID(ST_MakeLine(ARRAY[
      ST_MakePoint(-55.5507, -30.9025),
      ST_MakePoint(-55.5456, -30.9082),
      ST_MakePoint(-55.5535, -30.9235),
      ST_MakePoint(-55.5582, -30.9310)
    ]), 4326)
  ),
  (
    'SHP-RUR-JOTA-0', 'RUR-JOTA-VICH', 0, 'Ruta 27: Rivera -> Vichadero',
    ST_SetSRID(ST_MakeLine(ARRAY[
      ST_MakePoint(-55.5430, -30.9045),
      ST_MakePoint(-55.3400, -31.1250),
      ST_MakePoint(-55.2800, -31.3450),
      ST_MakePoint(-55.1250, -31.4250),
      ST_MakePoint(-54.6914, -31.7789)
    ]), 4326)
  ),
  (
    'SHP-RUR-MCOR-0', 'RUR-MACH-MCOR', 0, 'Rutas 5 y 28: Rivera -> Minas de Corrales',
    ST_SetSRID(ST_MakeLine(ARRAY[
      ST_MakePoint(-55.5430, -30.9045),
      ST_MakePoint(-55.5582, -30.9310),
      ST_MakePoint(-55.5650, -31.2600),
      ST_MakePoint(-55.4694, -31.5736)
    ]), 4326)
  ),
  (
    'SHP-RUR-COIT-0', 'RUR-COIT-TRMA', 0, 'Ruta 30: Rivera -> Tranqueras -> Masoller',
    ST_SetSRID(ST_MakeLine(ARRAY[
      ST_MakePoint(-55.5430, -30.9045),
      ST_MakePoint(-55.5582, -30.9310),
      ST_MakePoint(-55.7556, -31.1967),
      ST_MakePoint(-56.0125, -31.0972)
    ]), 4326)
  ),
  (
    'SHP-RUR-MBV-0', 'RUR-MBV-LFLO', 0, 'Ruta 27: Rivera -> Paso Ataques -> Las Flores',
    ST_SetSRID(ST_MakeLine(ARRAY[
      ST_MakePoint(-55.5430, -30.9045),
      ST_MakePoint(-55.3400, -31.1250),
      ST_MakePoint(-55.2800, -31.3450)
    ]), 4326)
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  geom = EXCLUDED.geom;

-- ----------------------------------------------------------------------------
-- 6. VIAJES / FRECUENCIAS (TRIPS)
-- ----------------------------------------------------------------------------
INSERT INTO public.trips (id, route_id, service_id, shape_id, headsign, direction_id, wheelchair_accessible, is_frequency_based, headway_secs)
VALUES
  -- Urbanos (con frecuencia cada 20-30 min en horario hábil)
  ('TRP-L1-0700', 'URB-L1', 'HABILES',        'SHP-URB-L1-0', 'Lagunón por Mandubí',            0, 1, true,  1200),
  ('TRP-L1-1300', 'URB-L1', 'HABILES',        'SHP-URB-L1-0', 'Lagunón por Mandubí',            0, 1, true,  1200),
  ('TRP-L2-0730', 'URB-L2', 'HABILES',        'SHP-URB-L2-0', 'Rivera Chico por Pza. Internac.',0, 1, true,  1500),
  ('TRP-L3-0800', 'URB-L3', 'HABILES',        'SHP-URB-L3-0', 'Santa Isabel por Hospital',      0, 1, true,  1800),
  ('TRP-L4-0745', 'URB-L4', 'HABILES',        'SHP-URB-L4-0', 'Campus UTEC / Shopping Melancia',0, 1, true,  1200),
  ('TRP-L4-1800', 'URB-L4', 'HABILES',        'SHP-URB-L4-0', 'Campus UTEC / Shopping Melancia',0, 1, true,  1200),

  -- Rurales / Interior Profundo (horarios fijos)
  ('TRP-JOTA-0630', 'RUR-JOTA-VICH', 'TODOS_LOS_DIAS', 'SHP-RUR-JOTA-0', 'Vichadero por Ruta 27',          0, 0, false, NULL),
  ('TRP-JOTA-1430', 'RUR-JOTA-VICH', 'HABILES',        'SHP-RUR-JOTA-0', 'Vichadero por Ruta 27',          0, 0, false, NULL),
  ('TRP-MACH-0700', 'RUR-MACH-MCOR', 'HABILES',        'SHP-RUR-MCOR-0', 'Minas de Corrales',              0, 0, false, NULL),
  ('TRP-ONDA-1330', 'RUR-ONDA-MCOR', 'TODOS_LOS_DIAS', 'SHP-RUR-MCOR-0', 'Minas de Corrales',              0, 0, false, NULL),
  ('TRP-COIT-0800', 'RUR-COIT-TRMA', 'TODOS_LOS_DIAS', 'SHP-RUR-COIT-0', 'Tranqueras / Masoller / Artigas',0, 1, false, NULL),
  ('TRP-RORO-1215', 'RUR-RORO-TRAN', 'HABILES',        'SHP-RUR-COIT-0', 'Tranqueras',                     0, 0, false, NULL),
  ('TRP-MBV-1130',  'RUR-MBV-LFLO',  'HABILES',        'SHP-RUR-MBV-0',  'Las Flores / La Caillava',       0, 0, false, NULL),

  -- Interdepartamentales desde Terminal Rivera
  ('TRP-TURIL-0600', 'INT-TURIL-MVD', 'TODOS_LOS_DIAS', NULL, 'Montevideo por Ruta 5 (Directo)',  0, 1, false, NULL),
  ('TRP-TURIL-2230', 'INT-TURIL-MVD', 'TODOS_LOS_DIAS', NULL, 'Montevideo Nocturno (Semicama)',   0, 1, false, NULL),
  ('TRP-ACEN-1300',  'INT-ACEN-MVD',  'TODOS_LOS_DIAS', NULL, 'Montevideo Expreso',               0, 1, false, NULL),
  ('TRP-NUNEZ-1700', 'INT-NUNEZ-MVD', 'TODOS_LOS_DIAS', NULL, 'Melo / Montevideo',                0, 1, false, NULL)
ON CONFLICT (id) DO UPDATE SET
  headsign = EXCLUDED.headsign,
  shape_id = EXCLUDED.shape_id,
  headway_secs = EXCLUDED.headway_secs;

-- ----------------------------------------------------------------------------
-- 7. HORARIOS POR PARADA (STOP_TIMES)
-- ----------------------------------------------------------------------------
INSERT INTO public.stop_times (trip_id, stop_id, stop_sequence, arrival_time, departure_time, timepoint)
VALUES
  -- Línea 1 (07:00)
  ('TRP-L1-0700', 'RIV-TERM', 1, '07:00:00', '07:00:00', true),
  ('TRP-L1-0700', 'RIV-PART', 2, '07:08:00', '07:09:00', true),
  ('TRP-L1-0700', 'RIV-MAND', 3, '07:22:00', '07:23:00', true),
  ('TRP-L1-0700', 'RIV-LAGU', 4, '07:34:00', '07:34:00', true),

  -- Línea 1 (13:00)
  ('TRP-L1-1300', 'RIV-TERM', 1, '13:00:00', '13:00:00', true),
  ('TRP-L1-1300', 'RIV-PART', 2, '13:08:00', '13:09:00', true),
  ('TRP-L1-1300', 'RIV-MAND', 3, '13:22:00', '13:23:00', true),
  ('TRP-L1-1300', 'RIV-LAGU', 4, '13:34:00', '13:34:00', true),

  -- Línea 2 (07:30)
  ('TRP-L2-0730', 'RIV-TERM', 1, '07:30:00', '07:30:00', true),
  ('TRP-L2-0730', 'RIV-PINT', 2, '07:39:00', '07:40:00', true),
  ('TRP-L2-0730', 'RIV-PART', 3, '07:47:00', '07:48:00', true),
  ('TRP-L2-0730', 'RIV-RCHI', 4, '07:58:00', '07:58:00', true),

  -- Línea 3 (08:00)
  ('TRP-L3-0800', 'RIV-TERM', 1, '08:00:00', '08:00:00', true),
  ('TRP-L3-0800', 'RIV-HOSP', 2, '08:06:00', '08:07:00', true),
  ('TRP-L3-0800', 'RIV-CMAR', 3, '08:19:00', '08:20:00', true),
  ('TRP-L3-0800', 'RIV-SISA', 4, '08:32:00', '08:32:00', true),

  -- Línea 4 Universitaria (07:45 y 18:00)
  ('TRP-L4-0745', 'RIV-PART', 1, '07:45:00', '07:45:00', true),
  ('TRP-L4-0745', 'RIV-HOSP', 2, '07:51:00', '07:52:00', true),
  ('TRP-L4-0745', 'RIV-UTEC', 3, '08:04:00', '08:05:00', true),
  ('TRP-L4-0745', 'RIV-MELA', 4, '08:12:00', '08:12:00', true),

  ('TRP-L4-1800', 'RIV-PART', 1, '18:00:00', '18:00:00', true),
  ('TRP-L4-1800', 'RIV-HOSP', 2, '18:06:00', '18:07:00', true),
  ('TRP-L4-1800', 'RIV-UTEC', 3, '18:19:00', '18:20:00', true),
  ('TRP-L4-1800', 'RIV-MELA', 4, '18:27:00', '18:27:00', true),

  -- Jota Turismo: Rivera -> Vichadero (06:30 y 14:30)
  ('TRP-JOTA-0630', 'RIV-TERM', 1, '06:30:00', '06:30:00', true),
  ('TRP-JOTA-0630', 'INT-PATA', 2, '07:10:00', '07:12:00', true),
  ('TRP-JOTA-0630', 'INT-LFLO', 3, '07:45:00', '07:47:00', true),
  ('TRP-JOTA-0630', 'INT-LAPU', 4, '08:10:00', '08:12:00', true),
  ('TRP-JOTA-0630', 'INT-VICH', 5, '09:05:00', '09:05:00', true),

  ('TRP-JOTA-1430', 'RIV-TERM', 1, '14:30:00', '14:30:00', true),
  ('TRP-JOTA-1430', 'INT-PATA', 2, '15:10:00', '15:12:00', true),
  ('TRP-JOTA-1430', 'INT-LFLO', 3, '15:45:00', '15:47:00', true),
  ('TRP-JOTA-1430', 'INT-LAPU', 4, '16:10:00', '16:12:00', true),
  ('TRP-JOTA-1430', 'INT-VICH', 5, '17:05:00', '17:05:00', true),

  -- Machado Trans y Onda Marina: Rivera -> Minas de Corrales
  ('TRP-MACH-0700', 'RIV-TERM', 1, '07:00:00', '07:00:00', true),
  ('TRP-MACH-0700', 'RIV-MELA', 2, '07:15:00', '07:16:00', false),
  ('TRP-MACH-0700', 'INT-MCOR', 3, '08:40:00', '08:40:00', true),

  ('TRP-ONDA-1330', 'RIV-TERM', 1, '13:30:00', '13:30:00', true),
  ('TRP-ONDA-1330', 'RIV-MELA', 2, '13:45:00', '13:46:00', false),
  ('TRP-ONDA-1330', 'INT-MCOR', 3, '15:10:00', '15:10:00', true),

  -- COIT y Rutas de Oro: Rivera -> Tranqueras -> Masoller
  ('TRP-COIT-0800', 'RIV-TERM', 1, '08:00:00', '08:00:00', true),
  ('TRP-COIT-0800', 'RIV-MELA', 2, '08:15:00', '08:16:00', false),
  ('TRP-COIT-0800', 'INT-TRAN', 3, '09:05:00', '09:10:00', true),
  ('TRP-COIT-0800', 'INT-MASO', 4, '09:50:00', '09:50:00', true),

  ('TRP-RORO-1215', 'RIV-TERM', 1, '12:15:00', '12:15:00', true),
  ('TRP-RORO-1215', 'RIV-MELA', 2, '12:30:00', '12:31:00', false),
  ('TRP-RORO-1215', 'INT-TRAN', 3, '13:20:00', '13:20:00', true),

  -- MB Viajes: Rivera -> Paso Ataques -> Las Flores
  ('TRP-MBV-1130',  'RIV-TERM', 1, '11:30:00', '11:30:00', true),
  ('TRP-MBV-1130',  'INT-PATA', 2, '12:15:00', '12:17:00', true),
  ('TRP-MBV-1130',  'INT-LFLO', 3, '12:55:00', '12:55:00', true),

  -- Interdepartamentales desde Terminal Rivera
  ('TRP-TURIL-0600', 'RIV-TERM', 1, '06:00:00', '06:00:00', true),
  ('TRP-TURIL-0600', 'RIV-MELA', 2, '06:15:00', '06:16:00', false),

  ('TRP-TURIL-2230', 'RIV-TERM', 1, '22:30:00', '22:30:00', true),
  ('TRP-TURIL-2230', 'RIV-MELA', 2, '22:45:00', '22:46:00', false),

  ('TRP-ACEN-1300',  'RIV-TERM', 1, '13:00:00', '13:00:00', true),
  ('TRP-ACEN-1300',  'RIV-MELA', 2, '13:15:00', '13:16:00', false),

  ('TRP-NUNEZ-1700', 'RIV-TERM', 1, '17:00:00', '17:00:00', true)
ON CONFLICT (trip_id, stop_sequence) DO UPDATE SET
  stop_id = EXCLUDED.stop_id,
  arrival_time = EXCLUDED.arrival_time,
  departure_time = EXCLUDED.departure_time;

-- ----------------------------------------------------------------------------
-- 8. TELEMETRÍA HÍBRIDA DE DEMOSTRACIÓN (3 NIVELES)
-- Permite probar inmediatamente get_active_vehicles() tras cargar el seed.
-- ----------------------------------------------------------------------------
INSERT INTO public.vehicle_telemetry (
  vehicle_id, route_id, trip_id, source, confidence, speed_kmh, heading, occupancy_status, geom, recorded_at, is_offline_sync
)
VALUES
  (
    'TUR-L1-04', 'URB-L1', 'TRP-L1-0700', 'gps_oficial', 0.98, 28.5, 225.0, 'MANY_SEATS_AVAILABLE',
    ST_SetSRID(ST_MakePoint(-55.5565, -30.9088), 4326), now() - INTERVAL '45 seconds', false
  ),
  (
    'TUR-L4-11', 'URB-L4', 'TRP-L4-0745', 'app_chofer', 0.88, 34.0, 195.0, 'FEW_SEATS_AVAILABLE',
    ST_SetSRID(ST_MakePoint(-55.5520, -30.9185), 4326), now() - INTERVAL '1 minute', false
  ),
  (
    'JOTA-R27-02', 'RUR-JOTA-VICH', 'TRP-JOTA-0630', 'app_chofer', 0.82, 72.0, 138.0, 'MANY_SEATS_AVAILABLE',
    ST_SetSRID(ST_MakePoint(-55.2950, -31.2900), 4326), now() - INTERVAL '3 minutes', true
  ),
  (
    'COIT-R30-07', 'RUR-COIT-TRMA', 'TRP-COIT-0800', 'crowdsourcing', 0.60, 65.0, 210.0, 'STANDING_ROOM_ONLY',
    ST_SetSRID(ST_MakePoint(-55.6900, -31.1100), 4326), now() - INTERVAL '4 minutes', false
  );

-- ----------------------------------------------------------------------------
-- 9. EJEMPLOS DE RELEVAMIENTO CIUDADANO (CROWD-MAPPING)
-- ----------------------------------------------------------------------------
INSERT INTO public.community_stop_reports (
  reporter_name, stop_name, locality, category, lines_hint, has_shelter, notes, geom, status
)
SELECT
  'Vecino Mandubí',
  'Esquina Escuela 114 - Mandubí',
  'Rivera',
  'urbano',
  'Línea 1',
  false,
  'Parada muy usada por escolares; falta cartel y refugio.',
  ST_SetSRID(ST_MakePoint(-55.5712, -30.9221), 4326),
  'pendiente'
WHERE NOT EXISTS (
  SELECT 1 FROM public.community_stop_reports
  WHERE stop_name = 'Esquina Escuela 114 - Mandubí'
);

INSERT INTO public.community_stop_reports (
  reporter_name, stop_name, locality, category, lines_hint, has_shelter, notes, geom, status
)
SELECT
  'Estudiante UTEC',
  'Empalme Ruta 27 y Camino Amarillo',
  'Las Flores',
  'rural_interior',
  'MB Viajes, Jota Turismo',
  true,
  'Garita de material en buen estado sobre margen sur de Ruta 27.',
  ST_SetSRID(ST_MakePoint(-55.2650, -31.3600), 4326),
  'aprobada'
WHERE NOT EXISTS (
  SELECT 1 FROM public.community_stop_reports
  WHERE stop_name = 'Empalme Ruta 27 y Camino Amarillo'
);

COMMIT;
