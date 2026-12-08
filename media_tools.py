"""Bounded deterministic video renderer. Never executes user-generated code."""
import os, io, re, shutil, subprocess, tempfile, textwrap, threading
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

VIDEO_LOCK=threading.BoundedSemaphore(1)
PALETTES=[
    ('#14213d','#e0f2fe','#38bdf8'),
    ('#16352c','#dcfce7','#4ade80'),
    ('#35224b','#f3e8ff','#c084fc'),
    ('#422d1e','#fff7ed','#fb923c'),
]
ICONS={'book','bulb','chart','atom','computer','clock','check','arrow','water','sun','plant','globe'}

def clean(value,limit):
    if not isinstance(value,str):raise ValueError('El guion contiene texto no válido.')
    return ''.join(c for c in value[:limit] if c.isprintable()).strip()

def validate_story(data):
    if not isinstance(data,dict):raise ValueError('Guion no válido.')
    title=clean(data.get('title','Vídeo IA99'),80) or 'Vídeo IA99'
    scenes=data.get('scenes')
    if not isinstance(scenes,list) or not 1<=len(scenes)<=8:raise ValueError('El vídeo debe tener de 1 a 8 escenas.')
    result=[]
    for i,scene in enumerate(scenes):
        if not isinstance(scene,dict):raise ValueError('Escena no válida.')
        heading=clean(scene.get('heading',''),72)
        body=clean(scene.get('text',''),190)
        seconds=scene.get('seconds',5)
        if isinstance(seconds,bool) or not isinstance(seconds,(int,float)) or not 3<=seconds<=9:raise ValueError('Cada escena debe durar de 3 a 9 segundos.')
        icon=scene.get('icon','bulb')
        if not heading or not body:raise ValueError('Las escenas necesitan título y explicación.')
        result.append({'heading':heading,'text':body,'seconds':round(seconds),'icon':icon if isinstance(icon,str) and icon in ICONS else 'bulb'})
    if sum(s['seconds'] for s in result)>48:raise ValueError('Máximo 48 segundos por vídeo.')
    return title,result

def font(size,bold=False):
    for base in ('/usr/share/fonts/truetype/dejavu','/usr/share/fonts/truetype/liberation2','/usr/share/fonts/truetype/liberation'):
        for name in (['DejaVuSans-Bold.ttf','LiberationSans-Bold.ttf'] if bold else ['DejaVuSans.ttf','LiberationSans-Regular.ttf']):
            try:return ImageFont.truetype(str(Path(base)/name),size)
            except OSError:pass
    return ImageFont.load_default(size=size)

def wrapped(draw,text,f,width,max_lines):
    lines=[];line=''
    for word in text.split():
        if draw.textlength(word,font=f)>width:
            word=word[:20]+'…'
        trial=(line+' '+word).strip()
        if line and draw.textlength(trial,font=f)>width:
            lines.append(line);line=word
        else:line=trial
    if line:lines.append(line)
    if len(lines)>max_lines:lines=lines[:max_lines];lines[-1]=lines[-1][:max(1,len(lines[-1])-2)]+'…'
    return lines

def draw_icon(d,icon,c):
    x,y=490,173
    if icon=='book':
        d.rounded_rectangle((x-60,y-45,x+60,y+45),radius=8,outline=c,width=6)
        d.line((x,y-45,x,y+45),fill=c,width=5)
        for dx in (-43,14):
            for dy in (-24,-5,14):d.line((x+dx,y+dy,x+dx+30,y+dy),fill=c,width=3)
    elif icon=='chart':
        d.line((x-65,y-55,x-65,y+52,x+67,y+52),fill=c,width=4)
        for j,h in enumerate((28,51,78,100)):d.rounded_rectangle((x-49+j*29,y+45-h,x-29+j*29,y+45),radius=4,fill=c)
    elif icon=='atom':
        for box in ((x-62,y-24,x+62,y+24),(x-24,y-62,x+24,y+62),(x-48,y-48,x+48,y+48)):d.ellipse(box,outline=c,width=4)
        d.ellipse((x-8,y-8,x+8,y+8),fill=c)
    elif icon=='computer':
        d.rounded_rectangle((x-63,y-48,x+63,y+28),radius=8,outline=c,width=6)
        d.line((x,y+28,x,y+49),fill=c,width=6);d.line((x-35,y+49,x+35,y+49),fill=c,width=6)
        d.line((x-26,y-28,x-42,y-10,x-26,y+8),fill=c,width=4);d.line((x+26,y-28,x+42,y-10,x+26,y+8),fill=c,width=4)
    elif icon=='clock':
        d.ellipse((x-55,y-55,x+55,y+55),outline=c,width=6);d.line((x,y-36,x,y,x+30,y+14),fill=c,width=6)
    elif icon=='check':
        d.ellipse((x-53,y-53,x+53,y+53),outline=c,width=5);d.line((x-31,y,x-9,y+22,x+34,y-25),fill=c,width=9,joint='curve')
    elif icon=='arrow':
        d.line((x-60,y,x+55,y),fill=c,width=9);d.polygon(((x+60,y),(x+18,y-30),(x+18,y+30)),fill=c)
    elif icon=='water':
        d.polygon(((x,y-65),(x-39,y),(x+39,y)),fill=c);d.ellipse((x-39,y-16,x+39,y+63),fill=c)
    elif icon=='sun':
        d.ellipse((x-31,y-31,x+31,y+31),fill=c)
        for dx,dy in ((0,1),(1,0),(0,-1),(-1,0),(1,1),(-1,1),(1,-1),(-1,-1)):
            d.line((x+dx*42,y+dy*42,x+dx*57,y+dy*57),fill=c,width=5)
    elif icon=='plant':
        d.line((x,y+63,x,y-50),fill=c,width=6);d.ellipse((x-61,y-52,x,y-5),fill=c);d.ellipse((x,y-12,x+61,y+34),fill=c)
    elif icon=='globe':
        d.ellipse((x-57,y-57,x+57,y+57),outline=c,width=5);d.ellipse((x-27,y-57,x+27,y+57),outline=c,width=4);d.line((x-56,y,x+56,y),fill=c,width=4)
    else:
        d.ellipse((x-43,y-62,x+43,y+24),outline=c,width=6);d.rounded_rectangle((x-20,y+19,x+20,y+42),radius=5,fill=c);d.line((x-16,y+50,x+16,y+50),fill=c,width=5)

def slide_image(title,scene,i,total):
    bg,fg,accent=PALETTES[i%len(PALETTES)]
    im=Image.new('RGB',(640,360),bg);d=ImageDraw.Draw(im)
    d.text((28,22),'IA99  /  '+title[:40],font=font(15),fill=accent)
    d.rounded_rectangle((28,55,390,300),radius=15,fill='#ffffff')
    y=73;f=font(26,True)
    for line in wrapped(d,scene['heading'],f,332,3):
        d.text((44,y),line,font=f,fill=bg);y+=31
    y+=12;f=font(18)
    for line in wrapped(d,scene['text'],f,332,max(1,(293-y)//24)):
        d.text((44,y),line,font=f,fill='#334155');y+=24
    draw_icon(d,scene['icon'],accent)
    d.text((28,322),f'ESCENA {i+1} / {total}',font=font(13),fill=fg)
    d.rounded_rectangle((165,326,611,333),radius=3,fill='#526078')
    d.rounded_rectangle((165,326,165+int(446*(i+1)/total),333),radius=3,fill=accent)
    return im

def make_video(data):
    title,scenes=validate_story(data)
    ffmpeg=shutil.which('ffmpeg')
    if not ffmpeg:raise RuntimeError('El servidor no dispone del motor de vídeo.')
    if not VIDEO_LOCK.acquire(blocking=False):raise RuntimeError('Hay otro vídeo generándose. Inténtalo más tarde.')
    try:
        with tempfile.TemporaryDirectory(prefix='ia99-video-') as folder:
            root=Path(folder)
            parts=[]
            for i,scene in enumerate(scenes):
                path=root/f'scene{i:02}.png';slide_image(title,scene,i,len(scenes)).save(path)
                part=root/f'part{i:02}.mp4'
                # fixed arguments, generated file names, no shell, no remote URLs
                vf="zoompan=z='min(1.025,zoom+0.0007)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=640x360:fps=15,format=yuv420p"
                subprocess.run([ffmpeg,'-nostdin','-hide_banner','-loglevel','error','-y','-threads','1','-loop','1','-framerate','15','-i',str(path),'-t',str(scene['seconds']),'-vf',vf,'-c:v','libx264','-preset','ultrafast','-threads','1','-crf','25','-an',str(part)],check=True,timeout=22,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
                parts.append(part.name)
            (root/'list.txt').write_text(''.join(f"file '{p}'\n" for p in parts),encoding='ascii')
            result=root/'video.mp4'
            subprocess.run([ffmpeg,'-nostdin','-hide_banner','-loglevel','error','-y','-f','concat','-safe','1','-i',str(root/'list.txt'),'-c','copy','-movflags','+faststart',str(result)],check=True,timeout=15,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            if result.stat().st_size>12_000_000:raise RuntimeError('El vídeo supera el tamaño permitido.')
            return result.read_bytes()
    finally:VIDEO_LOCK.release()
