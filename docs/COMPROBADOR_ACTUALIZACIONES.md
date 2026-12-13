# Comprobador manual de actualizaciones · candidato local

Base revisada: 30a9f512 / fuente0.1.8. No se ha generado otra beta ni cambiado versión, lockfile, dependencias, runtimes o variantes. Adaptación de `src/updates.js` de DoTwo Teleprompter (5ea4a3c2), manteniendo CommonJS de Compress y agregando validación estricta/IPC acotado y confirmación de descarga.

## Comportamiento
- Solo escritorio Electron; el frontend web sin preload no muestra el panel.
- Ninguna consulta al arrancar: el usuario pulsa Comprobar. Canal estable por defecto. Beta/RC es opt-in explícito no persistido, solo sesión; cambiar canal descarta la oferta anterior sin consultar la red.
- API pública GitHub Releases `dotwobot-dev/dotwo-compress`, sin tokens, timeout8s, máximo1MiB y sin reintentos/seguir redirects. Catálogo limitado a30 releases; no se afirma cobertura de todo el histórico.
- Versiones numéricas MAJOR.MINOR.PATCH[-beta.N|-rc.N]; orden numérico, beta<rc<estable. No downgrade ni repetición de versión. Drafts, tags/formas inválidas y contradicción entre tag y `prerelease` se rechazan.
- Selección de la versión mayor compatible, aunque una superior carezca del DMG adecuado. Si hay versiones nuevas pero ninguna compatible se informa indisponibilidad, no «actualizado».
- Se exige asset DMG exacto, estado uploaded y tamaño positivo. HostHTTPS GitHub y propietario/repo/tag/nombre/variante exactos; sin credenciales, puertos alternativos, query o fragment. ZIP/PKG y URLs arbitrarias no se ofrecen.
- La descarga usa la oferta validada retenida en main, no una URL arbitraria de renderer. Solo IPC de la ventana/frame principal. Al confirmar el diálogo se abre navegador; la app no descarga a disco, instala, ejecuta paquetes, reemplaza archivos ni reinicia. Una oferta invalidada mientras se muestra diálogo no se abre.

## Variantes conservadas
| Variante | Arquitectura/runtime | Sistema mínimo |
| --- | --- | --- |
| modern-arm64 | arm64, Electron43.7.7 | macOS12 / Darwin21 |
| modern-x64 | x64, Electron43.7.7 | macOS12 / Darwin21 |
| legacy-x64 | x64, Electron26.6.10 | macOS10.13 / Darwin17 |

Un runtime legacy mantiene selección legacy incluso si corre en macOS reciente. Se rechazan plataforma no macOS, arquitectura desconocida y combinaciones debajo del mínimo. No se ha validado ejecución Intel/High Sierra por simular parámetros en pruebas.

## Evidencia y validación
- 51/51 pruebas offline (`node --test tests/*.test.cjs`), 43 nuevas +8 existentes. Versiones/canales/3variantes, URLs, errores HTTP/JSON/tamaño/timeout, IPC/carreras/confirmación, rendererVM y contratos de empaquetado/estilos. Transporte y Electron están simulados en estas pruebas; módulos/renderer reales se ejecutan sin GUI.
- `node scripts/check.cjs` y `node --check public/updates.js`; no build ni Electron abierto.
- Manifiesto0.1.8 y BUILD_MATRIX contrastados como documentación histórica; artefactosNAS no releídos/reenviados ni nuevamente verificados. No se reabre K2 ni se afirma reparación de timecode, de la codificación o del campo.
- Consulta API Electron mediante Context7: no indexada43.7.7, servido43.8.13; confirma validación de senderFrame/mainFrame. No cambia runtime ni sustituye prueba sobre las versiones objetivo.
- No validación visual nativa, navegador real, descarga de un DMG real, API pública live, Gatekeeper, Intel ni High Sierra en este encargo. Es candidato local revisable, no aceptación de distribución.

## Plan de distribución (NO ejecutado)
1. Bender revisa candidato/commit/diff, cobertura y límites; sucesora existente `a79a8480-7ca9-40e5-acb9-b6349804a02b`, sin crear otra ficha aquí.
2. En fase autorizada, fijar versión nueva (propuesta0.1.9-beta.1; no reusar0.1.8). Preparar tres variantes con workflow de firma/notarización existente y salidas nuevas; conservar IDs/parciales e históricos. Sin cambios de dependencias por rutina.
3. Nombres ya producidos por `scripts/release-mac-signed.cjs`: `DoTwo-Compress-<version>-<modern-arm64|modern-x64|legacy-x64>.dmg`. Incluir checksums, notas, límites legacy y procedencia; verificación de payload/arquitecturas/macOS mínimo y aprobacionesApple antes de publicar.
4. Release nueva tag`v<version>`, prerelease=true para beta/RC. Contrastar todos los assets/descargas/sumas en draft antes de publicación autorizada. Mantener estable separado; no promover ni sustituir estable por beta.
5. Ensayo nativo en perfil aislado autorizado: estable, opt-in, cancelación/confirmación, offline/sin assets, descarga compatible e instalación MANUAL en equipo aprobado. CampoIntel/HighSierra/K2 sigue separado.

Rollback del código: revertir exclusivamente el commit candidato en una nueva orden autorizada; no resetear el common, borrar worktree ni manipular instaladores/históricos. Este encargo no modifica instalaciones humanas ni publica artefactos.
