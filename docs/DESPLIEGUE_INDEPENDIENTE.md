# Guía de Despliegue Independiente — RiveraBus

Esta guía explica paso a paso cómo conectar **RiveraBus** a tus **propias cuentas nuevas e independientes** de **GitHub**, **Supabase** y **Vercel**, manteniendo el proyecto 100% aislado de cualquier otro repositorio o infraestructura existente.

> [!IMPORTANT]
> **Aislamiento total:** No reutilices cuentas, organizaciones ni proyectos de otros sistemas. Crea un repositorio nuevo en GitHub, un proyecto dedicado en Supabase y un proyecto dedicado en Vercel exclusivos para **RiveraBus**.

---

## Arquitectura de Despliegue

```mermaid
flowchart LR
  GH["GitHub (Repo propio: riverabus)"] -->|Push automático| VC["Vercel (Frontend PWA / API)"]
  VC -->|Anon Key + RLS| SB["Supabase (PostgreSQL + PostGIS)"]
  SB -->|RPC PostGIS + Realtime| VC
```

---

## Paso 1: Crear tu Repositorio Independiente en GitHub

1. Inicia sesión en tu cuenta personal de [GitHub](https://github.com) (o crea una cuenta nueva exclusiva para el proyecto).
2. Haz clic en **New repository** (`+` arriba a la derecha).
3. Configura el repositorio:
   - **Repository name:** `riverabus`
   - **Visibility:** `Private` o `Public` (según prefieras).
   - **No marques** *Add a README*, *Add .gitignore* ni *Choose a license* (el proyecto local ya contiene sus archivos).
4. Copia la URL HTTPS del nuevo repositorio, por ejemplo:
   `https://github.com/<TU_USUARIO>/riverabus.git`
5. En tu computadora, abre una terminal **dentro de la carpeta `riverabus`** y ejecuta:

```bash
git init -b main
git add .
git commit -m "chore: inicializacion de RiveraBus (GTFS + PostGIS + Frontend)"
git remote add origin https://github.com/<TU_USUARIO>/riverabus.git
git push -u origin main
```

> [!TIP]
> Verifica que el archivo `.env` o `.env.local` esté listado en `.gitignore` antes de hacer `git add .` para no subir nunca claves secretas al repositorio.

---

## Paso 2: Crear tu Base de Datos Geoespacial en Supabase

1. Ingresa a [Supabase](https://supabase.com) y crea una cuenta (o inicia sesión con tu cuenta independiente).
2. Haz clic en **New project**:
   - **Name:** `riverabus-prod`
   - **Database Password:** genera una contraseña fuerte y guárdala en un gestor de contraseñas.
   - **Region:** elige **`South America (São Paulo) — sa-east-1`** (es la región con menor latencia para usuarios en Rivera, Uruguay).
   - **Pricing Plan:** `Free` (suficiente para empezar con 500 MB de base de datos PostGIS y Realtime incluido).
3. Espera 1-2 minutos hasta que el proyecto termine de aprovisionarse.

### 2.1 Ejecutar la migración GTFS + PostGIS

1. En el menú lateral izquierdo de Supabase, abre **SQL Editor**.
2. Haz clic en **New query**.
3. Copia todo el contenido del archivo:
   `supabase/migrations/001_riverabus_gtfs_postgis.sql`
4. Pégalo en el editor y presiona **Run** (`Ctrl + Enter`).
5. Debes ver el mensaje **`Success. No rows returned`**. Esto habilita `postgis`, `pg_trgm`, todas las tablas GTFS, telemetría híbrida, relevamiento ciudadano, índices GiST, políticas RLS y funciones RPC.

### 2.2 Cargar los datos semilla de Rivera

1. Abre una nueva consulta en **SQL Editor** (**New query**).
2. Copia todo el contenido del archivo:
   `supabase/seed_rivera.sql`
3. Pégalo y presiona **Run**.
4. Verifica que todo quedó operativo ejecutando estas dos consultas de prueba:

```sql
-- 1. Probar búsqueda de paradas cercanas a Plaza Artigas (radio 1500 m)
SELECT id, name, locality, distance_m
FROM public.get_nearby_stops(-30.9025, -55.5507, 1500);

-- 2. Probar vehículos activos de telemetría híbrida
SELECT vehicle_id, route_short_name, agency_name, source, confidence, age_seconds
FROM public.get_active_vehicles(60);
```

### 2.3 Habilitar Realtime (opcional para mapa en vivo)

1. Ve a **Database → Replication** (o **Realtime → Tables**).
2. Activa la replicación para la tabla `vehicle_telemetry` si tu frontend escucha inserciones en vivo vía WebSockets.

### 2.4 Obtener tus credenciales de API

1. Ve a **Project Settings → API** (o **Connect**).
2. Copia únicamente estos dos valores para el frontend:
   - **Project URL** (ej. `https://xxxxxxxxxxxx.supabase.co`)
   - **anon / public key** (clave pública protegida por RLS)

> [!CAUTION]
> **NUNCA** expongas la clave `service_role` en el frontend ni la subas a GitHub. La clave `service_role` ignora RLS y solo debe usarse en scripts administrativos privados o funciones de servidor.

---

## Paso 3: Desplegar en tu Cuenta Independiente de Vercel

1. Ingresa a [Vercel](https://vercel.com) con tu cuenta personal/independiente y autoriza el acceso únicamente al repositorio `riverabus` de GitHub.
2. Haz clic en **Add New… → Project**.
3. Selecciona tu repositorio `riverabus` y haz clic en **Import**.
4. En **Configure Project**, despliega **Environment Variables** y agrega las variables correspondientes a tu framework:

   - Si el frontend usa **Vite**:
     - `VITE_SUPABASE_URL` = *(tu Project URL de Supabase)*
     - `VITE_SUPABASE_ANON_KEY` = *(tu clave anon/public de Supabase)*
   - Si el frontend usa **Next.js**:
     - `NEXT_PUBLIC_SUPABASE_URL` = *(tu Project URL de Supabase)*
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = *(tu clave anon/public de Supabase)*

5. Haz clic en **Deploy**.
6. En 1-2 minutos Vercel te entregará tu URL pública HTTPS (ej. `https://riverabus.vercel.app`), lista para instalar como PWA en teléfonos Android/iOS.

---

## Paso 4: Configuración Local de Desarrollo

Para probar localmente en tu PC conectado a tu propia instancia de Supabase:

1. Crea un archivo `.env.local` en la raíz de `riverabus/` (este archivo NO se sube a GitHub):

```env
# Usa los prefijos según tu frontend (VITE_ o NEXT_PUBLIC_)
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

2. Instala dependencias y levanta el servidor local:

```bash
npm install
npm run dev
```

---

## Paso 5: Moderación de Reportes Ciudadanos y Administración

Las políticas RLS de `001_riverabus_gtfs_postgis.sql` están diseñadas para operar de forma segura desde el día uno:

| Recurso | Usuario público (`anon`) | Administrador (`service_role` o `app_metadata.role = 'admin'`) |
|---|---|---|
| Paradas, líneas, horarios, trazados | Solo lectura | Lectura y escritura completa |
| `vehicle_telemetry` | Lectura reciente (6h) + inserción solo `crowdsourcing` (`confidence <= 0.65`) | Control total (`gps_oficial`, `app_chofer`, limpieza) |
| `community_stop_reports` | Lectura de aprobadas/pendientes + inserción forzada en estado `pendiente` | Aprobar, rechazar y promover a tabla `stops` |

Para otorgar permisos de administrador a tu usuario en Supabase Auth:

1. Crea tu usuario en **Authentication → Users**.
2. Ejecuta en **SQL Editor**:

```sql
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE email = 'tu-correo-admin@ejemplo.com';
```

---

## Checklist Final de Verificación

- [ ] Repositorio propio creado en tu cuenta de GitHub sin vínculos a otros proyectos.
- [ ] Proyecto Supabase creado en región `sa-east-1` (São Paulo).
- [ ] `001_riverabus_gtfs_postgis.sql` ejecutado sin errores.
- [ ] `seed_rivera.sql` ejecutado y verificado con `get_nearby_stops` y `get_active_vehicles`.
- [ ] Variables de entorno cargadas en Vercel solo con la clave pública `anon`.
- [ ] Aplicación accesible por HTTPS desde el celular.
