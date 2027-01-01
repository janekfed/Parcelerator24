const $=id=>document.getElementById(id), db=chrome.storage.local
const fmt=t=>new Date(t).toLocaleString('pl-PL',{year:'numeric',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})
const norm=s=>s.toLowerCase().trim().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const lookup=new Map()
for(const c of cities)for(const k of [norm(c[0]),norm(c[0]+', '+c[1])])lookup.set(k,lookup.has(k)?null:c)
const localNames={warszawa:'Warsaw',warsaw:'Warsaw',krakow:'Kraków',lodz:'Łódź',poznan:'Poznań',wroclaw:'Wrocław',gdansk:'Gdańsk',szczecin:'Szczecin',bydgoszcz:'Bydgoszcz',lublin:'Lublin',katowice:'Katowice'}
function find(s,country=p?.countryFilter||''){
 if(typeof s!=='string')return
 let name=s.trim().replace(/ (District|Town)$/i,'').replace(/^\d{2}-\d{3}\s+/,'')
 const parts=name.match(/^(.+),\s*([a-z]{2})$/i)
 if(parts){if(country&&parts[2].toUpperCase()!==country)return;country=parts[2].toUpperCase();name=parts[1]}
 if(!country||country==='PL')name=localNames[norm(name)]||name
 return lookup.get(norm(name+(country?', '+country:'')))
}
const cityTitle=c=>c[1]==='PL'&&c[0]==='Warsaw'?'Warszawa':c[0]
// Candidate town centre, not the coordinates of a warehouse. Wikidata Q14474982
const departureStages=new Set([
 'Wyjazd z sortowni',
 'Dotarcie do terminala transportowego',
 'Rozpoczęto odprawę eksportową',
 'Odprawa eksportowa zakończona',
 'Oczekiwanie na lot',
 'Opuszczenie kraju nadania'
])
function stageAt(r){
 if(!r)return ''
 // Only use a departure status for the latest named scan of the same leg.
 const latest=currentStage(p)
 if(latest?.i===r.i && p.rows.find(e=>isStage(e)&&locationOf(e))===r &&
    departureStages.has(label(latest)))return label(latest)
 return label(r)
}
function mapStage(city,first=false){
 const events=p.rows.filter(r=>isStage(r)&&scanCity(r)===city)
 return stageAt(first?events.at(-1):events[0])||'Skan przesyłki'
}
const changdong=['Changdong Town','CN',116+6/3600,28+40/60+46/3600]
function scanCity(r){
 const name=locationOf(r)
 if(r.i===0&&/^Changdong Town$/i.test(name))return changdong
 return name&&(find(name)||name.split(/, | - | \(/).map(v=>find(v)).find(Boolean))
}
const locationOf=r=>r.place||r.s.match(/^\[([^\]]+)\]/)?.[1]||r.s.split(/, | - | · /).find(v=>find(v))||''
let me,start,manual,zone
let list={},n='',p,points=[],dest,loading=new Set()
const parcelArt=new Image()
parcelArt.onload=()=>{if(p)draw()}
parcelArt.src='parcel.png'
const cv=document.querySelector('canvas'),g=cv.getContext('2d')
let w,h,x,y,z
function fit(){
 w=cv.clientWidth;h=cv.clientHeight
 const path=[start,...points,dest].filter(Boolean)
 const xs=path.map(c=>c[2]),ys=path.map(c=>c[3])
 x=path.length?(Math.max(...xs)+Math.min(...xs))/2:12
 y=path.length?(Math.max(...ys)+Math.min(...ys))/2:17
 const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys)
 const regional=path.length&&dx<15&&dy<12
 const max=regional?(dx+dy===0?115:1800):24
 z=path.length?Math.max(.5,Math.min((w-130)/(dx+(regional?.035:6)),(h-160)/(dy+(regional?.035:6))/1.3,max)/1.18):Math.min(w/375,h/220)
 draw()
}
function draw(){
 const d=devicePixelRatio;cv.width=w*d;cv.height=h*d;g.scale(d,d)
 let X=v=>w/2+(v-x)*z,Y=v=>h/2+(y-v)*z*1.3
 g.fillStyle='#061322';g.fillRect(0,0,w,h);g.strokeStyle='#29465a';g.lineWidth=.7
 for(const poly of land){g.beginPath();for(let [u,v] of poly)g.lineTo(X(u),Y(v));g.closePath();g.fillStyle='#122e40';g.fill();g.stroke()}
 if(z>22){
  mapLayers.forEach((lines,i)=>{
   g.lineWidth=i?1.5:1;g.strokeStyle=i?'#287192':'#30536b';g.beginPath()
   for(const [left,right,bottom,top,pts] of lines){
    if(X(right)<0||X(left)>w||Y(top)>h||Y(bottom)<0)continue
    pts.forEach(([a,b],k)=>k?g.lineTo(X(a),Y(b)):g.moveTo(X(a),Y(b)))
   }
   g.stroke()
  })
 }
 const labels=[]
 for(const c of cities){
 let u=X(c[2]),v=Y(c[3]);if(u<0||v<0||u>w||v>h)continue
 if(z>22&&labels.length<90&&c[4]>Math.max(800,2700000/z)&&u>50&&u<w-80&&v>30&&v<h-60&&![start,...points,dest].includes(c)&&!labels.some(([a,b])=>Math.abs(a-u)<105&&Math.abs(b-v)<33)){
  labels.push([u,v]);g.font='12px Segoe UI,sans-serif';g.fillStyle='#91b6cb';g.fillText(cityTitle(c),u+6,v+4,98)
 }
 g.fillStyle=c[4]>400000?'#ffcd79ba':'#fbb76758';let r=Math.min(2.5,Math.sqrt(c[4])/750+.45);g.fillRect(u,v,r,r)
 }
 const xy=c=>[X(c[2]),Y(c[3])]
 const path=[start,...points.slice().reverse()].filter(Boolean)
 for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i]
 if(a===b)continue
 const estimate=a===changdong||b===changdong
 g.beginPath();g.moveTo(...xy(a));g.lineTo(...xy(b));g.strokeStyle=estimate?'#ffc660':'#43efbb';g.lineWidth=2.4;g.setLineDash(estimate?[3,4]:[]);g.stroke();g.setLineDash([])
 }
 if(dest&&path.length){
 const [a,b]=xy(points[0]||start),[u,v]=xy(dest)
 g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+u)/2,(b+v)/2-Math.min(h*.22,Math.abs(a-u)*.3),u,v);g.setLineDash([8,7]);g.lineWidth=2.6;g.strokeStyle='#43efbb';g.stroke();g.setLineDash([])
 }
 $('legend').hidden=!(dest&&path.length)
 const occupied=[]
 function pin(c,caption,col,parcel=false){
 const pad=parcel?44:0
 let [a,b]=xy(c);if(a<0||b<0||a>w||b>h)return;g.fillStyle=col;g.beginPath();g.arc(a,b,17,0,7);g.globalAlpha=.22;g.fill();g.globalAlpha=1;g.beginPath();g.arc(a,b,7,0,7);g.fill()
 g.font='bold 16px Segoe UI, sans-serif';const tw=g.measureText(cityTitle(c)).width;g.font='12px Segoe UI, sans-serif';let l=Math.min(w-12,Math.max(tw,g.measureText(caption).width,144,0)+24+pad,300);g.font='bold 16px Segoe UI, sans-serif'
 const low=(c===start&&points[0]!==start)||c===changdong
 const sets=[[a-l/2,b-81],[a-l/2,b+25],[a-l-25,b-28],[a+25,b-28]]
 if(low)sets.reverse(),sets.unshift(sets.splice(2,1)[0])
 const clamp=(v,max)=>Math.max(4,Math.min(max-4,v))
 let [u,v]=sets.map(([i,j])=>[clamp(i,w-l),clamp(j,h-56)]).sort((a,b)=>score(a)-score(b))[0]
 function score([i,j]){
 return 10*occupied.filter(([x,y,z])=>i<x+z+5&&i+l+5>x&&j<y+61&&j+61>y).length+
 [start,dest,points[0]].filter(Boolean).map(xy).filter(([x,y])=>x>i-12&&x<i+l+12&&y>j-12&&y<j+68).length
 }
 occupied.push([u,v,l])
 g.strokeStyle=col;g.lineWidth=1;g.beginPath();g.moveTo(a,b);g.lineTo(Math.max(u,Math.min(a,u+l)),Math.max(v,Math.min(b,v+56)));g.stroke()
 g.fillStyle='#071320f5';g.beginPath();g.roundRect(u,v,l,56,10);g.fill();if(parcel)drawParcelBadge(g,u+29,v+28);g.fillStyle=col;g.fillText(cityTitle(c),u+12+pad,v+23,l-24-pad);g.font='12px Segoe UI, sans-serif';g.fillStyle='#c1d6e5';g.fillText(caption,u+12+pad,v+42,l-24-pad)
 }
 if(start&&start!==dest)pin(start,manual&&start!==points[0]?'Nadanie · wpisane':mapStage(start,start!==points[0]),'#ffc660')
 if(dest){const parcel=destinationParcel(p);pin(dest,parcel||'Cel dostawy',parcel?'#40efbd':'#fff',!!parcel)}
 if(points.length&&points[0]!==start&&points[0]!==dest)pin(points[0],mapStage(points[0]),points[0]===changdong?'#ffc660':'#40efbd')
 if(points.includes(changdong)&&start!==changdong&&points[0]!==changdong)pin(changdong,mapStage(changdong,true),'#ffc660')
 for(const c of new Set(points)){
  if([start,dest,points[0],changdong].includes(c))continue
  const [u,v]=xy(c)
  if(occupied.length<7&&!occupied.some(([a,b,l])=>u>a-22&&u<a+l+22&&v>b-25&&v<b+81))pin(c,mapStage(c),'#7cd4ff')
  else{g.fillStyle='#7cd4ff';g.beginPath();g.arc(u,v,4,0,Math.PI*2);g.fill()}
 }
 if(me){
  const [a,b]=xy(me)
  const r=z*me[4]/111320
  g.beginPath();g.ellipse(a,b,Math.max(12,r/Math.max(.01,Math.cos(me[3]*Math.PI/180))),Math.max(12,r*1.3),0,0,Math.PI*2);g.fillStyle='#459dff40';g.fill()
  pin(me,'Dokładność ± '+Math.round(me[4])+' m','#58adff')
 }

 showVehicle(xy,occupied)
}
function signature(){return JSON.stringify([start,...points,dest].map(c=>c?.slice(0,4)))}
function remember(){
 if(!n||me)return
 try{localStorage.setItem('view:'+n,JSON.stringify({x,y,z,route:signature()}))}catch{}
}
function restore(){
 fit()
 if(!n||me)return
 try{
 const v=JSON.parse(localStorage.getItem('view:'+n))
 if(v&&v.route===signature()&&[v.x,v.y,v.z].every(Number.isFinite)){x=v.x;y=v.y;z=v.z;draw()}
 }catch{}
}
new ResizeObserver(restore).observe(cv)
cv.onlostpointercapture=remember
function zoom(f){z=Math.max(.6,Math.min(3000,z*f));draw();remember()}
$('plus').onclick=()=>zoom(1.5);$('minus').onclick=()=>zoom(1/1.5);$('fit').onclick=()=>{localStorage.removeItem('view:'+n);fit()}
cv.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.18:.85)}
cv.onpointerdown=e=>cv.setPointerCapture(e.pointerId)
cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){x-=e.movementX/z;y+=e.movementY/z/1.3;draw()}}
let savedTimer,savedId
function confirmSaved(id){
 clearTimeout(savedTimer)
 savedId=id
 $('saved').textContent=n===id?'✓ Zapisano lokalnie w tej przeglądarce':''
 savedTimer=setTimeout(()=>{savedId=null;$('saved').textContent=''},4000)
}
const adPermission={origins:['https://allegro.pl/*']}
let adGranted=false
async function requestAD(id,model){
 if(adGranted||!links(id,model).some(([i])=>i===18))return
 try{adGranted=await chrome.permissions.request(adPermission)}catch{adGranted=false}
}
async function manualSync(id){
 await requestAD(id,list[id])
 if(list[id])await sync(id,true)
}
function show(){
 if(!Object.hasOwn(list,n))n=Object.keys(list)[0]||''
 p=list[n]
 if(p)p.rows.sort(historyOrder)
 $('details').hidden=!p;$('empty').hidden=!!p
 if(!p){$('customs').hidden=true;points=[];start=dest=null;fit();return}
 zone=Intl.DateTimeFormat().resolvedOptions().timeZone
 $('zone').textContent='Czas przeglądarki · '+zone
 const base=links(n,p),ad=base.some(([i])=>i===18)
 const stale=ad&&!p.sourceIds?.includes(18)
 const pairs=[...base,...(stale?[]:p.extraPairs||[])]
 $('adNote').textContent=ad&&!adGranted?'Kliknij „Odśwież”, aby zezwolić na odczyt historii z Allegro.':''
 $('pick').replaceChildren(...Object.entries(list).map(([id,a])=>new Option(a.name+' · '+id,id)))
 $('pick').value=n
 $('photo').src=p.photo||'icon.png';$('name').textContent=p.name;$('num').textContent=n
 $('status').textContent=summary(p)
 $('alias').textContent=p.alias&&p.alias!==n?'Powiązany numer · '+p.alias:''
 $('del').hidden=$('edit').hidden=!n
 $('sync').disabled=loading.has(n);$('sync').textContent=loading.has(n)?'Pobieranie…':'↻ Odśwież'
 if(savedId!==n)$('saved').textContent=''
 const {visible,additional}=timeline(p.rows)
 $('report').classList.toggle('checking',loading.has(n))
 $('report').textContent=loading.has(n)?'Aktualizuję status przesyłki…':p.checked?'Sprawdzono · '+fmt(p.checked):'Oczekiwanie na odczyt'
 if(stale&&!loading.has(n))$('report').textContent='Allegro Delivery · oczekiwanie na odczyt'
 if(ad&&!loading.has(n)&&!stale){
  const j=base.findIndex(([i])=>i===18)
  if(!p.count?.[j]&&p.checked){
   const saved=p.rows.some(row=>row.i===18)
   if(adGranted)$('adNote').textContent=p.adPartial?'Odczytano status bez daty. Historia zawiera wcześniejsze zdarzenia.':saved?'Nie odświeżono historii Allegro. Wyświetlam zapisane zdarzenia.':'Allegro Delivery · '+(p.outcomes?.[j]||'brak historii')
   $('report').textContent='Ostatnia próba · '+fmt(p.checked)+(saved&&p.adSuccess?' · Historia pobrana '+fmt(p.adSuccess):'')
  }
 }
 if(!ad&&!loading.has(n)&&$('shop').checked&&p.shopReport)$('report').textContent+=' · AliExpress: '+p.shopReport
 const sources=$('sources')
 sources.replaceChildren()
 pairs.forEach(([i,id],j)=>{
  const a=document.createElement('a')
  a.textContent=(i===15?'17TRACK':carriers[i][0])+(id!==n?' · '+id:'')+' ↗ · '+(stale?'oczekiwanie na odczyt':p.count?.[j]?'zdarzenia: '+p.count[j]:p.outcomes?.[j]||'brak odczytu')
  a.href=i===2?'https://inpost.pl/sledzenie-przesylek?number='+id:address(id,i)
  a.target='_blank'
  sources.append(a)
 })
 for(const r of additional){
  const detail=document.createElement('small')
  detail.textContent=fmt(r.t)+' · '+(r.i===15?'17TRACK':carriers[r.i][0])+' · '+label(r)
  sources.append(detail)
 }
 $('events').replaceChildren();points=[];dest=find(p.dest)
 manual=!!p.origin;start=manual?find(p.origin):null
 $('info').textContent=!dest?'Nie rozpoznano miasta docelowego – '+p.dest:manual&&!start?'Miejsce nadania poza mapą – '+p.origin:''
 for(let r of visible){
 let place=locationOf(r),c=scanCity(r);if(c&&isStage(r))points.push(c)
 let item=document.createElement('div'),b=document.createElement('b')
 b.textContent=fmt(r.t)+' · '+(r.i==='ali'?'AliExpress'+(r.also!=null?' + '+carriers[r.also][0]:''):carriers[r.i][0])
 item.append(b,label(r)+(place?' · '+place:''));$('events').append(item)
 if(c&&isStage(r))item.onclick=()=>{x=c[2];y=c[3];z=Math.max(100,z);draw()}
 }
 const named=visible.filter(r=>isStage(r)&&locationOf(r))
 manual=!!p.origin
 const from=p.origin||locationOf(named.at(-1)||{s:''})
 start=manual?find(from):named.length?scanCity(named.at(-1)):null
 restore()
}
window.addEventListener('focus',()=>{if(p&&zone!==Intl.DateTimeFormat().resolvedOptions().timeZone)show()})
async function load(){let data=await db.get(null);adGranted=await chrome.permissions?.contains?.(adPermission)||false;list=data.list||{};$('shop').checked=!!data.shop;n=n||data.selected||'';$('alerts').checked=data.alerts!==false;setIntervalUI(data.interval||60);show()}
$('pick').onchange=e=>{n=e.target.value;db.set({selected:n});show()}
const finishedChecks=new Map()
async function sync(id,manual=false,onOpen=false){
 if(loading.has(id))return
 loading.add(id);show()
 try{await chrome.runtime.sendMessage({n:id,manual,onOpen})}finally{finishedChecks.set(id,Date.now());loading.delete(id);await load()}
}
let draft,revision=0
function preview(value,msg){
 draft=value
 $('preview').hidden=!value
 $('preview').src=value||'icon.png'
 $('hint').textContent=msg
 $('save').disabled=false
}
async function picture(getImage){
 const ticket=++revision
 $('save').disabled=true
 $('hint').textContent='Odczytuję zdjęcie…'
 try{
  const blob=await getImage()
  if(!blob)throw Error()
  let bmp
  try{bmp=await createImageBitmap(blob)}
  catch(error){
   if(error.name!=='InvalidStateError')throw error
   const typical=/^image\/(png|jpeg|webp|gif|bmp|avif)$/i.test(blob.type)||/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(blob.name||'')
   throw {hint:typical?'Nie można otworzyć obrazu. Plik może być uszkodzony lub mieć błędne rozszerzenie.':'Nieobsługiwany format pliku. Wybierz zdjęcie, np. PNG, JPG lub WebP.'}
  }
  const a=document.createElement('canvas')
  a.width=a.height=200
  const ctx=a.getContext('2d'),scale=200/Math.max(bmp.width,bmp.height)
  ctx.fillStyle='white';ctx.fillRect(0,0,200,200)
  const w=bmp.width*scale,h=bmp.height*scale
  ctx.drawImage(bmp,(200-w)/2,(200-h)/2,w,h)
  bmp.close()
  if(ticket===revision)preview(a.toDataURL('image/jpeg',.9),'Zdjęcie gotowe. Kliknij Zapisz, aby zachować zmiany.')
 }catch(error){
  if(ticket===revision)preview(draft,error?.hint||'Nie udało się odczytać obrazu. Skopiuj obraz i użyj Ctrl+V lub wybierz plik.')
 }
}
$('choose').onclick=()=>$('file').click()
$('file').onchange=e=>{
 const file=e.target.files[0]
 if(file)picture(()=>file)
 e.target.value=''
}
function pastedFile(data){
 const files=Array.from(data?.files||[])
 if(!files.length){
  for(const item of Array.from(data?.items||[])){
   if(item.kind==='file'){
    const file=item.getAsFile()
    if(file)files.push(file)
   }
  }
 }
 return files.find(f=>f.type.startsWith('image/')||/\.(png|jpe?g|webp|bmp|gif|avif)$/i.test(f.name))||files[0]
}
// ClipboardItem can omit Windows file lists. Capture the native paste event
// inside the modal, without inserting clipboard text into the user's fields.
function nativeClipboardFile(){
 const sink=document.createElement('textarea')
 sink.style.cssText='position:fixed;opacity:0;width:1px;height:1px;pointer-events:none'
 const previous=document.activeElement
 let file
 sink.addEventListener('paste',e=>{
  e.preventDefault()
  e.stopPropagation()
  file=pastedFile(e.clipboardData)
 })
 $('form').append(sink)
 try{
  sink.focus({preventScroll:true})
  document.execCommand('paste')
 }catch{}finally{
  sink.remove()
  previous?.focus({preventScroll:true})
 }
 return file
}
$('paste').onclick=()=>picture(async()=>{
 const denied='Brak dostępu do schowka. Wklej zdjęcie skrótem Ctrl+V lub wybierz plik.'
 const ticket=revision
 let granted=false
 try{granted=await chrome.permissions.request({permissions:['clipboardRead']})}catch{}
 if(!granted)throw {hint:denied}
 if(ticket!==revision||!$('form').open)return
 const file=nativeClipboardFile()
 if(file)return file
 let items
 try{items=await navigator.clipboard.read()}catch{throw {hint:denied}}
 for(const item of items){
  const type=item.types.find(t=>t.startsWith('image/'))
  if(type)return item.getType(type)
 }
 throw {hint:'Przeglądarka nie udostępniła obrazu ani pliku. Spróbuj Ctrl+V, „Kopiuj obraz” w ShareX lub „Wybierz plik”.'}
})
document.addEventListener('paste',e=>{
 if(!$('form').open)return
 const file=pastedFile(e.clipboardData)
 if(file){e.preventDefault();picture(()=>file)}
})
function openForm(mode){
 $('distance').textContent=''
 revision++
 preview(mode===1?p.photo:null,'Możesz też wkleić obraz skrótem Ctrl+V.')
 $('number').disabled=mode===1;$('number').value=mode===1?n:''
 $('title').value=mode?p.name:'';$('dest').value=mode?p.dest:'';$('file').value='';$('origin').value=mode?p.origin||'':''
 $('route').value=mode?p.route??'0':'auto'
 $('other').value=mode?p.other??'1':''
 $('countryFilter').value=mode?p.countryFilter||'':''
 $('localOnly').checked=!!(mode&&p.localOnly)
 $('second').value=mode?p.second||'':''
 suggest();$('form').showModal();$('form').scrollTop=0
}
$('add').onclick=()=>openForm(0);$('edit').onclick=()=>openForm(1);$('sync').onclick=()=>manualSync(n)
$('origin').oninput=$('dest').oninput=e=>{let key=norm(e.target.value);$('towns').replaceChildren(...cities.filter(c=>(!$('countryFilter').value||c[1]===$('countryFilter').value)&&(norm(cityTitle(c)).startsWith(key)||norm(c[0]).startsWith(key))).slice(0,12).map(c=>new Option('',c[0]+', '+c[1])))}
document.querySelector('form').onsubmit=async e=>{
 e.preventDefault();let id=$('number').value.toUpperCase()
 if(list[id]&&!$('number').disabled)return alert('Ta paczka już jest na liście.')
 if($('save').disabled)return
 const photo=draft
 const route=$('route').value,other=$('other').value,second=other?$('second').value.toUpperCase():''
 const model={route,other,second,countryFilter:$('countryFilter').value,localOnly:$('localOnly').checked}
 const old=list[id]
 const changed=old&&JSON.stringify(links(id,old))!==JSON.stringify(links(id,model))
 const keep=old?.rows.filter(r=>r.i==='ali'||links(id,model).some(([i,num])=>i===r.i&&links(id,old).some(([j,num2])=>j===i&&num===num2)))||[]
 if(changed&&keep.length<old.rows.length&&!confirm('Usunąć skany odłączonego źródła? Pozostała historia zostanie zachowana.'))return
 await requestAD(id,model)
 list[id]={rows:[],...(changed?{rows:keep,extraPairs:[],shopReport:'',alias:'',checked:0}:old),...model,origin:$('origin').value.trim(),name:$('title').value.trim()||id,dest:$('dest').value.trim(),photo};n=id
 try{await db.set({list,selected:n})}catch{await load();alert('Nie udało się zapisać paczki. Sprawdź wolne miejsce w profilu przeglądarki.');return}
 $('form').close();confirmSaved(id);sync(id)
}
$('del').onclick=async()=>{if(confirm('Usunąć paczkę i historię?')){localStorage.removeItem('view:'+n);delete list[n];n='';await db.set({list,selected:''});show()}}
$('settings').onclick=()=>$('prefs').showModal()
function setIntervalUI(minutes){
 $('interval').value=String(minutes)
 const enabled=$('alerts').checked
 $('frequency').hidden=!enabled
 $('intervalHelp').textContent=enabled?'Wybraną przesyłkę sprawdzamy też po otwarciu i powrocie do karty. Po doręczeniu kończymy sprawdzanie. Przeglądarka musi działać. Podczas sprawdzania mogą otwierać się karty w tle.':'Automatyczne sprawdzanie i powiadomienia są wyłączone. Status możesz sprawdzić przyciskiem „Odśwież”.'
}
$('alerts').onchange=$('interval').onchange=()=>{
 const interval=Number($('interval').value)
 setIntervalUI(interval)
 return db.set({alerts:$('alerts').checked,interval})
}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
chrome.storage.onChanged.addListener(async(changes,area)=>{
 if(area!=='local')return
 const id=changes.openParcel?.newValue?.id
 if(id){
  n=id
  me=null
  if($('prefs').open)$('prefs').close()
 }
 await load()
 if(id)$('pick').closest('aside')?.scrollTo(0,0)
})
let dashboardReady=false
async function checkOnOpen(){
 if(!dashboardReady||document.hidden||!$('alerts').checked||$('form').open||$('prefs').open)return
 const id=n,item=list[id]
 if(!item||loading.has(id)||delivered(item)||Date.now()-(finishedChecks.get(id)??-Infinity)<10000)return
 if(!adGranted&&links(id,item).some(([i])=>i===18))return
 await sync(id,false,true)
}
function resumeDashboard(){
 checkOnOpen().catch(console.error)
}
document.addEventListener('visibilitychange',resumeDashboard)
window.addEventListener('pageshow',e=>{if(e.persisted)resumeDashboard()})
chrome.runtime.onMessage?.addListener(message=>{
 if(message?.type==='dashboard-open')resumeDashboard()
})
async function init(){
 await load()
 dashboardReady=true
 const initial=n
 await checkOnOpen()
 if(!$('alerts').checked)return
 // One check for existing single-source records after upgrading.
 if(adGranted&&$('alerts').checked){
  for(const id of Object.keys(list)){
   const item=list[id]
   if(id!==initial&&item&&!item.ad216&&!delivered(item)&&links(id,item).some(([i])=>i===18))await sync(id)
  }
 }
 const ids=Object.keys(list).filter(id=>id!==initial&&!delivered(list[id])&&autoCN(id,list[id])&&!list[id].cnAttempt)
 if(ids.includes(n))ids.unshift(...ids.splice(ids.indexOf(n),1))
 for(const id of ids)if(list[id]&&!delivered(list[id])&&!list[id].cnAttempt)await sync(id)
}
init().catch(()=>alert('Nie udało się dokończyć odczytu. Otwórz ponownie rozszerzenie.'))

$('first').onclick=()=>openForm(0)
$('route').add(new Option('Rozpoznaj po numerze','auto'))
$('other').add(new Option('Dobierz automatycznie',''))
carriers.forEach(([name],i)=>{for(const key of ['route','other'])$(key).add(new Option(name,String(i)))})
function suggest(){
 const val=$('number').value.toUpperCase(),id=$('route').value==='auto'?detect(val):+$('route').value
 $('second').hidden=!$('other').value
 $('only').hidden=!!$('countryFilter').value||!!$('other').value||[0,12,13,14,18].includes(id)
 const names=links(val,{countryFilter:$('countryFilter').value,localOnly:$('localOnly').checked,route:$('route').value,other:$('other').value,second:$('second').value}).map(([i])=>carriers[i][0]+(i>2&&i!==15&&i!==18?' przez 17TRACK':''))
 if(names.includes('Allegro Delivery')&&!adGranted)names.push('Po zapisaniu przeglądarka poprosi o dostęp do allegro.pl.')
 $('guess').textContent=($('route').value==='auto'?'Sugestia · sprawdź przed zapisem. ':'')+names.join(' + ')
}
const countries=new Intl.DisplayNames(['pl'],{type:'region'})
for(const code of [...new Set(cities.map(c=>c[1]))].sort((a,b)=>a===b?0:a==='PL'?-1:b==='PL'?1:countries.of(a).localeCompare(countries.of(b),'pl')))$('countryFilter').add(new Option(countries.of(code),code))
for(const k of ['countryFilter','number','route','other','second','localOnly'])$(k).oninput=suggest

function locate(form){
 const button=$(form?'near':'locate'),msg=$(form?'distance':'gps')
 msg.hidden=false;msg.textContent='Ustalam pozycję…';button.disabled=true
 function fail(e){
  button.disabled=false
  msg.textContent=e.code===1?'Brak zgody na lokalizację. Sprawdź Edge i ustawienia lokalizacji systemu.':'Brak pozycji. Sprawdź lokalizację w systemie i spróbuj ponownie.'
  if(!form)setTimeout(()=>{if(!button.disabled)msg.hidden=true},6500)
 }
 if(!navigator.geolocation)return fail({})
 const ticket=revision
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
  button.disabled=false
  if(form){
   if(ticket!==revision||!$('form').open)return
   const km=a=>{const d=Math.PI/180;return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((a[3]-c.latitude)*d/2)**2+Math.cos(c.latitude*d)*Math.cos(a[3]*d)*Math.sin((a[2]-c.longitude)*d/2)**2)))}
   let best=null,dist=Infinity
   for(const a of cities){if($('countryFilter').value&&a[1]!==$('countryFilter').value)continue;let k=km(a);if(k<dist){dist=k;best=a}}
   $('dest').value=best[0]+', '+best[1]
   msg.textContent='Sprawdź miasto przed zapisem. Odległość od centrum ok. '+dist.toFixed(1)+' km.'
  }else{
   me=['Twoja pozycja','',c.longitude,c.latitude,c.accuracy]
   x=c.longitude;y=c.latitude;z=155;draw()
   msg.textContent='Ukryj moją pozycję ×';msg.onclick=()=>{me=null;msg.hidden=true;fit()}
  }
 },fail,{enableHighAccuracy:true,maximumAge:0,timeout:14000})
}
$('locate').onclick=()=>locate(false)
$('near').onclick=()=>locate(true)

function showVehicle(xy,boxes){
 const icon=$('vehicle'),note=$('estimate')
 $('arrival').hidden=true
 $('customs').hidden=true
 icon.hidden=true
 note.textContent=''
 cv.title=''
 const row=currentStage(p),origin=points[0]||start
 if(!row||destinationParcel(p))return
 const status=label(row)
 if(['Dotarcie do urzędu celnego','Rozpoczęto odprawę importową','Odprawa importowa zakończona','Rozpoczęto odprawę eksportową','Odprawa eksportowa zakończona'].includes(status)){
  const card=$('customs')
  card.querySelector('b').textContent=status
  const badge=card.querySelector('canvas').getContext('2d')
  badge.setTransform(2,0,0,2,0,0)
  badge.clearRect(0,0,42,42)
  drawParcelBadge(badge,21,21)
  card.hidden=false
  return
 }
 if(status===airportArrival){
  showArrival(row,origin,xy,boxes)
  return
 }
 if((status===linehaulArrival||status===linehaulDeparture)&&!scanCity(row)){
  note.textContent=status+' · Brak lokalizacji skanu'
  return
 }
 if(!origin||!dest)return
 const flight=status==='Opuszczenie kraju nadania'
 const waiting=status==='Oczekiwanie na lot'
 const van=transportIcon(row)==='van.png'
 if(!flight&&!waiting&&!van)return
 const [a,b]=xy(origin),[u,v]=xy(dest)
 const bend=Math.min(h*.22,Math.abs(a-u)*.3)
 const hours=Math.max(0,(Date.now()-row.t)/3600000)||0
 const t=flight?Math.min(.75,hours/15,hours/20+.15):0
 const cx=a+(u-a)*t,cy=b+(v-b)*t-2*bend*t*(1-t)
 const size=w<600?40:54
 if(cx<0||cx>w||cy<0||cy>h)return
 const dx=u<a?-1:1
 const positions=flight?[[0,-13],[0,-39],[0,38],[-42,-25],[42,-25]]:[[dx*36,-24],[-dx*36,-24],[dx*40,25],[-dx*40,25],[0,-44],[0,45],[dx*65,0],[-dx*65,0]]
 for(const radius of [54,76,98,120,145])for(let i=0;i<16;i++){const angle=i*Math.PI/8;positions.push([dx*radius*Math.cos(angle),-radius*Math.sin(angle)])}
 if(flight)positions.sort((a,b)=>Math.abs(a[0])*5+Math.abs(a[1])-Math.abs(b[0])*5-Math.abs(b[1]))
 const avoid=[...boxes,[w-68,6,68,235],[0,h-94,260,94],...[origin,dest,start].filter(Boolean).map(c=>{const [i,j]=xy(c);return [i-11,j-11,22,22]})]
 for(const [ox,oy] of positions){
  const l=cx+ox-size/2,k=cy+oy-size/2
  if(l<1||k<4||l+size>w||k+size>h||avoid.some(([i,j,L,H=56])=>l+size-3>i&&l+3<i+L&&k+size-4>j&&k+1<j+H))continue
  icon.className=van?'van':flight?'jet flying':'jet'
  Object.assign(icon.style,{left:l+'px',top:k+'px',width:size+'px',height:size+'px',transform:u>a?'scaleX(-1)':'none'})
  icon.hidden=false
  note.textContent=flight?'Pozycja szacunkowa · czekamy na kolejny skan':waiting?'Oczekiwanie na lot':'Transport drogowy · symbol etapu'
  cv.title=flight?'Orientacyjny przebieg transportu – oczekiwanie na aktualizację':note.textContent
  break
 }
}
setInterval(()=>{if(!document.hidden&&currentStage(p)&&label(currentStage(p))==='Opuszczenie kraju nadania')draw()},60000)

$('shop').onchange=async()=>{
 const input=$('shop'),origins=['https://*.aliexpress.com/*']
 input.disabled=true
 try{
  const requested=input.checked
  const enabled=requested&&await chrome.permissions.request({origins})
  await db.set({shop:enabled})
  if(!enabled)await chrome.permissions.remove({origins})
  input.checked=enabled
  $('shopHelp').textContent=requested&&!enabled?'Brak zgody na dostęp do AliExpress. Sprawdzanie sklepu jest wyłączone.':''
  input.disabled=false
  if(enabled)for(const id of Object.keys(list))if(input.checked&&list[id]&&!delivered(list[id])&&links(id,list[id]).some(([i])=>i===0))await sync(id)
 }catch{input.checked=!!(await db.get('shop')).shop;$('shopHelp').textContent='Nie udało się zmienić dostępu do AliExpress.'}
 finally{input.disabled=false}
}

function showArrival(row,origin,xy,boxes){
 const card=$('arrival'),city=scanCity(row)
 card.hidden=false
 const W=card.offsetWidth,H=card.offsetHeight
 const clamp=(v,max)=>Math.max(6,Math.min(v,max-6))
 const avoid=[...boxes,[w-68,0,68,252],[0,h-106,280,106]]
 const fits=(x,y)=>x>=6&&y>=6&&x+W<=w-6&&y+H<=h-6&&!avoid.some(([a,b,c,d=56])=>x+W+8>a&&x<a+c+8&&y+H+8>b&&y<b+d+8)
 const put=(x,y)=>Object.assign(card.style,{left:Math.round(x)+'px',top:Math.round(y)+'px'})
 if(origin&&dest){
  const [a,b]=xy(origin),[u,v]=xy(dest)
  const bend=Math.min(h*.22,Math.abs(a-u)*.3)
  for(const t of city?[0]:[.78,.71,.64,.57,.5]){
   const [cx,cy]=city?xy(city):[a+(u-a)*t,b+(v-b)*t-2*bend*t*(1-t)]
   if(cx<0||cx>w||cy<0||cy>h)continue
   const x=clamp(cx-W/2,w-W)
   for(const y of [cy-H-10,cy+10,cy-H-80,cy+80])if(fits(x,y))return put(x,y)
  }
 }
 for(const y of [14,h-H-48,h*.32,h*.55])for(const x of [(w-W)/2,12,w-W-80])if(fits(x,y))return put(x,y)
 put(clamp((w-W)/2,w-W),clamp(h-H-28,h-H))
}

function drawParcelBadge(ctx,x,y){
 if(typeof parcelArt!=='undefined'&&parcelArt.complete&&parcelArt.naturalWidth){
  ctx.drawImage(parcelArt,x-21,y-21,42,42)
  return
 }
 ctx.save()
 ctx.translate(x,y)
 function face(color,...pts){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.moveTo(...pts[0])
  for(const pt of pts.slice(1))ctx.lineTo(...pt)
  ctx.closePath()
  ctx.fill()
 }
 face('#ffbf66',[-17,-9],[0,-1],[0,18],[-17,9])
 face('#ce7533',[0,-1],[17,-9],[17,9],[0,18])
 face('#ffe1a0',[-17,-9],[0,-17],[17,-9],[0,-1])
 face('#eda043',[-11,-12],[-6,-14],[11,-6],[6,-4])
 face('#ffcf7e',[6,-4],[11,-6],[11,1],[6,4])
 face('#fff7e6',[-14,-3],[-5,1],[-5,8],[-14,4])
 face('#465064',[-12,0],[-7,2],[-7,3],[-12,1])
 ctx.restore()
}
