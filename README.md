# Mi Gusto — Mapa de Publicidad

Aplicación web interactiva para visualizar, georreferenciar y hacer seguimiento de los puntos de publicidad en vía pública de **Mi Gusto**.

## Stack tecnológico

- **Frontend:** React 19 + Vite 8
- **Mapa:** Leaflet + `leaflet.markercluster` (geocodificación con Photon / Nominatim)
- **Iconos:** `lucide-react`
- **Backend / Storage:** Supabase (con fallback automático a `localStorage` en modo demo)
- **Gestor de paquetes:** `pnpm`

## Requisitos y configuración

1. Instalar dependencias:
   ```bash
   pnpm install
   ```

2. Configurar variables de entorno copiando `.env.example` a `.env`:
   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_tu-key-aqui
   ```
   > Si no se configuran las variables de Supabase, la aplicación funciona en modo local usando `localStorage` con puntos de demostración.

3. Ejecutar el script SQL de [supabase_schema.sql](./supabase_schema.sql) en el SQL Editor de Supabase para crear la tabla `ad_points` y el bucket `ad-images`.

## Scripts disponibles

- `pnpm dev`: inicia el servidor de desarrollo de Vite.
- `pnpm build`: genera el build de producción en `dist/` (con `base: '/marketing/mapa/'`).
- `pnpm preview`: previsualiza el build de producción.
- `pnpm lint`: ejecuta `oxlint` sobre el código fuente.
