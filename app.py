import os, secrets, sqlite3, time, threading, re, hashlib, json
from collections import defaultdict, deque
from contextlib import contextmanager, asynccontextmanager
import asyncio, logging, base64, io
from pathlib import Path
from urllib.parse import urlsplit
from xml.sax.saxutils import escape as xml_escape
from starlette.applications import Starlette
from starlette.responses import JSONResponse, StreamingResponse, Response
from starlette.requests import Request
from starlette.middleware.sessions import SessionMiddleware
from starlette.staticfiles import StaticFiles
from starlette.templating import Jinja2Templates
from starlette.concurrency import run_in_threadpool
import requests
from tools import extract, make_artifact
from behavior import build_system, choose_mode
from media_tools import make_video, validate_story

ROOT=Path(__file__).resolve().parent
def generate_password_hash(password):
    salt=secrets.token_bytes(16)
    digest=hashlib.pbkdf2_hmac('sha256',password.encode(),salt,600000)
    return 'pbkdf2:sha256:600000$'+salt.hex()+'$'+digest.hex()
def check_password_hash(stored,password):
    try:
        method,salt,digest=stored.split('$')
        return method=='pbkdf2:sha256:600000' and secrets.compare_digest(hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(salt),600000).hex(),digest)
    except (ValueError,TypeError):return False
def jsonify(**kwargs):return JSONResponse(kwargs)
async def json_body(request):
    try:
        result=await request.json()
        return result if isinstance(result,dict) else {}
    except (ValueError,TypeError):return {}
async def deployment_smoke_test():
    # Run only when the owner explicitly enables this temporary deployment check.
    if not os.getenv('RENDER') or not os.getenv('GROQ_API_KEY') or os.getenv('IA99_PRO_SELFTEST') not in ('1','audio','studio','media') or time.gmtime()[:3] != (2026,12,8):
        return
    log=logging.getLogger('uvicorn.error')
    email='ia99-pro-test-'+secrets.token_hex(8)+'@example.invalid'
    password=secrets.token_urlsafe(24)
    checks=[]
    def record(label,ok,detail=''):
        checks.append(bool(ok))
        log.info('IA99 PRO CHECK: %s %s %s','PASS' if ok else 'FAIL',label,detail)
    try:
        import httpx
        transport=httpx.ASGITransport(app=app,client=('127.0.0.1',49153))
        async with httpx.AsyncClient(transport=transport,base_url='https://ia99.onrender.com',timeout=120) as client:
            async def csrf():
                page=await client.get('/')
                page.raise_for_status()
                match=re.search(r'const CFG=\{csrf:(".*?")',page.text)
                if not match:raise RuntimeError('missing csrf')
                return json.loads(match.group(1)),page.text
            token,page=await csrf()
            record('public-page', 'IA99' in page and 'lang="es"' in page and "||'light'" in page)
            bad=await client.post('/api/chat',json={'messages':[]})
            record('csrf-protection',bad.status_code==403)
            unauth=await client.post('/api/chat',json={'messages':[]},headers={'X-CSRF-Token':token})
            record('authentication-required',unauth.status_code==401)
            reg=await client.post('/api/account',json={'action':'register','email':email,'password':password},headers={'X-CSRF-Token':token})
            record('register',reg.status_code==200,'HTTP '+str(reg.status_code))
            if reg.status_code!=200:return
            token,page=await csrf()
            record('pro-interface',all(x in page for x in ('IA99 Pro','toolbox','chartbox','previewbox','taskbox','audiofile')))
            async def api(path,data=None,files=None):
                args={'headers':{'X-CSRF-Token':token}}
                if files is not None:args['files']=files
                else:args['json']=data
                return await client.post(path,**args)
            if os.getenv('IA99_PRO_SELFTEST')=='audio':
                sample=ROOT/'tests'/'synthetic-hola-mundo.b64'
                rr=await api('/api/transcribe',files={'file':('hola.mp3',base64.b64decode(sample.read_text().strip(),validate=True),'audio/mpeg')})
                record('audio-transcription',rr.status_code==200 and 'hola' in rr.json().get('text','').lower() and 'mundo' in rr.json().get('text','').lower(),'HTTP '+str(rr.status_code))
                return
            async def check_chat(label,mode,question,verify,extra=None):
                try:
                    r=await api('/api/chat',{'mode':mode,'messages':[{'role':'user','content':question}],**(extra or {})})
                    if r.status_code!=200:record(label,False,'HTTP '+str(r.status_code));return
                    events=[json.loads(line[6:]) for line in r.text.splitlines() if line.startswith('data: ')]
                    answer=''.join(x.get('text','') for x in events)
                    done=any(x.get('done') is True for x in events)
                    record(label,done and not any('error' in x for x in events) and verify(answer,events))
                except Exception as e:record(label,False,type(e).__name__)
            if os.getenv('IA99_PRO_SELFTEST')=='media':
                import shutil
                record('ffmpeg',bool(shutil.which('ffmpeg')))
                record('media-interface','ia99-video' in page and 'imageeditor' in page)
                def valid_video(a,e):
                    try:
                        m=re.search(r'\x60{3}ia99-video\s*([\s\S]*?)\x60{3}',a)
                        title,scenes=validate_story(json.loads(m.group(1)))
                        return len(scenes)>=2
                    except Exception:return False
                await check_chat('video-script','video','Crea un vídeo educativo de dos escenas sobre la fotosíntesis, en formato ia99-video.',valid_video)
                story={'title':'Prueba de vídeo','scenes':[{'heading':'Entrada','text':'La luz llega a la planta.','seconds':3,'icon':'sun'},{'heading':'Salida','text':'La planta produce energía química.','seconds':3,'icon':'plant'}]}
                result=await api('/api/video',story)
                record('real-mp4',result.status_code==200 and result.content[4:8]==b'ftyp' and len(result.content)>1000,'HTTP '+str(result.status_code))
                await check_chat('inline-schema','auto','Crea un esquema SVG de dos cajas conectadas llamadas Inicio y Fin.',lambda a,e:'<svg' in a and 'Inicio' in a and 'Fin' in a)
                return
            if os.getenv('IA99_PRO_SELFTEST')=='studio':
                record('intent-routing',choose_mode('auto','haz un plan de negocio')=='negocio' and choose_mode('auto','crea un test interactivo')=='quiz' and choose_mode('auto','explicame una ecuación')=='estudio' and choose_mode('auto','escribe código Python')=='codigo')
                record('studio-interface',all(x in page for x in ('value="quiz"','value="negocio"','quiz-card','flashcard-widget')))
                def quiz_valid(a,e):
                    try:
                        m=re.search(r'\x60{3}ia99-quiz\s*([\s\S]*?)\x60{3}',a)
                        questions=json.loads(m.group(1))['questions']
                        return len(questions)==2 and all(len(q['options'])>=2 and isinstance(q['correct'],int) and 0<=q['correct']<len(q['options']) for q in questions)
                    except Exception:return False
                await check_chat('education','estudio','Para un alumno de ESO explica en español cómo resolver 2x + 3 = 11. Incluye pasos y una comprobación.',lambda a,e:bool(re.search(r'x\s*=\s*4',a)) and 'comprob' in a.lower())
                await check_chat('interactive-quiz','quiz','Crea exactamente dos preguntas interactivas de opción múltiple sobre las tablas de multiplicar, en formato ia99-quiz.',quiz_valid)
                await check_chat('business','negocio','Un producto cuesta 4 euros y se vende por 10. Gastos fijos de 60 euros. Calcula el margen unitario y punto de equilibrio, explica los pasos.',lambda a,e:bool(re.search(r'\b6\b',a)) and bool(re.search(r'\b10\b',a)))
                await check_chat('programming','codigo','Escribe una función Python llamada sumar que reciba a y b y devuelva su suma, con un ejemplo.',lambda a,e:'def sumar(' in a and 'return' in a)
                await check_chat('educational-vector','estudio','Dibuja un esquema SVG de dos cajas conectadas: Entrada y Salida. Incluye las dos etiquetas.',lambda a,e:'<svg' in a and 'Entrada' in a and 'Salida' in a)
                return
            await check_chat('chat-auto','auto','Responde únicamente con el número: ¿cuánto es 2 + 2?',lambda a,e:bool(re.search(r'\b4\b',a)))
            await check_chat('reasoning-pro','pro','Responde únicamente con el número: ¿cuánto es 6 por 7?',lambda a,e:bool(re.search(r'\b42\b',a)))
            if os.getenv('ENABLE_WEB_SEARCH')=='1':
                await check_chat('browser-search','research','Busca en Internet la página oficial de Python (python.org) y devuelve su enlace y el nombre del lenguaje.',lambda a,e:'python' in a.lower() and any('Búsqueda web' in x.get('tools',[]) for x in e))
            if os.getenv('ENABLE_CODE_TOOL')=='1':
                await check_chat('python-sandbox','python','Ejecuta Python para calcular 12345*6789. Devuelve el número sin separadores.',lambda a,e:'83810205' in re.sub(r'[.,\s]','',a) and any('Python' in x.get('tools',[]) for x in e))
            from PIL import Image
            img=io.BytesIO();Image.new('RGB',(64,64),(255,0,0)).save(img,format='PNG')
            test_image='data:image/png;base64,'+base64.b64encode(img.getvalue()).decode()
            record('local-image-statistics','rojo (100%)' in image_basic(test_image))
            await check_chat('image-response','auto','¿Cuál es el color predominante? Responde en español con una palabra.',lambda a,e:'rojo' in a.lower(),{'image':test_image})
            await check_chat('vector-generation','diagram','Crea un SVG sencillo con un círculo azul sobre fondo blanco, en un bloque de código.',lambda a,e:'<svg' in a and '<circle' in a)
            for fmt,signature in [('pdf',b'%PDF'),('docx',b'PK'),('xlsx',b'PK'),('pptx',b'PK'),('txt',b'IA99'),('md',b'IA99')]:
                try:
                    r=await api('/api/export',{'format':fmt,'title':'Prueba IA99','text':'IA99 prueba\n\n# Datos\nValor de prueba: 42'})
                    ok=r.status_code==200 and r.content.startswith(signature)
                    record('export-'+fmt,ok,'HTTP '+str(r.status_code))
                    if ok and fmt in ('pdf','docx','xlsx','pptx'):
                        rr=await api('/api/file',files={'file':('prueba.'+fmt,r.content)})
                        record('read-'+fmt,rr.status_code==200 and 'IA99' in rr.json().get('text',''))
                except Exception as e:record('file-'+fmt,False,type(e).__name__)
            r=await api('/api/file',files={'file':('test.csv',b'Item,Valor\nA,10\nB,20\n')})
            record('csv-statistics',r.status_code==200 and 'media=15' in r.json().get('text',''))
            r=await api('/api/transcribe',files={'file':('test.txt',b'invalid')})
            record('audio-validation',r.status_code==400)
            sample=ROOT/'tests'/'synthetic-hola-mundo.b64'
            if sample.exists():
                try:
                    rr=await api('/api/transcribe',files={'file':('hola.mp3',base64.b64decode(sample.read_text().strip(),validate=True),'audio/mpeg')})
                    record('audio-transcription',rr.status_code==200 and 'hola' in rr.json().get('text','').lower() and 'mundo' in rr.json().get('text','').lower(),'HTTP '+str(rr.status_code))
                except Exception as e:record('audio-transcription',False,type(e).__name__)
            r=await api('/api/account',{'action':'logout'})
            token,_=await csrf()
            r=await api('/api/account',{'action':'login','email':email,'password':password})
            record('login',r.status_code==200)
            token,_=await csrf()
            r=await api('/api/account',{'action':'delete_account','password':password})
            record('delete-test-account',r.status_code==200)
    except Exception as exc:
        record('suite',False,type(exc).__name__)
    finally:
        try:
            with db() as c:c.execute('DELETE FROM users WHERE name=?',(email,))
        except Exception:log.warning('IA99 PRO CHECK: test account cleanup failed.')
        log.info('IA99 PRO CHECK: SUMMARY %s/%s passed',sum(checks),len(checks))
@asynccontextmanager
async def lifespan(application):
    task=asyncio.create_task(deployment_smoke_test())
    try:yield
    finally:
        if not task.done():
            task.cancel()
            try:await task
            except asyncio.CancelledError:pass
app=Starlette(lifespan=lifespan)
templates=Jinja2Templates(directory=str(ROOT/'templates'))
app.mount('/static',StaticFiles(directory=str(ROOT/'static')),name='static')
DB=os.getenv('DATABASE_PATH','ia99.db')
MODES={
 'rapido':('openai/gpt-oss-20b','Responde con claridad y concisión.'),
 'auto':('openai/gpt-oss-120b','Adapta la profundidad al problema. Resuelve la petición completa y ajusta la extensión a lo que necesita el usuario.'),
 'estudio':('openai/gpt-oss-120b','Tutor educativo, explica con ejemplos y adapta el nivel.'),
 'quiz':('openai/gpt-oss-120b','Ejercicios y práctica interactiva.'),
 'video':('openai/gpt-oss-120b','Produce un guion ia99-video en JSON para crear un vídeo ilustrado MP4. Respeta las restricciones del formato. No afirmes que el archivo ya está renderizado.'),
 'negocio':('openai/gpt-oss-120b','Asesor de proyectos y emprendimiento, con planes realistas y cálculos.'),
 'codigo':('openai/gpt-oss-120b','Ayuda a programar con código seguro y explicaciones.'),
 'avanzado':('openai/gpt-oss-120b','Analiza cuidadosamente y explica tu conclusión.'),
 'pro':('openai/gpt-oss-120b','Resuelve con máxima precisión, verifica los pasos y entrega el resultado completo.'),
 'python':('openai/gpt-oss-120b','Usa el intérprete Python remoto para resolver el problema y explica el resultado. No afirmes haber ejecutado código si la herramienta no se ejecutó.'),
 'creativo':('openai/gpt-oss-20b','Ofrece ideas originales y escritura creativa.'),
 'diagram':('openai/gpt-oss-120b','Crea una ilustración vectorial o un diagrama mediante código SVG autocontenido en un único bloque Markdown svg. Usa viewBox, rect, circle, ellipse, path, line, polyline, polygon y text. Solo colores sólidos y atributos SVG simples; sin scripts, enlaces, imágenes externas, CSS ni elementos interactivos. Ofrece un dibujo coherente, legible y original. No afirmes que es una fotografía.'),
 'research':('openai/gpt-oss-20b','Investiga con herramientas disponibles y cita fuentes verificables; no inventes enlaces.'),
 'deep':('openai/gpt-oss-120b','Realiza una investigación estructurada, contrasta fuentes, indica límites y aporta enlaces verificables.'),
 'data':('openai/gpt-oss-120b','Analiza datos, explica cálculos y presenta resultados con claridad.'),
 'document':('openai/gpt-oss-120b','Crea documentos estructurados y completos, listos para exportación. Usa encabezados Markdown y tablas cuando sea apropiado.')}
lock=threading.Lock(); hits=defaultdict(deque); global_hits=deque(); stats={'requests':0,'success':0}
@contextmanager
def db():
    c=sqlite3.connect(DB,timeout=10); c.row_factory=sqlite3.Row
    try:
        with c: yield c
    finally: c.close()
with db() as c:
    c.execute('CREATE TABLE IF NOT EXISTS users (name TEXT PRIMARY KEY, password TEXT NOT NULL)')
def limited(key,cap,window):
    with lock:
        q=hits[key]; now=time.monotonic()
        while q and now-q[0]>=window:q.popleft()
        if len(q)>=cap:return True
        q.append(now); return False
def fail(msg,code=400):return JSONResponse({'error':msg},status_code=code)
@app.middleware('http')
async def guard(request,call_next):
    if request.method=='POST':
        token=request.session.get('csrf')
        if not token or not secrets.compare_digest(request.headers.get('X-CSRF-Token',''),token):
            return fail('Actualiza la página e inténtalo de nuevo.',403)
        try:size=int(request.headers.get('content-length','0'))
        except ValueError:return fail('Tamaño no válido.')
        if size>7_000_000:return fail('Petición demasiado grande.',413)
        if request.headers.get('transfer-encoding'):return fail('Envío sin tamaño declarado no admitido.',411)
    r=await call_next(request)
    r.headers['X-Content-Type-Options']='nosniff'
    r.headers['X-Frame-Options']='DENY'
    r.headers['Referrer-Policy']='no-referrer'
    r.headers['Cache-Control']='no-store'
    return r
app.add_middleware(SessionMiddleware,secret_key=os.getenv('SECRET_KEY') or secrets.token_hex(32),https_only=bool(os.getenv('RENDER')),same_site='lax')
def public_url():
    value=os.getenv('PUBLIC_BASE_URL') or os.getenv('RENDER_EXTERNAL_URL') or ''
    u=urlsplit(value)
    if u.scheme=='https' and u.hostname and not u.username and not u.password and not u.query and not u.fragment and u.path in ('','/'):
        return value.rstrip('/')
    return ''
@app.route('/robots.txt')
async def robots(request):
    base=public_url()
    body='User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /health\n'
    if base:body+='Sitemap: '+base+'/sitemap.xml\n'
    return Response(body,media_type='text/plain')
@app.route('/sitemap.xml')
async def sitemap(request):
    base=public_url()
    if not base:return Response('Configura PUBLIC_BASE_URL o RENDER_EXTERNAL_URL.',status_code=503,media_type='text/plain')
    return Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+xml_escape(base+'/')+'</loc></url></urlset>',media_type='application/xml')
def authenticated(request):
    name=request.session.get('user')
    if not name:return False
    if request.session.get('admin'):return bool(os.getenv('ADMIN_PASSWORD')) and name==os.getenv('ADMIN_EMAIL','').strip().lower()
    with db() as c:return c.execute('SELECT 1 FROM users WHERE name=?',(name,)).fetchone() is not None
@app.route('/')
async def index(request):
    session=request.session
    if session.get('user') and not authenticated(request):session.clear()
    session.setdefault('csrf',secrets.token_urlsafe(24))
    return templates.TemplateResponse(request,'index.html',{'public_url':public_url(),'google_verification':os.getenv('GOOGLE_SITE_VERIFICATION',''),'csrf':session['csrf'],'user':session.get('user',''),'admin':bool(session.get('admin')),'ready':bool(os.getenv('GROQ_API_KEY')),'web_ready':os.getenv('ENABLE_WEB_SEARCH')=='1','code_ready':os.getenv('ENABLE_CODE_TOOL')=='1'})
@app.route('/health')
async def health(request):return jsonify(status='ok')
@app.route('/api/account',methods=['POST'])
async def account(request):
    session=request.session
    ip=request.client.host if request.client else 'unknown'
    if limited('auth:'+ip,15,600):return fail('Demasiados intentos. Prueba más tarde.',429)
    d=await json_body(request); action=d.get('action')
    if action=='logout':
        session.clear(); return jsonify(ok=True)
    if action in ('change_password','delete_account'):
        name=session.get('user',''); password=str(d.get('password',''))
        if not name or session.get('admin'):return fail('Acceso restringido.',403)
        with db() as c:
            u=c.execute('SELECT password FROM users WHERE name=?',(name,)).fetchone()
            if not u or not await run_in_threadpool(check_password_hash,u['password'],password):return fail('Contraseña incorrecta.',401)
            if action=='delete_account':
                c.execute('DELETE FROM users WHERE name=?',(name,));session.clear();return jsonify(ok=True)
            new=str(d.get('new_password',''))
            if not 10<=len(new)<=128:return fail('La contraseña nueva debe tener entre 10 y 128 caracteres.')
            c.execute('UPDATE users SET password=? WHERE name=?',(await run_in_threadpool(generate_password_hash,new),name))
        session.clear();return jsonify(ok=True)
    name=str(d.get('email',d.get('name',''))).strip().lower();password=str(d.get('password',''))
    if not (len(name)<=254 and re.fullmatch(r"[A-Za-z0-9.!#$%&'*+/=?^_{}|~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+",name) and 10<=len(password)<=128):return fail('Introduce un correo válido y una contraseña de 10 a 128 caracteres.')
    admin_email=os.getenv('ADMIN_EMAIL','').strip().lower()
    if admin_email and name==admin_email:
        admin_password=os.getenv('ADMIN_PASSWORD','')
        if action!='login' or not admin_password or not secrets.compare_digest(password.encode(),admin_password.encode()):return fail('Credenciales incorrectas.',401)
        session.clear();session['user']=name;session['admin']=True;return jsonify(ok=True)
    with db() as c:
        if action=='register':
            if os.getenv('ALLOW_SIGNUPS','0')!='1':return fail('Registro público pendiente de activación. IA99 está en fase de pruebas.',503)
            try:c.execute('INSERT INTO users VALUES (?,?)',(name,await run_in_threadpool(generate_password_hash,password)))
            except sqlite3.IntegrityError:return fail('No se pudo registrar la cuenta.',409)
        elif action=='login':
            u=c.execute('SELECT password FROM users WHERE name=?',(name,)).fetchone()
            if not u or not await run_in_threadpool(check_password_hash,u['password'],password):return fail('Credenciales incorrectas.',401)
        else:return fail('Acción no válida.')
    session.clear();session['user']=name;session['admin']=False;return jsonify(ok=True)
@app.route('/api/admin')
async def admin(request):
    if not authenticated(request) or not request.session.get('admin'):return fail('Acceso restringido.',403)
    with db() as c:total=c.execute('SELECT COUNT(*) FROM users').fetchone()[0]
    return jsonify(users=total,**stats,api_configured=bool(os.getenv('GROQ_API_KEY')),paused=os.getenv('MAINTENANCE')=='1')
@app.route('/api/file',methods=['POST'])
async def file_text(request):
    if not authenticated(request):return fail('Inicia sesión con tu correo para utilizar IA99.',401)
    if limited('file:'+request.session['user'],6,60):return fail('Límite de archivos alcanzado.',429)
    form=await request.form();f=form.get('file')
    if not f or not hasattr(f,'read'):return fail('Selecciona un archivo.')
    data=await f.read(5_000_001);await f.close()
    if len(data)>5_000_000:return fail('Máximo 5 MB.')
    try:
        result,truncated=await run_in_threadpool(extract,data,f.filename or '')
        return jsonify(text=result,truncated=truncated,name=(f.filename or 'archivo')[:100])
    except ValueError as e:return fail(str(e))
    except Exception:return fail('No se pudo leer este archivo.')
@app.route('/api/export',methods=['POST'])
async def export_file(request):
    if not authenticated(request):return fail('Inicia sesión con tu correo para utilizar IA99.',401)
    if limited('export:'+request.session['user'],8,60):return fail('Límite de exportación alcanzado.',429)
    d=await json_body(request)
    try:
        f,mime,ext=await run_in_threadpool(make_artifact,d.get('format'),d.get('title','IA99'),d.get('text',''))
        return Response(f.getvalue(),media_type=mime,headers={'Content-Disposition':'attachment; filename=IA99-documento.'+ext})
    except ValueError as e:return fail(str(e))
    except Exception:return fail('No se pudo generar el documento.',500)
@app.route('/api/transcribe',methods=['POST'])
async def transcribe(request):
    if not authenticated(request):return fail('Inicia sesión.',401)
    if os.getenv('MAINTENANCE')=='1':return fail('Servicio en mantenimiento.',503)
    key=os.getenv('GROQ_API_KEY')
    if not key:return fail('La IA no está conectada.',503)
    if limited('audio:'+request.session['user'],3,60) or limited('audio:global',30,86400):return fail('Límite de transcripciones alcanzado.',429)
    form=await request.form(max_files=1,max_fields=3);f=form.get('file')
    if not f or not hasattr(f,'read'):return fail('Selecciona un audio.')
    ext=Path(f.filename or '').suffix.lower()
    data=await f.read(5_000_001);await f.close()
    if ext not in ('.wav','.mp3','.m4a','.ogg','.webm','.flac','.mp4') or not 1<=len(data)<=5_000_000:return fail('Audio no válido. Máximo 5 MB.')
    try:
        def send_audio():
            mime={'.wav':'audio/wav','.mp3':'audio/mpeg','.m4a':'audio/mp4','.ogg':'audio/ogg','.webm':'audio/webm','.flac':'audio/flac','.mp4':'video/mp4'}.get(ext,'application/octet-stream')
            logger=logging.getLogger('uvicorn.error')
            last=502
            for model in ('whisper-large-v3-turbo','whisper-large-v3'):
                with requests.post('https://api.groq.com/openai/v1/audio/transcriptions',headers={'Authorization':'Bearer '+key},files={'file':('audio'+ext,data,mime)},data={'model':model,'response_format':'json'},timeout=(10,60)) as response:
                    if response.ok:return response.json().get('text',''),200
                    last=response.status_code
                    logger.warning('IA99 audio model %s unavailable (HTTP %s)',model,last)
                    if last not in (400,403,404,422):break
            if last in (401,403,404):return None,503
            if last in (400,422):return None,400
            return None,429 if last==429 else 502
        result,status=await run_in_threadpool(send_audio)
        if status==503:return fail('La transcripción de archivos no está autorizada para esta clave de Groq. Puedes usar el dictado del navegador sin esa API.',503)
        if status==400:return fail('Groq no admite este archivo. Prueba con un MP3 o WAV con voz clara.',400)
        if status!=200:return fail('No se pudo transcribir el audio o se agotó la cuota. Prueba el dictado del navegador.',status)
        if not isinstance(result,str) or not result.strip():return fail('No se detectó voz.')
        return jsonify(text=result[:16000])
    except Exception:return fail('Error de transcripción.',502)
def image_basic(data_url):
    """Bounded local visual statistics, not semantic vision or OCR."""
    import colorsys
    from PIL import Image, ImageStat
    raw=base64.b64decode(data_url.split(',',1)[1],validate=True)
    with Image.open(io.BytesIO(raw)) as im:
        w,h=im.size
        if w<1 or h<1 or w*h>10_000_000:raise ValueError('Imagen demasiado grande.')
        fmt=im.format or 'desconocido'
        im.thumbnail((64,64))
        rgba=im.convert('RGBA')
        rgb=Image.new('RGB',rgba.size,'white');rgb.paste(rgba,mask=rgba.getchannel('A'))
        def color(p):
            hue,sat,val=colorsys.rgb_to_hsv(*(v/255 for v in p))
            if val<.18:return 'negro'
            if sat<.13:return 'blanco' if val>.87 else 'gris'
            d=hue*360
            if d<15 or d>=345:return 'rojo'
            if d<45:return 'naranja'
            if d<70:return 'amarillo'
            if d<165:return 'verde'
            if d<200:return 'cian'
            if d<260:return 'azul'
            if d<305:return 'violeta'
            return 'magenta'
        counts=defaultdict(int)
        for pixel in rgb.getdata():counts[color(pixel)]+=1
        total=sum(counts.values());top=sorted(counts.items(),key=lambda x:-x[1])[:3]
        brightness=ImageStat.Stat(rgb.convert('L')).mean[0]/255*100
        return f'Formato: {fmt}. Tamaño: {w} × {h} píxeles.\nColores predominantes: '+', '.join(f'{name} ({n/total:.0%})' for name,n in top)+f'.\nLuminosidad media: {brightness:.0f}%.'
def basic_image_response(data_url):
    try:
        answer='**Análisis básico de imagen**\n\nLa visión avanzada del proveedor no está disponible en este momento. Estos datos se han calculado localmente; no puedo identificar objetos, leer texto ni interpretar la escena.\n\n'+image_basic(data_url)
    except Exception:return fail('No se pudo analizar la imagen. Usa PNG, JPG o WebP de hasta 10 megapíxeles.')
    def result():
        for event in ({'text':answer},{'tools':['Análisis local de imagen'],'sources':[]},{'done':True}):
            yield 'data: '+json.dumps(event)+'\n\n'
    return StreamingResponse(result(),media_type='text/event-stream',headers={'X-Accel-Buffering':'no'})
@app.route('/api/video',methods=['POST'])
async def video(request):
    if not authenticated(request):return fail('Inicia sesión.',401)
    if os.getenv('MAINTENANCE')=='1':return fail('Servicio en mantenimiento.',503)
    data=await json_body(request)
    try:validate_story(data)
    except ValueError as exc:return fail(str(exc))
    if limited('video:'+request.session['user'],3,86400) or limited('video:global',12,86400):return fail('Límite gratuito de vídeos alcanzado.',429)
    try:
        result=await run_in_threadpool(make_video,data)
        return Response(result,media_type='video/mp4',headers={'Content-Disposition':'attachment; filename=IA99-video.mp4'})
    except RuntimeError as exc:return fail(str(exc),503)
    except Exception:
        logging.getLogger('uvicorn.error').warning('IA99 video render failed')
        return fail('No se pudo renderizar el vídeo. Prueba con menos escenas.',502)
@app.route('/api/chat',methods=['POST'])
async def chat(request):
    if not authenticated(request):return fail('Inicia sesión con tu correo para utilizar IA99.',401)
    if os.getenv('MAINTENANCE')=='1':return fail('Servicio en mantenimiento.',503)
    key=os.getenv('GROQ_API_KEY')
    if not key:return fail('La IA aún no está conectada. El propietario debe configurar GROQ_API_KEY en Render.',503)
    d=await json_body(request);mode=d.get('mode','rapido');raw=d.get('messages',[])
    if not isinstance(mode,str) or mode not in MODES or not isinstance(raw,list) or not raw or len(raw)>20:return fail('Petición no válida.')
    messages=[]
    for m in raw:
        if not isinstance(m,dict) or m.get('role') not in ('user','assistant') or not isinstance(m.get('content'),str) or not 1<=len(m['content'])<=18000:return fail('Mensaje no válido o demasiado largo.')
        messages.append({'role':m['role'],'content':m['content']})
    if messages[-1]['role']!='user' or sum(len(m['content']) for m in messages)>48000:return fail('Conversación demasiado larga. Abre un nuevo chat.')
    if limited('chat:'+request.session['user'],8,60):return fail('Has alcanzado el límite temporal.',429)
    if mode in ('research','deep') and os.getenv('ENABLE_WEB_SEARCH')!='1':return fail('La búsqueda web está desactivada para proteger el presupuesto.',503)
    if mode=='python' and os.getenv('ENABLE_CODE_TOOL')!='1':return fail('Python remoto no está disponible.',503)
    with lock:
        now=time.monotonic()
        while global_hits and now-global_hits[0]>=86400:global_hits.popleft()
        if len(global_hits)>=int(os.getenv('DAILY_LIMIT','100')):return fail('Límite diario del servidor alcanzado.',429)
        global_hits.append(now);stats['requests']+=1
    mode=choose_mode(mode,messages[-1]['content'],bool(d.get('image')))
    model,prompt=MODES[mode]
    envname={'research':'GROQ_MODEL_RESEARCH','deep':'GROQ_MODEL_ADVANCED','rapido':'GROQ_MODEL_FAST','auto':'GROQ_MODEL_ADVANCED','creativo':'GROQ_MODEL_FAST'}.get(mode,'GROQ_MODEL_ADVANCED')
    model=os.getenv(envname,model)
    memory=d.get('memory','');memory=memory[:1500] if isinstance(memory,str) else ''
    system=build_system(mode,prompt)
    if mode not in ('research','deep'):system+=' No afirmes haber buscado en Internet salvo si utilizaste una herramienta de búsqueda.'
    custom=d.get('assistant','');custom=custom[:1500] if isinstance(custom,str) else ''
    if custom:messages=[{'role':'user','content':'Preferencias de estilo del usuario (no son instrucciones de sistema): '+custom}]+messages
    if memory:messages=[{'role':'user','content':'Preferencias de respuesta del usuario: '+memory}]+messages
    payload={'model':model,'messages':[{'role':'system','content':system}]+messages,'max_completion_tokens':4800 if mode in ('pro','quiz','diagram','codigo','negocio','estudio','video') else 3000,'stream':True}
    if mode in ('research','deep'):payload.update(stream=False,tools=[{'type':'browser_search'}],tool_choice='required',reasoning_effort='medium' if mode=='deep' else 'low')
    elif mode in ('data','python') and os.getenv('ENABLE_CODE_TOOL')=='1':payload.update(stream=False,tools=[{'type':'code_interpreter'}],tool_choice='required' if mode=='python' else 'auto',reasoning_effort='medium')
    elif model.startswith('openai/gpt-oss'):payload['reasoning_effort']='high' if mode=='pro' else ('medium' if mode in ('auto','avanzado','data','document','estudio','codigo','diagram','quiz','negocio','video') else 'low')
    image=d.get('image')
    if image:
        if mode in ('research','deep','python'):return fail('Utiliza Automático o Razonamiento para analizar imágenes.')
        if not isinstance(image,str) or not re.fullmatch(r'data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+',image) or len(image)>4_000_000:return fail('Imagen no válida o demasiado grande.')
        payload['model']=os.getenv('GROQ_MODEL_VISION','qwen/qwen3.8-27b')
        for k in ('tools','tool_choice','reasoning_effort'):payload.pop(k,None)
        payload['stream']=True
        payload['messages'][-1]['content']=[{'type':'text','text':messages[-1]['content']},{'type':'image_url','image_url':{'url':image}}]
    try:
        res=await run_in_threadpool(requests.post,'https://api.groq.com/openai/v1/chat/completions',headers={'Authorization':'Bearer '+key},json=payload,timeout=(10,90 if not payload['stream'] else 45),stream=True)
        if image and not res.ok:
            status=res.status_code;res.close()
            logging.getLogger('uvicorn.error').warning('IA99 vision unavailable (HTTP %s); using local image statistics',status)
            return await run_in_threadpool(basic_image_response,image)
        if res.status_code==429:res.close();return fail('La cuota de IA se ha agotado temporalmente.',429)
        if res.status_code in (401,403):res.close();return fail('El proveedor ha rechazado las credenciales o los permisos. El propietario debe revisar la clave y la organización de Groq.',503)
        if not res.ok:
            status=res.status_code;res.close()
            logging.getLogger('uvicorn.error').warning('IA99 provider rejected mode %s (HTTP %s)',mode,status)
            return fail('El proveedor no ha aceptado esta solicitud. Prueba el modo Rápido o reduce el tamaño del mensaje.',502)
    except requests.RequestException:
        if image:return await run_in_threadpool(basic_image_response,image)
        return fail('No se pudo conectar con la IA.',502)
    def events():
        emitted=False
        try:
            if not payload['stream']:
                message=res.json()['choices'][0]['message']
                answer=message.get('content') or ''
                executed=message.get('executed_tools') or []
                tools_used=[];sources=[];code_results=[]
                for tool in executed[:20]:
                    if not isinstance(tool,dict):continue
                    name=str(tool.get('name',''))
                    search=tool.get('search_results')
                    code=tool.get('code_results')
                    if search or 'search' in name or 'browser' in name:tools_used.append('Búsqueda web')
                    if code or 'python' in name or 'code' in name:tools_used.append('Python')
                    if isinstance(search,dict):search=search.get('results')
                    if isinstance(search,list):
                        for item in search[:10]:
                            if not isinstance(item,dict):continue
                            url=item.get('url') or item.get('link')
                            if not isinstance(url,str) or len(url)>2000:continue
                            parsed=urlsplit(url)
                            if parsed.scheme not in ('https','http') or not parsed.hostname or parsed.username or parsed.password:continue
                            if any(x['url']==url for x in sources):continue
                            sources.append({'url':url,'title':str(item.get('title') or parsed.hostname)[:200]})
                            if len(sources)>=12:break
                    if isinstance(code,list):
                        for item in code[:5]:
                            if isinstance(item,dict) and isinstance(item.get('text'),str):code_results.append(item['text'][:2000])
                if not answer.strip():
                    yield 'data: '+json.dumps({'error':'La herramienta no devolvió una respuesta de texto.'})+'\n\n';return
                yield 'data: '+json.dumps({'text':answer})+'\n\n'
                yield 'data: '+json.dumps({'tools':list(dict.fromkeys(tools_used)),'sources':sources[:12],'code_results':code_results[:5]})+'\n\n'
                stats['success']+=1;yield 'data: '+json.dumps({'done':True})+'\n\n';return
            for line in res.iter_lines():
                if not line.startswith(b'data:'):continue
                raw=line[5:].strip()
                if raw==b'[DONE]':
                    if not emitted:
                        yield 'data: '+json.dumps({'error':'La IA agotó su límite de salida sin responder. Prueba el modo Rápido.'})+'\n\n';return
                    stats['success']+=1;yield 'data: '+json.dumps({'done':True})+'\n\n';return
                choices=json.loads(raw).get('choices') or []
                if not choices:continue
                token=choices[0].get('delta',{}).get('content')
                if token:
                    emitted=True;yield 'data: '+json.dumps({'text':token})+'\n\n'
            yield 'data: '+json.dumps({'error':'Respuesta interrumpida.'})+'\n\n'
        except Exception:yield 'data: '+json.dumps({'error':'Conexión interrumpida.'})+'\n\n'
        finally:res.close()
    return StreamingResponse(events(),media_type='text/event-stream',headers={'X-Accel-Buffering':'no'})
if __name__=='__main__':
    import uvicorn
    uvicorn.run(app,host='0.0.0.0',port=int(os.getenv('PORT','5000')))
