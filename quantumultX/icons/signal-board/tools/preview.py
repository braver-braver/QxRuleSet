from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
root=Path(__file__).resolve().parents[1]
S=2
im=Image.new('RGB',(960*S, 754*S),'#0b111a'); d=ImageDraw.Draw(im)
fonts="/usr/share/fonts/truetype/dejavu/"
def ft(x, bold=False, mono=False):
    return ImageFont.truetype(fonts+('DejaVuSansMono' if mono else 'DejaVuSans')+('-Bold' if bold else '')+'.ttf',x*S)
def tx(x,y,s,size,color,b=False,mono=False,anchor=None):d.text((x*S,y*S),s,font=ft(size,b,mono),fill=color,anchor=anchor)
def rect(x,y,w,h,fill,edge=None,r=13):
    d.rounded_rectangle((x*S,y*S,(x+w)*S,(y+h)*S),radius=r*S,fill=fill,outline=edge,width=S)
def icon(id,x,y,s):
    img=Image.open(root/'png'/f'{id}.png').resize((s*S,s*S),Image.Resampling.LANCZOS)
    im.paste(img,(x*S,y*S),img.getchannel("A"))
tx(34,24,"QX / ICON LIBRARY",12,'#84efce',True,True)
tx(32,48,"Signal Board",41,'#f3f7ff',True)
tx(35,108,"RETRO NETWORK INSTRUMENTS   /   50 ICONS   /   01",13,'#a6b6cd',False,True)
d.line((34*S,143*S,926*S,143*S),fill='#304058',width=S)
icons=json.loads((root/'map.json').read_text())['icons']
for i,(id,meta) in enumerate(icons.items()):
    x=34+i%10*90; y=159+i//10*94
    rect(x,y,82,84,'#141d2b','#27364b',11)
    icon(id,x+18,y+6,46)
    label=meta['label']
    tx(x+41,y+65,label,9,'#e2eaf6',False,False,'mm')
for n,(x,c,fg,sub) in enumerate([(34,'#eff3f8','#142432','LIGHT UI / 24 PX'),(486,'#151f2b','#e8f0ff','DARK UI / 24 PX')]):
    rect(x,632,440,92,c)
    tx(x+13,643,sub,10,fg,True,True)
    for i,id in enumerate(['global','ai-safe','bilibili','tw-health','tw-latency','adblock']):
        icon(id,x+15+67*i,672,24)
im.save(root/'preview.png',optimize=True)
