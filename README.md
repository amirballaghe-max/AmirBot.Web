# IA99 Pro · Beta pública
Asistente independiente inspirado en interfaces conversacionales. No es ChatGPT Pro.
- Render Free y Groq con la clave existente del plan gratuito. Sin nuevos servicios ni contratación. Las cuotas se comparten con AmirBot-V2.
- GPT-OSS 120B (automático, razonamiento y Pro de esfuerzo alto); GPT-OSS 20B (rápido); Qwen 3.8 27B (visión, si el proveedor autoriza el modelo); Whisper Large V3 Turbo (transcripción de archivos de audio).
- Búsqueda web e investigación mediante browser_search; Python aislado en Groq mediante code_interpreter; ambos dependen de la disponibilidad y cuota del proveedor. IA99 no ejecuta código Python generado en su servidor.
- Documentos PDF, DOCX, XLSX, PPTX, CSV y texto; exportaciones; estadísticas acotadas; gráficos SVG con datos introducidos; ilustraciones vectoriales generadas por el modelo con vista previa restringida.
- Si el proveedor rechaza una imagen, IA99 devuelve solamente dimensiones, colores predominantes y luminosidad calculados localmente. No es reconocimiento de objetos ni OCR.
- Captura de pantalla individual con permiso explícito del navegador; dictado y lectura en voz alta según navegador. No ofrece voz en tiempo real ni control remoto.
- Vista previa HTML/CSS aislada sin JavaScript ni carga de recursos externos; descarga de HTML. Exportación .ics de eventos a calendario (sin ejecución ni notificaciones de fondo).
- Historial, preferencias, memoria revisada por el usuario, proyectos y copias de seguridad locales. Cuentas SQLite de prueba sin correo verificado ni recuperación; pueden perderse al reiniciar Render Free. No usar información confidencial ni contraseñas reutilizadas. El historial local puede permanecer en el dispositivo.
- Mensajes, imágenes y audios enviados a Groq; las búsquedas pueden utilizar proveedores de búsqueda. No hay generación fotográfica o de vídeo, sincronización entre dispositivos, agentes que ejecuten acciones externas ni integraciones personales.
- No hay equivalencia de capacidades o cuotas con ChatGPT Pro.
## Despliegue
Inicio: `uvicorn app:app --host 0.0.0.0 --port $PORT`. Mantener GROQ_API_KEY privada en Render. ALLOW_SIGNUPS=1 habilita registro beta. ENABLE_WEB_SEARCH=1 y ENABLE_CODE_TOOL=1 habilitan herramientas; DAILY_LIMIT conserva el límite del servidor. IA99_PRO_SELFTEST=1 ejecuta un conjunto temporal de pruebas sintéticas en Render el 8 de diciembre de 2026; desactivarlo después de la verificación. ADMIN_EMAIL y ADMIN_PASSWORD opcionales. SEO: /robots.txt y /sitemap.xml. Nunca publicar credenciales.

## Estudio, programación y emprendimiento
IA99 incorpora una configuración original de respuestas adaptadas al nivel y objetivo del usuario (behavior.py), selección automática de modos, cuestionarios autocorregibles, tarjetas de estudio, fórmulas MathML sencillas, diagramas SVG integrados y copia de código. Los cuestionarios se corrigen localmente en el navegador; sus respuestas no se sincronizan. No reproduce instrucciones privadas ni modelos exclusivos de ChatGPT. La generación visual es vectorial, no fotográfica. IA99_PRO_SELFTEST=studio habilita las pruebas temporales de esta actualización el 8 de diciembre de 2026.
