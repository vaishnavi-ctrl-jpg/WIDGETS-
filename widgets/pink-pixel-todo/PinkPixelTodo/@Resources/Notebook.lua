local tasks, page, path, scale = {}, 1, nil, 1
local size, maxTasks = 5, 5
local message, messageUntil = "", 0
local names={'Water plants','Finish homework','Walk the dog','Stay hydrated'}
local starterIcons={2,3,4,5}
local function starter()
  tasks={}
  for i,text in ipairs(names) do tasks[i]={text=text,done=i<4,icon=starterIcons[i]} end
end
local function hasReferenceLabels()
  if #tasks~=4 then return false end
  for i,t in ipairs(tasks) do
    if t.text~=names[i] or t.icon~=starterIcons[i] then return false end
  end
  return true
end
local icons={'none','plant','pencil','dog','water','sparkle','heart'}

local function isStarter()
  if not hasReferenceLabels() then return false end
  for i,t in ipairs(tasks) do if t.done~=(i<4) then return false end end
  return true
end
local function hex(s) return (s:gsub('.', function(c) return string.format('%02x', c:byte()) end)) end
local function unhex(s) return (s:gsub('..', function(c) return string.char(tonumber(c,16)) end)) end
local function read()
  local f = io.open(path,'rb') or io.open(path..'.bak','rb')
  if not f then starter(); return end
  for row in f:lines() do
    local n, ico, data = row:match('^([01]):([1-7]):([a-f0-9]+)$')
    if not n then n, data = row:match('^([01]):([a-f0-9]+)$') end
    if n and #data % 2 == 0 and #tasks < 120 then
      tasks[#tasks+1] = {text=unhex(data), done=n=='1', icon=tonumber(ico) or 1}
    end
  end
  f:close()
end
local function write()
  local tmp, bak = path .. '.tmp', path .. '.bak'
  local f = io.open(tmp,'wb')
  if not f then return false end
  local okay=f:write('tasks:1\n')
  for _, t in ipairs(tasks) do
    if not okay then break end
    okay=f:write(t.done and '1:' or '0:', tostring(t.icon or 1), ':', hex(t.text), '\n')
  end
  local closed=f:close()
  if not okay or not closed then os.remove(tmp); return false end
  local current = io.open(path,'rb')
  if current then
    current:close()
    os.remove(bak)
    if not os.rename(path,bak) then os.remove(tmp); return false end
  end
  if not os.rename(tmp,path) then os.rename(bak,path); return false end
  os.remove(bak)
  return true
end
local function opt(m,k,v) SKIN:Bang('!SetOption',m,k,v) end
local function show(m,b) SKIN:Bang(b and '!ShowMeter' or '!HideMeter',m) end
local function pages() return math.max(1, math.ceil(#tasks/size)) end
local function index(slot) return (page-1)*size+slot end

local function px(n) return math.max(1,math.floor(n*scale+0.5)) end
local function render()
  page = math.max(1, math.min(pages(),page))
  local exact=isStarter()
  local labels=hasReferenceLabels()
  show('ReferenceRows',exact)
  show('ReferenceLabels',labels and not exact)
  show('Percent',not exact)
  local showMessage=os.time()<messageUntil
  opt('Toast','Text',message)
  show('Toast',showMessage)
  local count=0
  for _,t in ipairs(tasks) do if t.done then count=count+1 end end
  local pct=#tasks>0 and math.floor(count*100/#tasks+0.5) or 0
  opt('Percent','Text',pct==100 and '100% DONE!' or (pct..'% DONE'))
  local width=px(math.max(16,330*pct/100))
  opt('Fill','Shape','Rectangle 0,0,'..width..','..px(18)..','..px(9)..' | StrokeWidth 0 | Fill LinearGradient Pink')
  show('Fill',pct>0 and not exact)
  show('Empty',#tasks==0)
  local multiple=pages()>1
  opt('Page','Text',multiple and (page..' / '..pages()) or '')
  show('Prev',multiple and page>1)
  show('Next',multiple and page<pages())
  for slot=1,size do
    local t=tasks[index(slot)]
    for _,name in ipairs({'Task','Check','Delete','Icon'}) do
      show(name..slot,t~=nil and not exact and (not labels or name=='Check' or name=='Delete'))
    end
    if slot<=4 then show('SampleTask'..slot,labels); show('SampleIcon'..slot,labels) end
    if t then
      opt('Check'..slot,'ImageName',SKIN:MakePathAbsolute('@Resources\\box-'..(t.done and 'checked' or 'unchecked')..'.png'))
      opt('Icon'..slot,'ImageName',SKIN:MakePathAbsolute('@Resources\\icon-'..icons[t.icon or 1]..'.png'))
      opt('Task'..slot,'Text',t.text)
      opt('Task'..slot,'FontColor',t.done and '166,121,140' or '112,56,78')
    end
  end
  SKIN:Bang('!UpdateMeter','*')
  SKIN:Bang('!Redraw')
end
local function commit()
  local ok=write()
  render()
  if not ok then
    opt('Page','Text','Could not save to disk')
    SKIN:Bang('!UpdateMeter','Page')
    SKIN:Bang('!Redraw')
  end
end
function Initialize()
  scale=tonumber(SKIN:GetVariable('WidgetScale')) or 1
  path=SKIN:MakePathAbsolute('@Resources\\Tasks.txt')
  read()
end
function Update() render(); return 0 end
local function notify(text)
  message, messageUntil = text, os.time()+4
  render()
end
function OpenAdd()
  if #tasks>=maxTasks then notify('5 tasks max'); return end
  messageUntil=0; render()
  SKIN:Bang('!CommandMeasure','TaskInput','ExecuteBatch ALL')
end
local function tooLong(text)
  if #text>160 then return true end
  opt('WidthCheck','Text',text)
  SKIN:Bang('!UpdateMeter','WidthCheck')
  local m=SKIN:GetMeter('WidthCheck')
  local width=m and m:GetW() or 0
  if width>0 then return width>px(242) end
  -- Fallback if this Rainmeter build does not measure hidden meters.
  local estimate=0
  for n=1,#text do
    local c=text:sub(n,n)
    if c:match('[ilI .,!:;|]') then estimate=estimate+6
    elseif c:match('[mMwW@%%]') then estimate=estimate+19
    elseif c:match('[A-Z0-9]') then estimate=estimate+14
    else estimate=estimate+11 end
  end
  return estimate>242
end
function Add()
  local measure=SKIN:GetMeasure('TaskInput')
  local text=measure and measure:GetStringValue() or ''
  text=text:gsub('[%z\1-\31]',' '):match('^%s*(.-)%s*$')
  if text=='' then return end
  if #tasks>=maxTasks then notify('5 tasks max'); return end
  if tooLong(text) then notify('text too long'); return end
  messageUntil=0
  tasks[#tasks+1]={text=text,done=false,icon=1}; page=pages(); commit()
end
function Toggle(slot)
  local t=tasks[index(slot)]
  if t then t.done=not t.done; commit() end
end
function Remove(slot)
  if tasks[index(slot)] then table.remove(tasks,index(slot)); commit() end
end
function Move(diff) page=page+diff; render() end

function Cycle(slot)
  local t=tasks[index(slot)]
  if t then t.icon=(t.icon or 1)%#icons+1; commit() end
end
