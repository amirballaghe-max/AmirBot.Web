# GameHub Cloud

107 juegos integrados que se ejecutan en el navegador. El catálogo incluye Skyline Sprint, Serpiente, Orbit Rush, Buscaminas, Ajedrez, Neon Breaker, Sudoku y 100 minijuegos de ABA Games. React, TypeScript y Next.js sirven la interfaz y el contenido local. El diagnóstico de red se ejecuta en Node.js.

## Probar en tu equipo

1. Instala Node.js 24 LTS con npm. Descarga y descomprime el código, o clona la rama de GameHub con el comando siguiente.
2. En la carpeta que contiene `package.json`, instala las versiones del archivo de bloqueo.
3. Inicia el servidor. Abre http://localhost:3000 en tu navegador.

```bash
git clone --branch gamehub-cloud --single-branch https://github.com/amirballaghe-max/AmirBot.Web.git gamehub-cloud
cd gamehub-cloud
npm ci
npm run dev
```

Para comprobar tipos y ejecutar la versión de producción, usa otra terminal después de cerrar el servidor de desarrollo.

```bash
npm run build
npm run check
npm start
```

Next.js escucha en todas las interfaces y lee el puerto de la variable `PORT`. En producción, sirve la aplicación detrás de HTTPS. Render se encarga del certificado y redirige el acceso HTTP a HTTPS. Los mandos y WebRTC requieren un contexto seguro en los navegadores compatibles. Localhost sirve para desarrollo.

## Publicación gratuita en Render

1. Entra en [Render Dashboard](https://dashboard.render.com/) y selecciona el espacio donde alojar el proyecto.
2. Selecciona **New → Web Service**. Conecta GitHub y concede acceso al repositorio de la aplicación. También puedes usar la URL de un repositorio público.
3. Elige el repositorio y la rama **gamehub-cloud**. Si has creado tu propio repositorio, selecciona la rama que contiene este README. Deja **Root Directory** vacío.
4. Escoge **Node** como lenguaje y **Free** como plan de cómputo. Usa un nombre disponible y elige una región próxima a tus jugadores.
5. Introduce `npm ci --include=dev && npm run build` en **Build Command** y `npm start` en **Start Command**. El campo `engines.node` de package.json selecciona Node 24.
6. En las opciones avanzadas, configura **Health Check Path** con `/api/probe`. El proyecto funciona sin claves de API, base de datos ni disco persistente.
7. Pulsa **Deploy Web Service** y sigue los registros hasta el estado **Live**. Abre la dirección HTTPS asignada por Render. Visita `/api/probe` en esa misma dirección y verifica que devuelve `ok`.
8. Prueba **Jugar ahora**, **Neon Breaker**, un favorito y la pestaña **Conexión**. Para actualizar, sube los cambios a la rama del servicio. Con GitHub vinculado y el despliegue automático activo, Render publicará ese commit. Para un origen público por URL, usa **Manual Deploy → Deploy latest commit**.

El plan gratuito puede entrar en reposo tras 15 minutos sin tráfico. El primer acceso puede tardar alrededor de un minuto en reactivarlo. El ancho de banda y los minutos de compilación dependen de la cuota del espacio. Comprueba los límites en el panel antes de ampliar el uso. [Condiciones del plan gratuito](https://render.com/docs/free)

## Jugar y guardar favoritos

- Pulsa **Jugar ahora** o selecciona una carátula. Usa el corazón para guardar favoritos en el navegador. La tecla **/** enfoca el buscador. El filtro por género y el buscador afectan a la selección aleatoria. El orden **Recientes** muestra primero hasta ocho títulos abiertos en este dispositivo.
- **Skyline Sprint** se controla con las flechas, gestos en la pista, botones de pantalla o un mando estándar. Salta las vallas bajas, agáchate debajo de los pórticos y cambia de carril para evitar los vagones.
- **Serpiente** utiliza botones y flechas. **Buscaminas** tiene un selector para destapar o marcar y admite clic derecho para colocar banderas. **Sudoku** admite los números del tablero y el teclado. **Ajedrez** permite partidas entre dos personas en el mismo dispositivo.
- **Neon Breaker** admite ratón, pantalla táctil, teclado y mando. Mueve la pala para destruir los cuarenta bloques. **Orbit Rush** utiliza los mismos dispositivos para cambiar de carril y recoger aros.
- Los 100 minijuegos de ABA Games muestran instrucciones de control en español. Toca o pulsa dentro del juego para comenzar. Las pantallas originales pueden incluir mensajes breves en inglés. Cada juego tiene su propia lógica y se ejecuta en un marco de la misma web. Los controles varían según el título.
- Usa el botón de ampliar para entrar o salir de pantalla completa en navegadores compatibles.

## Guardado sin conexión

Abre la web en línea en HTTPS o localhost con la compilación de producción. En **Conexión**, espera a que **Juegos sin conexión** confirme que los archivos están guardados. Abre la misma dirección en el mismo navegador para jugar sin internet. Si borras el almacenamiento del sitio o el navegador libera la caché, tendrás que volver a cargar la página en línea. El modo privado puede limitar la persistencia.

La aplicación descarga las carátulas, los motores y los juegos desde su propio dominio. Los favoritos, los títulos recientes y los récords locales se guardan en localStorage. Cuando se publiquen cambios a archivos con nombre fijo en public/arcade o public/art, actualiza el nombre de caché en public/sw.js y limpia la versión anterior después de guardar la nueva.

## Diagnóstico

La latencia es la mediana de tres viajes de ida y vuelta hasta GameHub tras una petición inicial de calentamiento. La descarga estimada mide 256 KiB de datos no compresibles desde el servidor. La cabecera comprueba la conexión al cargar, al cambiar de red y una vez por minuto con la pestaña visible. Pulsa un botón del mando para activar su detección en navegadores compatibles.

## Servidores remotos autorizados

En **Conexión → Servidores autorizados → Añadir**, asigna un nombre y una URL HTTPS a un servidor propio o para el que tengas permiso. GameHub guarda los datos solo en tu navegador y permite eliminarlos. Introduce direcciones sin contraseñas, tokens, parámetros de consulta ni fragmentos.

**Cliente web interactivo.** Usa la dirección del cliente oficial de tu instalación remota. Se abre en una pestaña independiente, donde ese servicio gestiona la autenticación, el mando, el vídeo y el teclado. GameHub no reenvía tráfico a través de su backend.

**Vídeo WebRTC (WHEP).** Introduce el endpoint WHEP de un emisor autorizado, por ejemplo el endpoint HTTPS de lectura de un servidor MediaMTX configurado por su propietario. El reproductor negocia audio y vídeo de recepción mediante SDP. Deja los puertos multimedia accesibles según las reglas de tu instalación. Configura los candidatos ICE del servidor y una ruta de red compatible con ambos extremos.

El endpoint debe admitir POST con application/sdp, devolver la respuesta SDP y permitir CORS para el origen HTTPS de GameHub. Para liberar la sesión explícitamente, debe exponer la cabecera Location, devolver una URL de sesión del mismo origen que el endpoint y permitir DELETE. La conexión se inicia al pulsar **Ver vídeo**. El reproductor arranca silenciado y dispone de controles de volumen. El modo WHEP se limita a la recepción multimedia. Para una partida interactiva remota, elige el cliente web de tu servidor. Los endpoints que requieren cabeceras Bearer personalizadas, TURN autenticado del lado del cliente o intercambio ICE posterior a la oferta necesitan integración adicional.

El receptor consulta las estadísticas WebRTC durante la reproducción y ajusta jitterBufferTarget cuando está disponible. Con más pérdida o variación de retardo, aumenta el búfer para reducir cortes. En navegadores sin esa API se utiliza el ajuste nativo.

## Archivos principales

| Ruta | Función |
| --- | --- |
| app/page.tsx, app/layout.tsx, app/style.css | Página inicial, fuentes locales y diseño adaptable |
| components/Hub.tsx | Catálogo, carrusel, filtros, favoritos y fichas |
| components/Connection.tsx | Pruebas desde el navegador y estado de los servicios |
| components/Remote.tsx | Configuración local de servidores y recepción WHEP |
| components/Arcade.tsx, components/Orbit.tsx, components/Skyline.tsx | Juegos Canvas y controles |
| components/Classics.tsx | Serpiente, Sudoku, Buscaminas y Ajedrez |
| public/sw.js | Acceso sin conexión a los juegos propios |
| lib/catalog.ts | Catálogo de juegos integrados |
| app/api/probe/route.ts | Salud, latencia y descarga de prueba |
| lib/mini.json, public/arcade | Fichas y motores de los 100 minijuegos |
| public/art | Ilustraciones y capturas del catálogo |

## Créditos

Los 100 minijuegos están adaptados de [crisp-game-lib-games](https://github.com/abagames/crisp-game-lib-games/tree/cfb39d2f988feb5918eb83697145b5a35adabf58) de ABA Games bajo licencia MIT. Se agrupan en public/arcade/games.js con una función por título. El reproductor utiliza crisp-game-lib 1.0.2 con Canvas y efectos de sonido locales. Las capturas proceden de partidas de estos juegos. Las ilustraciones de las siete primeras carátulas se generaron para GameHub. Las reglas del ajedrez utilizan chess.js. Los avisos de licencia se incluyen en public/arcade y se enlazan desde public/credits.html.
