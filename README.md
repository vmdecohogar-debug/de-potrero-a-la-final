# Tactix11

(Antes "Del potrero a la final".)

Juego de trivia de fútbol. Sos un pibe que arranca en el potrero y, respondiendo preguntas, llega a la final del mundo.
Primera versión: Zona 1 (el potrero), modo Local de Argentina y desafío diario. Android, iPhone y web.

## Cómo está armado (esqueleto)

El motor del juego no sabe nada de la temática. Todo el contenido vive en `www/data/`:

| Archivo | Qué define |
| --- | --- |
| `www/data/theme.json` | Zonas, cantidad de niveles, ruta de pases por tiempo, rivales, colores de camisetas, tiempo por pregunta, pausa tras la animación, frecuencia de intersticiales |
| `www/data/questions/general.es.json` | Preguntas generales en español |
| `www/data/questions/local.AR.es.json` | Preguntas locales de Argentina |

Cada pregunta: `{"q": "texto", "o": ["correcta", "otra", "otra", "otra"], "c": 0, "t": "tema"}`. `c` es el índice de la correcta; el juego mezcla las opciones solo.

Para cambiar de temática o sumar un país, se agregan o editan estos JSON. El código (`www/js/game.js`) no se toca.

## Código

- `www/index.html`, `www/css/`, `www/fonts/`: pantalla y estilos (fuentes incluidas, funciona sin internet).
- `www/js/game.js`: motor (mapa de pases, partido, animaciones, estrellas, vidas, córner, racha diaria, estilos de personaje).
- `www/js/ads.js`: AdMob en el celular; en la web muestra anuncios simulados.
- `android/`: proyecto Android generado por Capacitor.
- `ios/`: proyecto de iPhone generado por Capacitor (Xcode, paquetes Swift).

## Probar

- **Android:** cada cambio en `main` compila un APK en GitHub (pestaña Actions, artefacto `de-potrero-a-la-final-apk`). Descargarlo en el celular e instalarlo (hay que permitir "instalar apps desconocidas").
- **iPhone:** GitHub compila la app en una Mac (pestaña Actions, "Compilar iPhone"). Sin cuenta de Apple solo comprueba que compila. Con los secretos de abajo, la firma y la sube a TestFlight, y se instala desde la app TestFlight del iPhone.
- **Web:** `npm run serve` y abrir http://localhost:8080, o descargar el artefacto `de-potrero-a-la-final-web`.

## Antes de publicar en Google Play

- [ ] Reemplazar los IDs de prueba de AdMob (`www/js/ads.js` y `android/app/src/main/AndroidManifest.xml`) por los reales y poner `TESTING=false`.
- [ ] Configurar el mensaje de consentimiento (Europa y Reino Unido) en AdMob, sección Privacidad y mensajes.
- [ ] Política de privacidad publicada (Tiiny Host) y formulario de Seguridad de los datos.
- [ ] Ícono, pantalla de inicio y firma de la versión release.
- [ ] Ilustraciones finales en estilo animé shonen.

## Chat de duelos y denuncias

- **Chat:** en Desafíos, cada duelo por turnos con un amigo tiene un botón 💬. Respeta el ajuste de chat del Perfil (libre, solo frases o apagado; los menores solo frases). El texto se filtra (malas palabras en es/en/de/fr/it/pt, enlaces, correos y teléfonos) al mandar y al mostrar. Los mensajes viven en `duels/{id}/chat` y solo los escriben los dos jugadores si son amigos.
- **Denuncias:** ⚑ al lado de cada mensaje del rival, y "Denunciar una respuesta incorrecta" al final de cada partida. Se guardan en la colección `reports` (una por persona y por pregunta o mensaje).
- **Revisarlas:** en la consola de Firebase (Firestore → `reports`) o en la app: tocar 5 veces la tarjeta "Tu ID" en Desafíos. La primera vez muestra el ID del teléfono; hay que crear en Firestore la colección `admins` con un documento cuyo ID sea ese. Desde ahí se marcan como resueltas o descartadas.
- La notificación de mensajes nuevos es la función `avisarChat` (`functions/index.js`); se sube con `firebase deploy --only functions`.

## iPhone: secretos de GitHub para TestFlight

Se cargan en Settings → Secrets and variables → Actions del repositorio.

| Secreto | Qué es |
| --- | --- |
| `APPLE_TEAM_ID` | Team ID de 10 letras de la cuenta de Apple Developer (Membership details) |
| `APP_STORE_CONNECT_KEY_ID` | Key ID de la clave de la API de App Store Connect (rol Admin) |
| `APP_STORE_CONNECT_ISSUER_ID` | Issuer ID que aparece arriba de la lista de claves |
| `APP_STORE_CONNECT_KEY` | Contenido completo del archivo `AuthKey_XXXX.p8` |
| `GOOGLE_SERVICE_INFO_PLIST` | Contenido completo de `GoogleService-Info.plist` (app de iOS en Firebase) |

Antes de publicar en el App Store: reemplazar el ID de prueba de AdMob en `ios/App/App/Info.plist` y los IDs de anuncios de iOS en `www/js/ads.js`.
