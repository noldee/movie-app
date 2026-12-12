# Movie App

React, TypeScript, Tailwind CSS y Vite. La API de Node consulta OMDb y registra las tendencias de esta aplicación en Appwrite TablesDB.

## Desarrollo

Usa Node.js 24 y pnpm 11. Desde la raíz ejecuta

```sh
pnpm install --frozen-lockfile
cp .env.example .env
# Completa .env antes de arrancar
pnpm dev
```

Vite sirve también las rutas de la API en desarrollo y con `pnpm preview`. Reinicia el proceso después de editar las variables.

| Variable | Valor |
| --- | --- |
| VITE_API_BASE | `/api`, ruta pública del mismo origen |
| OMDB_API_KEY | Tu clave activa de OMDb. Si antes usabas VITE_OMDB_API_KEY, cambia el nombre y elimina la variable pública. |
| APPWRITE_ENDPOINT | Endpoint del proyecto con región y sufijo `/v1`, copiado de la consola |
| APPWRITE_PROJECT_ID | ID del proyecto |
| APPWRITE_DATABASE_ID | ID de la base de datos |
| APPWRITE_TABLE_ID | ID de la tabla de estadísticas |
| APPWRITE_API_KEY | Clave del servidor con los permisos indicados abajo |

Solo las variables públicas llevan el prefijo `VITE_`. Mantén los secretos en el servidor y fuera del repositorio. Si una clave se publicó en una compilación anterior, renuévala.

## Appwrite Cloud

1. Crea o selecciona el proyecto. En **Databases**, crea una base de datos y una tabla, por ejemplo `searches`. Guarda sus IDs reales.
2. Crea estas columnas obligatorias sin valores predeterminados. Espera a que estén disponibles.

| Columna | Tipo | Contenido |
| --- | --- | --- |
| searchTerm | Varchar (120) | Primera consulta normalizada que encontró la película |
| movie_id | Varchar (36) | ID de IMDb, también usado como ID de fila |
| title | Varchar (512) | Título de OMDb |
| poster_url | Varchar (2048) | Póster de OMDb o N/A |
| count | Integer, mínimo 1 | Total de búsquedas exitosas |

3. En **Indexes**, crea un índice **Key** sobre `count` en orden descendente y uno **Unique** sobre `movie_id`. Espera a que ambos estén disponibles.
4. En los permisos de la tabla, deja vacíos lectura, creación, actualización y eliminación. Desactiva **Row Security** y no concedas permisos a `Any`. El navegador solo consulta la API de la aplicación.
5. En **Overview → Integrations → API keys**, crea una clave de servidor limitada a `rows.read` y `rows.write`. Guárdala en APPWRITE_API_KEY. No requiere usuarios ni sesiones.
6. Busca una película, comprueba la fila en la consola, borra la consulta y repítela. Debe subir el contador de la misma fila. Al empezar con la tabla vacía, el ranking muestra un mensaje hasta la primera búsqueda.

## Comportamiento y límites

- Sin texto se muestran las diez destacadas originales. La primera carga consume hasta diez peticiones a OMDb. La caché en memoria conserva cada ficha durante 24 horas y cada búsqueda durante 15 minutos, con un máximo de 500 entradas por proceso. Se pierde al reiniciar. Las solicitudes simultáneas idénticas se comparten.
- A partir de dos caracteres, tras 500 ms de pausa, cada búsqueda exitosa suma una unidad al primer resultado de OMDb, incluso si se recupera de caché. No cuentan las destacadas ni las consultas vacías, fallidas o sin coincidencias. Una pausa durante la escritura puede generar una búsqueda adicional.
- El servidor incrementa el contador atómicamente. Si falta la fila la crea con el ID de IMDb. Si otra petición la crea primero, vuelve a incrementar. La API pública devuelve hasta cinco títulos ordenados por contador y omite los términos guardados.
- Las tendencias se consultan al montar la aplicación y tras cada escritura confirmada. Si Appwrite falla, OMDb sigue funcionando. Pasados cuatro segundos de espera se muestran los resultados sin confirmar el registro. Una operación ya enviada puede completarse después.
- El ranking refleja búsquedas de la aplicación. No mide usuarios únicos ni popularidad mundial. Antes de exponer la API a Internet, limita las solicitudes por IP y la cuota global en el proxy para reducir abusos y proteger el plan de OMDb. Evita registrar consultas en los logs del proxy.

## Verificación y despliegue

`pnpm test` ejecuta pruebas locales con respuestas de OMDb controladas y el SDK node-appwrite 33 contra un servidor HTTP de prueba. No consume cuota ni modifica datos reales. Ejecuta también `pnpm lint`, `pnpm exec tsc -b` y `pnpm build`.

Para producción, publica solo `dist/` como contenido estático. Despliega también `server/`, `src/types/`, `package.json` y `pnpm-lock.yaml` en Node 24 con `pnpm install --prod --frozen-lockfile`. Configura los secretos en el entorno y ejecuta `pnpm start`. Este proceso sirve solo la API en `PORT` (3000 por defecto). Redirige `/api/*` al proceso Node conservando el prefijo, los parámetros y el encabezado `X-Movie-Search`. Usa HTTPS y el mismo origen para la web y la API.
