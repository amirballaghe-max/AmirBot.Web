"""Bounded local file tools. Never execute generated code."""
import csv, io, statistics, re, zipfile
from pathlib import Path
from pypdf import PdfReader
from itertools import islice
TEXT_LIMIT=16000
def check_zip(data):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        if len(z.infolist())>1500 or sum(f.file_size for f in z.infolist())>30_000_000:
            raise ValueError('Archivo comprimido demasiado grande.')
def summarize_rows(rows):
    rows=[list(r)[:40] for r in rows[:3000]]
    if not rows:return 'Sin datos.'
    header=[str(v or f'Columna {i+1}')[:80] for i,v in enumerate(rows[0])]
    result=[f'Filas de datos analizadas: {len(rows)-1}; columnas: {len(header)}.']
    for i,name in enumerate(header):
        nums=[]
        for row in rows[1:]:
            if i>=len(row):continue
            try:
                x=float(str(row[i]).replace(',','.'))
                if abs(x)<1e100:nums.append(x)
            except (TypeError,ValueError):pass
        if nums:result.append(f'{name}: n={len(nums)}, media={statistics.mean(nums):.6g}, mediana={statistics.median(nums):.6g}, mín={min(nums):.6g}, máx={max(nums):.6g}, desviación poblacional={statistics.pstdev(nums):.6g}')
    result.append('Primeras 60 filas:\n'+'\n'.join(' | '.join(str(v)[:250] if v is not None else '' for v in r) for r in rows[:61]))
    return '\n'.join(result)
def extract(data,filename):
    ext=Path(filename).suffix.lower();f=io.BytesIO(data)
    if ext=='.pdf':
        pdf=PdfReader(f);pages=[]
        for i,p in enumerate(islice(pdf.pages,30),1):
            t=p.extract_text() or ''
            pages.append((i,t))
        if not any(t.strip() for _,t in pages):raise ValueError('Este PDF parece escaneado. Haz una captura de la página y usa Leer texto de la imagen.')
        result=f'[Primeras {min(30,len(pdf.pages))} de {len(pdf.pages)} páginas; sin OCR]\n'+'\n\n'.join(f'[Página {i}]\n'+(t if t.strip() else '[Sin texto extraíble en esta página]') for i,t in pages)
    elif ext=='.docx':
        check_zip(data);from docx import Document
        d=Document(f);result='\n'.join([p.text for p in d.paragraphs]+[' | '.join(c.text for c in r.cells) for t in d.tables for r in t.rows])
    elif ext=='.pptx':
        check_zip(data);from pptx import Presentation
        p=Presentation(f);result='\n'.join(f'Diapositiva {i+1}:\n'+'\n'.join(s.text for s in slide.shapes if s.has_text_frame) for i,slide in enumerate(p.slides))
    elif ext=='.xlsx':
        check_zip(data);from openpyxl import load_workbook
        wb=load_workbook(f,read_only=True,data_only=True,keep_links=False)
        try:result='\n\n'.join('Hoja '+s.title+':\n'+summarize_rows(list(islice(s.iter_rows(max_col=40,values_only=True),3000))) for s in wb.worksheets[:5])
        finally:wb.close()
    elif ext=='.csv':
        text=data.decode('utf-8-sig')
        try:dialect=csv.Sniffer().sniff(text[:4096],delimiters=',;\t')
        except csv.Error:dialect=csv.excel
        result=summarize_rows(list(islice(csv.reader(io.StringIO(text),dialect),3000)))
    elif ext in {'.txt','.md','.json','.py','.html','.js','.css','.xml','.log','.sql'}:result=data.decode('utf-8-sig')
    else:raise ValueError('Formato no admitido.')
    if not result.strip():raise ValueError('No se encontró texto. Los PDF escaneados requieren OCR.')
    return result[:TEXT_LIMIT],len(result)>TEXT_LIMIT
def clean_text(value,max_len=40000):
    if not isinstance(value,str):raise ValueError('Texto no válido.')
    return ''.join(c for c in value[:max_len] if c in '\n\r\t' or ord(c)>=32 and not 0xD800<=ord(c)<=0xDFFF)
def make_artifact(fmt,title,body):
    title=clean_text(title,100).strip() or 'Documento IA99';body=clean_text(body);f=io.BytesIO()
    if not body.strip():raise ValueError('No hay contenido para exportar.')
    if fmt=='txt':return io.BytesIO(body.encode()),'text/plain; charset=utf-8','txt'
    if fmt=='md':return io.BytesIO(body.encode()),'text/markdown; charset=utf-8','md'
    if fmt=='docx':
        from docx import Document
        d=Document();d.add_heading(title,0)
        for line in body.splitlines()[:1000]:
            if line.startswith('#'):d.add_heading(line.lstrip('# ').strip() or 'Tema',level=1 if line.startswith('# ') else 2)
            else:d.add_paragraph(line)
        d.save(f);mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    elif fmt=='pdf':
        from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.pagesizes import A4
        from xml.sax.saxutils import escape
        styles=getSampleStyleSheet();story=[Paragraph(escape(title),styles['Title']),Spacer(1,16)]
        for line in body.splitlines()[:1000]:story.append(Paragraph(escape(line.lstrip('# ') if line.startswith('#') else line) or ' ',styles['Heading2' if line.startswith('#') else 'BodyText']))
        SimpleDocTemplate(f,pagesize=A4).build(story);mime='application/pdf'
    elif fmt=='xlsx':
        from openpyxl import Workbook
        from openpyxl.styles import Font,PatternFill
        from openpyxl.utils import get_column_letter
        wb=Workbook();ws=wb.active;ws.title='IA99'
        lines=body.splitlines();table=[l for l in lines if l.count('|')>=2 and not re.fullmatch(r'[|\s:\-]+',l)]
        if table:rows=[[x.strip() for x in l.strip().strip('|').split('|')] for l in table]
        else:
            try:dialect=csv.Sniffer().sniff(body[:4096],delimiters=',;\t');rows=list(csv.reader(io.StringIO(body),dialect))
            except csv.Error:rows=[['Contenido']]+[[l] for l in lines]
        for i,row in enumerate(rows[:3000],1):
            for j,value in enumerate(row[:40],1):
                value=value[:5000]
                try:num=float(value);value=num if abs(num)<1e100 else value
                except ValueError:pass
                c=ws.cell(i,j,value)
                if isinstance(value,str):c.data_type='s'
                if i==1:c.font=Font(bold=True,color='FFFFFF');c.fill=PatternFill('solid',fgColor='25364C')
        ws.freeze_panes='A2';ws.auto_filter.ref=ws.dimensions
        for i in range(1,ws.max_column+1):ws.column_dimensions[get_column_letter(i)].width=24
        wb.save(f);mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    elif fmt=='pptx':
        from pptx import Presentation
        from pptx.util import Inches,Pt
        import textwrap
        p=Presentation();p.slide_width=Inches(13.333);p.slide_height=Inches(7.5)
        slide=p.slides.add_slide(p.slide_layouts[0]);slide.shapes.title.text=title;slide.placeholders[1].text='IA99 · Presentación'
        sections=[];heading='Introducción';items=[]
        for line in body.splitlines():
            if line.startswith('#'):
                if items:sections.append((heading,items));items=[]
                heading=line.lstrip('# ').strip()[:100] or 'Tema'
            elif line.strip():items.extend(textwrap.wrap(line.strip().lstrip('- '),width=100) or [''])
        if items:sections.append((heading,items))
        for head,items in sections:
            for start in range(0,len(items),6):
                if len(p.slides)>=35:break
                slide=p.slides.add_slide(p.slide_layouts[1]);slide.shapes.title.text=head;tf=slide.placeholders[1].text_frame;tf.clear()
                for i,line in enumerate(items[start:start+6]):
                    para=tf.paragraphs[0] if i==0 else tf.add_paragraph();para.text=line;para.font.size=Pt(22)
        p.save(f);mime='application/vnd.openxmlformats-officedocument.presentationml.presentation'
    else:raise ValueError('Formato de exportación desconocido.')
    f.seek(0);return f,mime,fmt
