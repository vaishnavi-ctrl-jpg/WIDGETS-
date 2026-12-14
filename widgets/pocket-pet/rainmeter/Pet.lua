-- Pocket Pet Rainmeter edition: no plugin, network, or external executable.
local SCALE, sx, sy, dx, dy, resources
local pet, sent, beat, led, lastClock, dirty, mute
local MAX, DT = 12, 0.05
local function set(m,k,v)
  local id=m..':'..k
  v=tostring(v)
  if sent[id]~=v then sent[id]=v;SKIN:Bang('!SetOption',m,k,v);dirty=true end
end
local function show(m,yes) set(m,'Hidden',yes and 0 or 1) end
local function art(m,name) set(m,'ImageName',resources..'Art\\'..name..'.png') end
local function xy(m,x,y)
  set(m,'X',math.floor((sx+x*dx)*SCALE+.5))
  set(m,'Y',math.floor((sy+y*dy)*SCALE+.5))
end
local function tone(name)
  if not mute then SKIN:Bang('[Play "'..resources..'Sounds\\'..name..'.wav"]') end
end
local function spawn(x,y,dir)
  if #pet.items>=MAX then return end
  local heart=pet.nextHeart;pet.nextHeart=not heart
  pet.items[#pet.items+1]={x=x,y=y,dir=dir,heart=heart,phase=math.random()*6.28}
end
local function inputGlow() led=6 end
local function move(x,y)
  pet.x=math.max(24,math.min(136,pet.x+x));pet.y=math.max(59,math.min(105,pet.y+y))
end
local function draw()
  art('Shell',led>0 and 'shell-lit' or 'shell')
  art('Meadow','meadow-'..pet.sky)
  art('Bunny','bunny-'..math.floor(beat/5)%4)
  xy('Bunny',pet.x-24,pet.y-27)
  set('Level','Text','Lv. '..pet.level)
  set('Status','Text',pet.running and 'PLAY! PTS:'..pet.score or 'Happy & Cozy!')
  set('Sound','Text',mute and 'SFX: OFF' or 'SFX: ON')
  for i=1,MAX do
    local m='Pickup'..i;local d=pet.items[i]
    if d then xy(m,d.x-4,d.y+math.sin(d.phase)*3-4);art(m,d.heart and 'heart' or 'coin') end
    show(m,d~=nil)
  end
  local stamp=os.time()
  if stamp~=lastClock then
    local parts=os.date('*t',stamp)
    set('Clock','Text',string.format('%d:%02d %s',(parts.hour+11)%12+1,parts.min,parts.hour>=12 and 'PM' or 'AM'))
    lastClock=stamp
  end
  if dirty then SKIN:Bang('!UpdateMeterGroup','Live');SKIN:Bang('!Redraw');dirty=false end
end
function Initialize()
  SCALE=tonumber(SELF:GetOption('WidgetScale')) or 1
  sx=tonumber(SELF:GetOption('ScreenX'));sy=tonumber(SELF:GetOption('ScreenY'))
  dx=tonumber(SELF:GetOption('ScreenW'))/160;dy=tonumber(SELF:GetOption('ScreenH'))/120
  resources=SKIN:ReplaceVariables('#@#')
  pet={x=80,y=92,level=4,sky=0,score=0,running=false,items={},timer=0,nextHeart=false}
  beat,led,lastClock=0,0,nil;sent={};dirty=false;mute=false
end
function Press(name)
  if name=='START' then
    pet.running=not pet.running;pet.items={}
    if pet.running then
      pet.score=0;pet.timer=.48;pet.nextHeart=false
      spawn(37,59,1);spawn(127,102,-1);tone('start')
    else tone('stop') end
  elseif name=='SELECT' then pet.level=pet.level%9+1;tone('level')
  elseif name=='UP' then move(0,-6);tone('up')
  elseif name=='DOWN' then move(0,6);tone('down')
  elseif name=='A' then move(7,0);tone('start')
  elseif name=='B' then move(-7,0);tone('down')
  elseif name=='LEFT' then pet.sky=(pet.sky+2)%3;tone('theme')
  elseif name=='RIGHT' then pet.sky=(pet.sky+1)%3;tone('theme')
  elseif name=='SOUND' then
    mute=not mute
    if mute then SKIN:Bang('[PlayStop]') else tone('level') end
  else return end
  inputGlow();draw()
end
function Update()
  beat=beat+1;if led>0 then led=led-1 end
  if pet.running then
    local speed=14+(pet.level-1)*4
    pet.timer=pet.timer-DT
    if pet.timer<=0 then
      local dir=math.random()<.64 and -1 or 1
      spawn(dir<0 and 166 or -7,57+math.random()*50,dir)
      pet.timer=1.05-(pet.level-1)*.065
    end
    for i=#pet.items,1,-1 do
      local d=pet.items[i];d.phase=d.phase+DT*3;d.x=d.x+d.dir*speed*DT
      if d.x < -12 or d.x > 172 then table.remove(pet.items,i)
      elseif math.abs(d.x-pet.x)<15 and math.abs(d.y+math.sin(d.phase)*3-(pet.y-5))<15 then
        table.remove(pet.items,i);pet.score=pet.score+(d.heart and 2 or 1)
        tone(d.heart and 'heart' or 'coin')
      end
    end
  end
  draw();return pet.score
end
function Resize(delta)
  local files={'PocketPet-70.ini','PocketPet-85.ini','PocketPet.ini','PocketPet-115.ini','PocketPet-130.ini'}
  local scales={.70,.85,1,1.15,1.30}
  for i,s in ipairs(scales) do
    if math.abs(s-SCALE)<.001 and files[i+delta] then
      SKIN:Bang('!ActivateConfig',SKIN:ReplaceVariables('#CURRENTCONFIG#'),files[i+delta])
      return
    end
  end
end
