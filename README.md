# Movie App

Aplicación estática con React, Vite, TypeScript, Tailwind CSS y OMDb.

1. Instala las dependencias con `pnpm install --frozen-lockfile`.
2. Copia `.env.example` a `.env.local` y asigna tu clave a `VITE_OMDB_API_KEY`.
3. Ejecuta `pnpm dev`. Reinicia Vite si cambias la clave.

Para publicar, configura la misma variable en el entorno de compilación, ejecuta `pnpm build` y publica `dist/`. La variable de Vite es visible en el navegador. No subas el archivo local al repositorio.

## Películas y tendencias

- Las diez películas destacadas se consultan por ID en OMDb. Cada pestaña guarda temporalmente las respuestas para reducir el consumo de cuota.
- La búsqueda empieza tras 500 ms con dos o más caracteres. El primer resultado suma una búsqueda y los resultados vacíos muestran `/no-movie.png`. También se usa esta imagen si el póster falta o no carga.
- Trending Movies muestra hasta cinco películas según las búsquedas del navegador. Antes de la primera búsqueda se muestran las destacadas con mayor puntuación de IMDb. La etiqueta indica el criterio activo.
- Se guardan hasta 100 películas en el almacenamiento local del navegador. Borrar los datos del sitio reinicia el ranking. Si el almacenamiento está bloqueado, el ranking dura hasta recargar la página.

Ejecuta `pnpm lint` y `pnpm build` para verificar el código. Usa `pnpm preview` para probar la compilación.
