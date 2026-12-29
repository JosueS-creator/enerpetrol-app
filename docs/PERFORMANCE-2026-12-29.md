# Optimización de rendimiento — 2026-12-29

Base de revisión: commit de producción `c987de9095684e964dc4e073b29127e87de68ef9`, rama `design/home-glass-neumorphism-test`.

## Resultados del build local
| Recurso | Antes (bytes) | Después (bytes) |
| --- | ---: | ---: |
| Logo | 1 274 794 | 40 988 |
| Enermoneda | 1 861 858 | 66 582 |
| Icono PWA 192 | 1 050 920 | 31 697 |

Los PNG originales del logo y moneda se conservan como fuentes, pero el build utiliza WebP de 512 px. La moneda gira vía CSS sin renderizar React a cada frame. Se conserva el aspecto del fondo azul/verde, con luces estáticas y sin backdrop blur. Se elimina la espera fija de bienvenida para sesión activa; las personas nuevas conservan bienvenida y onboarding.

La consulta de perfil se comparte con Inicio y se revalida al regresar de otro módulo o reactivar la pantalla tras 30 segundos. Estaciones y GPS se cargan en paralelo. Leaflet se sirve como parte del módulo lazy de Mapa. La dependencia Excel se carga solo al exportar. Mi cuenta no espera la disponibilidad del service worker ni la firma de imágenes privadas para renderizar. El service worker prioriza la red para la navegación HTML; conserva solo recursos públicos y nunca intercepta API/autorización/callbacks para almacenarlos.

## Validación
- `npm test`: pruebas OCR/autenticación originales, estación más cercana y caché PWA.
- `npm run build`: compila la variante de producción.
- Smoke de Chromium con usuario, API y GPS simulados (sin escribir en Supabase): Inicio (una sola consulta de perfil), Mapa, tarjeta digital, Enermonedas, entrada al cargador de facturas con service worker sin resolver, bienvenida/login nuevos. También comprueba que la dependencia Excel no se carga durante esas navegaciones.

Para repetir la prueba opcional de navegador instala Playwright Core únicamente en el entorno de pruebas (`npm install --no-save playwright-core`), inicia `npm run preview -- --host 127.0.0.1 --port 4173` y ejecuta `CHROMIUM_EXECUTABLE_PATH=/ruta/al/chromium node tests/smoke-browser.mjs`. La prueba bloquea solicitudes externas salvo respuestas simuladas.

## Pendientes antes de promover a producción
- Medir carga real en Android y 4G (inicio en frío, inicio en caliente, navegación) y comparar contra la versión vigente.
- Revisar visualmente las pantallas en el dispositivo, actualizar desde una instalación PWA existente y verificar login real, factura/OCR, consulta/exportación, mapa, canje y notificaciones push con datos de prueba autorizados.
- No se cambian las políticas RLS, credenciales, base de datos, OCR, app signing, AAB ni Play Console.
