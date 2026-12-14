local opts,_vis,downs={}, {},{}
SELF={GetOption=function(_,k)return ({WidgetScale='1',ScreenX='26',ScreenY='90',ScreenW='307',ScreenH='227'})[k] end}
SKIN={
 ReplaceVariables=function(_,k)return k=='#@#' and 'Test\\' or 'PocketPet' end,
 Bang=function(_,a,b,c,d)
  if a=='!SetOption' then opts[b..'.'..c]=d
  elseif a=='!ActivateConfig' then _vis[#_vis+1]=c
  elseif a:match('^%[Play') then downs[#downs+1]=a end
 end
}
assert(loadfile('PocketPet/@Resources/Pet.lua'))()
Initialize();Update()
assert(opts['Clock.Text']:match('^%d%d?:%d%d [AP]M$'));assert(opts['Bunny.ImageName']:find('bunny'));assert(opts['Level.Text']=='Lv. 4')
local x,y=tonumber(opts['Bunny.X']),tonumber(opts['Bunny.Y'])
Press('UP');assert(tonumber(opts['Bunny.Y'])<y)
Press('DOWN');assert(tonumber(opts['Bunny.Y'])==y)
Press('A');assert(tonumber(opts['Bunny.X'])>x);assert(opts['Shell.ImageName']:find('shell-lit',1,true))
Press('B');assert(tonumber(opts['Bunny.X'])==x)
for _=1,6 do Update() end
assert(opts['Shell.ImageName']:find('shell%.png'))
Press('LEFT');assert(opts['Meadow.ImageName']:find('meadow%-2'))
Press('RIGHT');assert(opts['Meadow.ImageName']:find('meadow%-0'))
for _=1,6 do Press('SELECT') end
assert(opts['Level.Text']=='Lv. 1')
Press('START');assert(opts['Status.Text']=='PLAY! PTS:0')
assert(opts['Pickup1.ImageName']:find('coin'));assert(opts['Pickup2.ImageName']:find('heart'))
local peak=0;for _=1,150 do peak=math.max(peak,Update()) end
assert(peak>=2,'score on collecting must increment')
assert(table.concat(downs,'\n'):find('heart%.wav'),'pickup sound must play')
Press('SOUND');assert(opts['Sound.Text']=='SFX: OFF')
local n=#downs;Press('B');assert(#downs==n)
Press('START');assert(opts['Status.Text']=='Happy & Cozy!');assert(opts['Pickup1.Hidden']=='1')
Resize(1);assert(_vis[#_vis]=='PocketPet-115.ini')
print('PASS: Lua movement; clock; levels; pickup animation, scoring and sound; indicators; resize action')
