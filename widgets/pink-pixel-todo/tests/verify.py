import ctypes as c, ctypes.util, pathlib, tempfile, configparser
root=pathlib.Path.cwd()
l=c.CDLL(ctypes.util.find_library('lua5.4')); l.luaL_newstate.restype=c.c_void_p
l.luaL_openlibs.argtypes=[c.c_void_p];l.luaL_loadstring.argtypes=[c.c_void_p,c.c_char_p]
l.lua_pcallk.argtypes=[c.c_void_p,c.c_int,c.c_int,c.c_int,c.c_long,c.c_void_p]
l.lua_tolstring.argtypes=[c.c_void_p,c.c_int,c.c_void_p];l.lua_tolstring.restype=c.c_char_p
with tempfile.TemporaryDirectory() as path:
 test=r"""
 local text, props, shown, cmd, forcewidth, scale='',{},{},"",0,1
 local path=[==[%s/Tasks.txt]==]
 SKIN={GetVariable=function() return tostring(scale) end,MakePathAbsolute=function(_,p) if p:match('Tasks.txt') then return path else return p end end,
 GetMeasure=function() return {GetStringValue=function() return text end} end,
 GetMeter=function() return {GetW=function() return forcewidth end} end,
 Bang=function(_,a,m,k,v)
  if a=='!SetOption' then props[m..'.'..k]=v end
  if a=='!ShowMeter' then shown[m]=true end
  if a=='!HideMeter' then shown[m]=false end
  if a=='!CommandMeasure' then cmd=m..k end
 end}
 local function launch() dofile([==[%s/PinkPixelTodo/@Resources/Notebook.lua]==]); Initialize(); Update() end
 launch(); assert(shown.ReferenceRows and shown.SampleTask4 and not shown.Percent)
 OpenAdd(); assert(cmd=='TaskInputExecuteBatch ALL')
 text=' '; Add(); assert(shown.ReferenceRows)
 forcewidth=243; text='Too wide as measured'; Add(); assert(shown.Toast and props['Toast.Text']=='text too long' and shown.ReferenceRows)
 forcewidth=0; text=string.rep('W',20); Add(); assert(props['Toast.Text']=='text too long')
 text='Review Unix'; Add(); assert(props['Task5.Text']==text and not shown.Toast)
 cmd=''; OpenAdd(); assert(cmd=='' and shown.Toast and props['Toast.Text']=='5 tasks max')
 text='Six'; Add(); assert(props['Task5.Text']=='Review Unix' and not shown.Next)
 launch(); assert(props['Task5.Text']=='Review Unix')
 Remove(5); OpenAdd(); assert(cmd=='TaskInputExecuteBatch ALL')
 text='Check notes'; Add(); assert(props['Task5.Text']=='Check notes')
 local f=assert(io.open(path,'wb'))
 for i=1,7 do f:write('0:48656c6c6f\n') end; f:close()
 launch(); assert(shown.Next); Move(1); assert(props['Task2.Text']=='Hello' and shown.Task2)
 scale=.6; launch(); assert(props['Fill.Shape']:match(',11,5'))
  """%(path,root)
 p=l.luaL_newstate();l.luaL_openlibs(p)
 if l.luaL_loadstring(p,test.encode()) or l.lua_pcallk(p,0,0,0,0,None): raise Exception(l.lua_tolstring(p,-1,None).decode())
ini=configparser.ConfigParser(interpolation=None)
ini.read(root/'PinkPixelTodo/PinkPixelTodo.ini',encoding='utf-16')
assert not any(ini.has_section(x) for x in ('Mat','MatButton','ResetButton'))
assert ini['TaskInput']['SolidColor']=='249,184,209,255' and int(ini['AddButton']['Y'])==405 and int(ini['AddButton']['X'])==410 and int(ini['Fill']['X'])==69 and int(ini['Percent']['X'])==234 and int(ini['AddButton']['W'])==25 and ini['Rainmeter']['DynamicWindowSize']=='0'
from PIL import Image
w,h=Image.open(root/'PinkPixelTodo/@Resources/Notebook.png').size
for pct in (60,70,80,90,100,110,125,140):
 fn='PinkPixelTodo.ini' if pct==100 else f'PinkPixelTodo-{pct}.ini'
 c=configparser.ConfigParser(interpolation=None); c.read(root/'PinkPixelTodo'/fn,encoding='utf-16')
 assert float(c['Variables']['WidgetScale'])==pct/100
 for m in ('Notebook','ReferenceRows','ReferenceLabels'):
  assert int(c[m]['W'])==int(w*pct/100+.5) and int(c[m]['H'])==int(h*pct/100+.5)
 assert int(c['AddButton']['X'])==int(410*pct/100+.5)
 assert len([k for k in c['Rainmeter'] if k.startswith('contextaction')])==8
 assert all((root/'PinkPixelTodo'/cmd.split('"')[-2]).is_file() for key,cmd in c['Rainmeter'].items() if key.startswith('contextaction') or key.startswith('mousescroll'))
assert all(ini.has_section(f'{k}{n}') for k in ('Check','Task','Icon','Delete') for n in range(1,6))
print('Passed: task limits, input length, saved tasks, and all eight size configurations.')
