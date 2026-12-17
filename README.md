# GameHub Cloud

Biblioteca de juegos de navegador y videojuegos en la nube, en español. Incluye catorce fichas con carátulas, búsqueda por nombre, género o proveedor, filtros, orden alfabético y favoritos locales. La aplicación está construida con React, Next.js y TypeScript. Las rutas de diagnóstico se ejecutan en Node.js.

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
8. Prueba **HTML5 → Neon Breaker**, un favorito y la pestaña **Conexión**. Para actualizar, sube los cambios a la rama del servicio. Con GitHub vinculado y el despliegue automático activo, Render publicará ese commit. Para un origen público por URL, usa **Manual Deploy → Deploy latest commit**.

El plan gratuito puede entrar en reposo tras 15 minutos sin tráfico. El primer acceso puede tardar alrededor de un minuto en reactivarlo. El ancho de banda y los minutos de compilación dependen de la cuota del espacio. Comprueba los límites en el panel antes de ampliar el uso. [Condiciones del plan gratuito](https://render.com/docs/free)

## Jugar y guardar favoritos

- **Xbox Cloud Gaming y GeForce NOW** abren la ficha del juego en el proveedor. En GeForce NOW, selecciona la tienda donde tengas la licencia si procede.
- **Poki y CrazyGames** abren el juego en su sitio oficial. **Roblox** abre la experiencia oficial Brookhaven RP. Roblox puede solicitar la aplicación instalada en el dispositivo.
- **Fortnite** está disponible desde la biblioteca y el carrusel. Abre Xbox Cloud Gaming con tu cuenta de Microsoft o usa el acceso oficial a GeForce NOW desde la ficha. Cada conexión requiere que la red, la cuenta y la región permitan ese servicio.
- **Jugar aquí** filtra los juegos integrados. Abre la web HTTPS en línea una vez y espera a que se indique **Disponibles sin conexión**. El navegador guarda los archivos públicos necesarios mediante un service worker. Si pierdes la conexión, vuelve a la dirección inicial en el mismo navegador y elige uno de estos juegos. Borrar los datos del sitio o perder la caché requiere una nueva visita en línea. El modo sin conexión se activa en la compilación de producción.
- **Orbit Rush** es un juego HTML5 de carreras. Cambia de carril con las flechas, el dedo, el ratón o el mando para evitar barreras y recoger aros. El récord se guarda en el navegador.
- **Neon Breaker** es un juego HTML5 de habilidad. Mueve la pala con las flechas, A/D, ratón, dedo, cruceta o joystick. Pulsa espacio o A en un mando estándar para empezar, pausar o continuar. Rompe los cuarenta bloques antes de perder tres vidas.
- El corazón de cada ficha se guarda en localStorage de ese navegador. La tecla **/** enfoca el buscador. El icono de expansión de la cabecera activa la pantalla completa cuando el navegador la permite.
- Los proveedores gestionan la autenticación, las licencias, las regiones, las colas, los anuncios propios y la calidad de sus transmisiones. GameHub no solicita contraseñas externas ni añade publicidad.

## Interpretar los diagnósticos

La cabecera prueba la conexión con GameHub al cargar la página, volver a la pestaña, cambiar la conexión o transcurrir un minuto con la página visible. Las fichas comprueban si el navegador puede alcanzar el portal. Desde **Conexión**, la prueba se ejecuta al entrar y se puede repetir manualmente.

- **Latencia** muestra la mediana de tres viajes de ida y vuelta por HTTPS hasta GameHub tras una petición de calentamiento. Incluye el tiempo de respuesta del servidor.
- **Descarga estimada** mide una transferencia de 256 KiB no compresibles, sin caché. Los resultados incluyen la latencia HTTP y pueden diferir de una prueba sostenida o de las mediciones del proveedor de juego.
- **Disponibilidad** combina una solicitud del backend a una lista fija de portales con una petición del navegador sin credenciales. El backend reutiliza su comprobación durante dos minutos. Una respuesta opaca del navegador solo indica que hubo respuesta. Las protecciones del sitio, el aislamiento de origen y los permisos de red pueden producir **Sin confirmar**.
- Ante un fallo, abre la plataforma oficial, consulta su estado y comprueba los permisos con quien administra la red. Una prueba web no puede identificar con certeza la causa de cada restricción. Un portal accesible tampoco garantiza que haya una sesión de juego disponible.
- La detección de mando utiliza la Gamepad API. Conecta el mando y pulsa uno de sus botones para que el navegador lo exponga.

## Servidores remotos autorizados

En **Conexión → Servidores autorizados → Añadir**, asigna un nombre y una URL HTTPS a un servidor propio o para el que tengas permiso. GameHub guarda los datos solo en tu navegador y permite eliminarlos. Introduce direcciones sin contraseñas, tokens, parámetros de consulta ni fragmentos.

**Cliente web interactivo.** Usa la dirección del cliente oficial de tu instalación remota. Se abre en una pestaña independiente, donde ese servicio gestiona la autenticación, el mando, el vídeo y el teclado. GameHub no reenvía tráfico a través de su backend.

**Vídeo WebRTC (WHEP).** Introduce el endpoint WHEP de un emisor autorizado, por ejemplo el endpoint HTTPS de lectura de un servidor MediaMTX configurado por su propietario. El reproductor negocia audio y vídeo de recepción mediante SDP. Deja los puertos multimedia accesibles según las reglas de tu instalación. Configura los candidatos ICE del servidor y una ruta de red compatible con ambos extremos.

El endpoint debe admitir POST con application/sdp, devolver la respuesta SDP y permitir CORS para el origen HTTPS de GameHub. Para liberar la sesión explícitamente, debe exponer la cabecera Location, devolver una URL de sesión del mismo origen que el endpoint y permitir DELETE. La conexión se inicia al pulsar **Ver vídeo**. El reproductor arranca silenciado y dispone de controles de volumen. El modo WHEP se limita a la recepción multimedia. Para una partida interactiva remota, elige el cliente web de tu servidor. Los endpoints que requieren cabeceras Bearer personalizadas, TURN autenticado del lado del cliente o intercambio ICE posterior a la oferta necesitan integración adicional.

El receptor consulta las estadísticas WebRTC durante la reproducción y ajusta jitterBufferTarget cuando está disponible. Con más pérdida o variación de retardo, aumenta el búfer para reducir cortes. En navegadores sin esa API se utiliza el ajuste nativo. Las transmisiones de Xbox y NVIDIA se ajustan desde su reproductor oficial.

## Archivos principales

| Ruta | Función |
| --- | --- |
| app/page.tsx, app/layout.tsx, app/style.css | Página inicial, fuentes locales y diseño adaptable |
| components/Hub.tsx | Catálogo, carrusel, filtros, favoritos y fichas |
| components/Connection.tsx | Pruebas desde el navegador y estado de los servicios |
| components/Remote.tsx | Configuración local de servidores y recepción WHEP |
| components/Arcade.tsx, components/Orbit.tsx | Juegos Canvas y controles |
| public/sw.js | Acceso sin conexión a los juegos propios |
| lib/catalog.ts | Proveedores permitidos, juegos y enlaces oficiales |
| app/api/probe/route.ts | Salud, latencia y descarga de prueba |
| app/api/services/route.ts | Comprobación de los portales desde Node.js |
| public/art, public/brands | Carátulas y marcas del catálogo |

Las carátulas comerciales proceden del catálogo de Steam, Microsoft y de las fichas oficiales de Poki, CrazyGames y Roblox. Los títulos, marcas y gráficos comerciales pertenecen a sus titulares. Las carátulas de Neon Breaker y Orbit Rush proceden de los juegos incluidos. Los iconos de plataformas disponibles en Simple Icons y los iconos de interfaz de Lucide se distribuyen con sus respectivas licencias. Las fuentes Barlow y Barlow Condensed se sirven desde las dependencias de Fontsource.
