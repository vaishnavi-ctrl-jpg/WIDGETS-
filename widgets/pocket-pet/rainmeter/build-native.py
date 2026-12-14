from pathlib import Path
from PIL import Image
import json,math,struct,wave,zipfile,shutil
r=Path(__file__).resolve().parent
skin=r/'PocketPet'; resources=skin/'@Resources'; a=resources/'Art'
layout=json.loads((a/'layout.json').read_text())
im=Image.open(a/'shell.png')
bounds=im.getchannel('A').getbbox()
bounds=(bounds[0]-2,bounds[1]-2,bounds[2]+2,bounds[3]+2)
ww=(bounds[2]-bounds[0])/2; hh=(bounds[3]-bounds[1])/2
for name in ['shell','shell-lit']:
 f=a/(name+'.png'); pic=Image.open(f)
 if pic.size==(1280,1200):pic.crop(bounds).save(f,optimize=True)
for f in a.glob('*.png'):
 if f.stem.startswith(('meadow','bunny','coin','heart')):
  pic=Image.open(f)
  if pic.width<=160:pic.resize((pic.width*3,pic.height*3),Image.Resampling.NEAREST).save(f,optimize=True)
ox,oy=bounds[:2]; ox/=2;oy/=2
(sx,sy),(ex,ey)=layout['screen'];sx-=ox;ex-=ox;sy-=oy;ey-=oy
sw,sh=ex-sx,ey-sy;dx,dy=sw/160,sh/120
def name(scale):return 'PocketPet.ini' if scale==1 else f'PocketPet-{round(scale*100)}.ini'
for scale in [.70,.85,1,1.15,1.30]:
 lines=[]
 def sec(n,**opts):
  lines.append('['+n+']')
  lines.extend(f'{key}={value}' for key,value in opts.items())
  lines.append('')
 def sc(x):return round(x*scale)
 def pic(n,f,x,y,w,h,**extra):
  sec(n,Meter='Image',Group='Live',ImageName=rf'#@#Art\{f}.png',X=sc(x),Y=sc(y),W=sc(w),H=sc(h),PreserveAspectRatio=0,**extra)
 def txt(n,text,x,y,size,color,align='Left',**extra):
  sec(n,Meter='String',Group='Live',Text=text,X=sc(x),Y=sc(y),FontFace='VT323',FontSize=round(size*scale,1),FontColor=color,StringAlign=align,AntiAlias=1,**extra)
 def box(n,x,y,w,h,cmd,tip):
  sec(n,Meter='Image',X=sc(x-w/2),Y=sc(y-h/2),W=sc(w),H=sc(h),SolidColor='0,0,0,1',LeftMouseUpAction=f'[!CommandMeasure Game "{cmd}"]',MouseActionCursor=1,ToolTipText=tip)
 fallback={}
 for i,target in enumerate([.70,.85,1,1.15,1.30],1):
  suffix='' if i==1 else str(i)
  fallback['ContextTitle'+suffix]=f'Size: {round(target*100)}%'
  fallback['ContextAction'+suffix]=f'[!ActivateConfig "#CURRENTCONFIG#" "{name(target)}"]'
 sec('Rainmeter',Update=50,AccurateText=1,DynamicWindowSize=0,DefaultDraggable=1,
     OnRefreshAction='[!KeepOnScreen 1]',MouseScrollUpAction='[!CommandMeasure Game "Resize(1)"]',
     MouseScrollDownAction='[!CommandMeasure Game "Resize(-1)"]',**fallback)
 sec('Metadata',Name='Pocket Pet',Author='Vaishnavi K',Version='1.0',Information='Playable offline desktop edition. Mouse controls; scroll to resize.')
 sec('Game',Measure='Script',ScriptFile=r'#@#Pet.lua',WidgetScale=scale,ScreenX=sx,ScreenY=sy,ScreenW=sw,ScreenH=sh)
 pic('Shell','shell',0,0,ww,hh)
 pic('Meadow','meadow-0',sx,sy,sw,sh)
 for i in range(3):pic(f'Health{i}','heart',sx+(7+11*i)*dx,sy+15*dy,9*dx,9*dy)
 txt('Clock','12:00 PM',ex-5*dx,sy-.5*dy,14,'255,249,251','Right')
 txt('Level','Lv. 4',sx+7*dx,sy+25*dy,11,'115,59,76')
 txt('Status','Happy & Cozy!',ex-7*dx,sy+14*dy,14,'110,54,72','Right')
 for i in range(1,13):pic(f'Pickup{i}','coin',sx,sy,8*dx,9*dy,Hidden=1)
 pic('Bunny','bunny-0',sx+56*dx,sy+65*dy,48*dx,42*dy)
 for n,(x,y) in layout['buttons'].items():
  w,h={'A':(46,46),'B':(46,46),'START':(48,18),'SELECT':(48,18)}.get(n,(33,30))
  tip={'A':'Move right','B':'Move left','UP':'Move up','DOWN':'Move down','LEFT':'Previous sky','RIGHT':'Next sky','START':'Start or stop','SELECT':'Change level'}[n]
  box('Hit'+n,x-ox,y-oy,w,h,"Press('"+n+"')",tip)
 txt('Sound','SFX: ON',ww-36,28,11,'123,66,91','Right',SolidColor='255,219,230,240',LeftMouseUpAction='[!CommandMeasure Game "Press(\'SOUND\')"]',MouseActionCursor=1,ToolTipText='Toggle sound effects')
 (skin/name(scale)).write_bytes(('\r\n'.join(lines)+'\r\n').encode('utf-16'))
font=resources/'Fonts';font.mkdir(exist_ok=True)
assert (font/'VT323.ttf').read_bytes()[:4] == b'\x00\x01\x00\x00', 'Provide the official VT323-Regular.ttf as @Resources/Fonts/VT323.ttf.'
sound=resources/'Sounds';sound.mkdir(exist_ok=True)
notes={'start':[(587,.075),(784,.075),(988,.075),(1175,.09)],'stop':[(392,.11)],'level':[(784,.09)],'up':[(659,.075)],'down':[(523,.085)],'theme':[(698,.075)],'coin':[(1175,.06),(1568,.1)],'heart':[(1047,.10)]}
for title,tune in notes.items():
 samples=[]
 for hz,secs in tune:
  for i in range(int(22050*secs)):
   t=i/22050
   env=min(1,t/.009)*max(0,1-t/secs)**1.3
   samples.append(round(math.sin(2*math.pi*hz*t)*env*5200))
 with wave.open(str(sound/(title+'.wav')),'wb') as wav:
  wav.setparams((1,2,22050,0,'NONE','not compressed'));wav.writeframes(struct.pack('<'+'h'*len(samples),*samples))
manifest='[rmskin]\r\nName=Pocket Pet\r\nAuthor=Vaishnavi K\r\nVersion=1.0.0\r\nLoadType=Skin\r\nLoad=PocketPet\\PocketPet.ini\r\nMergeSkins=0\r\nMinimumRainmeter=4.5.0\r\n'
def add(z,n,b):
 i=zipfile.ZipInfo(n,(2026,12,15,0,0,0));i.create_system=0;i.external_attr=0x20;i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b,compresslevel=9)
out=r/'Pocket-Pet.rmskin'
with zipfile.ZipFile(out,'w') as z:
 add(z,'RMSKIN.ini',manifest.encode('utf-16'))
 for p in sorted(skin.rglob('*')):
  if p.is_file() and p.suffix!='.json':add(z,'Skins\\'+'\\'.join(p.relative_to(r).parts),p.read_bytes())
with out.open('ab') as f:f.write(struct.pack('<qB7s',f.tell(),0,b'RMSKIN\0'))
print(out,out.stat().st_size)
