importScripts("allegro.js")
importScripts('carriers.js')
importScripts('seller.js')
const db=chrome.storage.local
const dashboard=chrome.runtime.getURL('index.html')
let pendingTab, opening=Promise.resolve()
async function openDashboard(id){
 const saved=await db.get('list')
 if(id&&Object.hasOwn(saved.list||{},id)){
  await db.set({selected:id,openParcel:{id,token:crypto.randomUUID()}})
 }
 const tabs=await chrome.tabs.query({url:dashboard}).catch(()=>[])
 let tab=tabs.find(t=>t.active)||tabs[0]
 if(!tab&&pendingTab){
  const recent=await chrome.tabs.get(pendingTab).catch(()=>null)
  if(recent&&(recent.url===dashboard||recent.pendingUrl===dashboard||(!recent.url&&recent.status==='loading')))tab=recent
 }
 if(!tab&&chrome.runtime.getContexts){
  const [ctx]=await chrome.runtime.getContexts({contextTypes:['TAB'],documentUrls:[dashboard]})
  if(ctx)tab=await chrome.tabs.get(ctx.tabId).catch(()=>null)
 }
 const alreadyActive=tab?.active
 if(tab)tab=await chrome.tabs.update(tab.id,{active:true}).catch(()=>null)
 if(!tab)tab=await chrome.tabs.create({url:dashboard,active:true})
 pendingTab=tab.id
 const win=await chrome.windows.get(tab.windowId)
 await chrome.windows.update(tab.windowId,win.state==='minimized'?{state:'normal',focused:true}:{focused:true})
 if(alreadyActive&&!id)chrome.runtime.sendMessage?.({type:'dashboard-open'}).catch(()=>{})
}
function openTracker(id){
 opening=opening.then(()=>openDashboard(id)).catch(console.error)
 return opening
}
chrome.action.onClicked.addListener(tab=>{queue=queue.then(()=>fromSeller(tab)).catch(console.error)})
chrome.notifications.onClicked.addListener(key=>{
 openTracker(key.startsWith('parcel:')?key.slice(7):'').then(()=>chrome.notifications.clear(key))
})
function extract(text,n,i){
 let lines=text.split('\n').map(s=>s.trim()).filter(Boolean), rows=[]
 if(!text.includes(n))return rows
 lines.forEach((s,k)=>{
 if(!i && /^\d{4}-\d\d-\d\d \d\d:\d\d(?::\d\d)? (?:GMT|UTC)[+-]/.test(s)){
 let j=k-1; if(/^Carrier note:/i.test(lines[j]))j--
 if(lines[j]&&Number.isFinite(Date.parse(s)))rows.push({t:Date.parse(s),s:lines[j],i})
 }
 if(i){
 let m=s.match(/^(\d{4}-\d\d-\d\d)\s+(\d\d:\d\d:\d\d)\s+([^\t]+)(?:\t(.+))?/)
 if(m){let utc=Date.parse(m[1]+'T'+m[2]+'Z'),z=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',hour:'2-digit',hourCycle:'h23'});if(Number.isFinite(utc))rows.push({t:utc-((+z.format(utc)-new Date(utc).getUTCHours()+24)%24)*36e5,s:m[3],place:m[4]||'',i})}
 }
 })
 return rows
}
async function read(n,i){
 let alias,reason='przekroczono czas odczytu'
 const tab=await chrome.tabs.create({active:false,url:address(n,i)})
 try{
 for(let k=0;k<23;k++){
 await new Promise(r=>setTimeout(r,1100))
 const current=await chrome.tabs.get(tab.id)
 if(current.active)return {rows:[],reason:'karta przejęta'}
 if(!current.url?.startsWith(new URL(address(n,i)).origin+'/'))continue
 let text=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>document.body?.innerText||''}).then(a=>a[0]?.result||'').catch(()=>'')
 if(/captcha|verify you are human|potwierdź.{0,12}człowiekiem/i.test(text))return {rows:[],reason:'wymagana weryfikacja'}
 if(text.includes(n)){
  reason='nie rozpoznano historii'
  if(i===0)alias=associatedNumber(text,n)||alias
 }
 const rows=i<2?extract(text,n,i):parse17(text,n,i)
 if(i===0&&!rows.length&&k>=5&&text.includes(n)&&/No tracking updates yet/i.test(text))return {rows:[],alias,reason:'brak skanów'}
 if(rows.length)return {rows,country:i===0?text.match(/(?:^|\n)Origin\s*\n([^\n]+)/)?.[1]?.trim():null,alias}
 }
 return {rows:[],alias,reason}
 }finally{let t=await chrome.tabs.get(tab.id).catch(()=>null);if(t&&!t.active&&t.url?.startsWith(new URL(address(n,i)).origin+'/'))await chrome.tabs.remove(tab.id).catch(()=>{})}
}
async function source([i,n],lastScan=0,origin){
 if(i===18)return readAllegro(n,lastScan,origin)
 if(i===2){
 const res=await fetch('https://api-shipx-pl.easypack24.net/v1/tracking/'+n,{credentials:'omit',signal:AbortSignal.timeout(15000)})
 if(!res.ok)return {rows:[],reason:res.status===404?'nie znaleziono numeru':'HTTP '+res.status}
 return {rows:parseIn(await res.json(),n)}
 }
 return read(n,i)
}
const busy=new Set()
async function notifyParcel(n,p,latest){
 await chrome.notifications.create('parcel:'+n,{type:'basic',iconUrl:transportIcon(latest),title:p.name,message:label(latest)})
}
async function update(n,automatic=false,observed,origin,onOpen=false){
 if(!/^[A-Z0-9]{6,35}$/.test(n)||busy.has(n))return
 busy.add(n)
 try{
 const before=(await db.get('list')).list?.[n]
 if(!before)return
 if(onOpen&&(delivered(before)||(await db.get("alerts")).alerts===false))return
 const key='deliveryPending:'+n
 if(automatic&&delivered(before)){
  const latest=currentStage(before)
  if((await db.get(key))[key]===latest.t){
   await notifyParcel(n,before,latest)
   await db.remove(key)
  }
  return
 }
 const pairs=links(n,before)
 const results=await Promise.all(pairs.map(pair=>observed&&pair[0]===18&&pair[1]===n?observed:source(pair,before.rows.find(r=>r.i===18)?.t||0,origin).catch(()=>({rows:[],reason:'błąd odczytu'}))))
 const alias=results.find(r=>r.alias)?.alias||before.alias
 const extra=extraPairs(n,before,pairs,alias)
 const hasScan=r=>isStage(r)&&!preAdvice(r)&&r.i!=='ali'
 const fallback=before.route==='auto'&&!before.countryFilter&&!before.localOnly&&!before.other&&!pairs.some(([i])=>i===15||i===18)
 if(fallback&&!results.some(r=>r.rows.some(hasScan))&&
   (!before.rows.some(hasScan)||before.extraPairs?.some(([i,id])=>i===15&&id===n)))extra.push([15,n])
 const more=await Promise.all(extra.map(pair=>source(pair).catch(()=>({rows:[],reason:'błąd odczytu'}))))
 results.push(...more)
 let shop
 if(pairs.some(([i])=>i===0)&&!before.countryFilter&&!before.localOnly&&(await db.get('shop')).shop&&
 !delivered(before)){
  shop=await autoSeller([...pairs,...extra].map(([,id])=>id)).catch(()=>({reason:'błąd odczytu'}))
  if(!(await db.get('shop')).shop)shop=null
 }
 const {list={},alerts=true}=await db.get(['list','alerts']),p=list[n]
 if(!p||JSON.stringify(links(n,p))!==JSON.stringify(pairs))return
 if(autoCN(n,p))p.cnAttempt=Date.now()
 const previous=currentStage(p)
 const adIndex=pairs.findIndex(([i])=>i===18)
 if(adIndex>=0){
  const result=results[adIndex]
  p.ad216=result.reason!=='wymagana zgoda na odczyt Allegro'
  p.adPartial=!!result.status&&!result.rows.length
  if(result.rows.length){delete p.adStatus;p.adSuccess=Date.now()}
  else if(result.status)p.adStatus=result.status
 }else delete p.adStatus
 p.sourceIds=pairs.map(([i])=>i)
 p.extraPairs=extra
 p.shopReport=shop?.reason||''
 let all=[...p.rows,...results.flatMap(r=>r.rows),...(shop?.rows||[])]
 const eventKey=r=>[Math.floor(r.t/60000),label(r).toLowerCase(),r.place||''].join('|')
 const primary=new Set(all.filter(r=>r.i!==15).map(eventKey))
 all=all.filter(r=>r.i!==15||!primary.has(eventKey(r)))
 p.rows=mergeShopScans(all)
 p.country=results.find(r=>r.country)?.country||p.country
 p.alias=results.find(r=>r.alias)?.alias||p.alias;p.outcomes=results.map(r=>r.reason||'brak odczytu');p.count=results.map(r=>r.rows.length);p.checked=Date.now()
 const latest=currentStage(p)
 const changed=alerts&&previous&&latest&&(latest.t>previous.t||preAdvice(previous)||previous.s==='Sprzedawca zgłosił wysyłkę'||(label(previous)===linehaulArrival&&label(latest)===airportArrival))&&label(latest)!==label(previous)
 const finalNotice=changed&&delivered(p)
 await db.set(finalNotice?{list,[key]:latest.t}:{list})
 if(changed)await notifyParcel(n,p,latest)
 if(finalNotice)await db.remove(key)
 }finally{busy.delete(n)}
}
let queue=Promise.resolve()
const pendingChecks=new Map()
function run(n,automatic=false,origin,onOpen=false){
 if(pendingChecks.has(n))return pendingChecks.get(n)
 const job=queue.then(()=>update(n,automatic,null,origin,onOpen)).catch(console.error).finally(()=>pendingChecks.delete(n))
 pendingChecks.set(n,job)
 return queue=job
}
chrome.runtime.onMessage.addListener(({n,manual,onOpen},sender,reply)=>{
 if(!n)return
 run(n,false,manual&&sender.url?.startsWith(dashboard)?sender.tab:null,onOpen).then(()=>reply(true))
 return true
})
chrome.alarms.onAlarm.addListener(async alarm=>{
 if(alarm.name!=='sync')return
 const saved=await db.get(null)
 for(const [n,p] of Object.entries(saved.list||{})){
  if(delivered(p)&&!saved['deliveryPending:'+n])continue
  if((await db.get('alerts')).alerts===false)break
  await run(n,true)
 }
})
let scheduling=Promise.resolve()
function schedule(){
 scheduling=scheduling.then(async()=>{
  const {alerts=true,interval}=await db.get(['alerts','interval'])
  if(!alerts)return chrome.alarms.clear('sync')
  const periodInMinutes=[15,60,180,360].includes(interval)?interval:60
  const existing=await chrome.alarms.get('sync')
  if(existing?.periodInMinutes!==periodInMinutes)await chrome.alarms.create('sync',{periodInMinutes})
 }).catch(console.error)
 return scheduling
}
chrome.runtime.onStartup.addListener(schedule)
chrome.runtime.onInstalled?.addListener(schedule)
chrome.storage.onChanged.addListener((c,area)=>{if(area==='local'&&(c.alerts||c.interval))schedule()})

// Read only a matching, user-opened tracking page. Never close this tab.
chrome.tabs?.onUpdated?.addListener(async (id,change,tab)=>{
 if(change.status!=='complete'||!tab.active||!tab.url?.startsWith('https://allegro.pl/allegrodelivery/sledzenie-paczki?'))return
 const n=new URL(tab.url).searchParams.get('numer')
 if(!n||busy.has(n)||!/^AD0[A-Z0-9]{14}$/.test(n))return
 const {list={},alerts=true}=await db.get(['list','alerts'])
 const item=list[n]
 if(!alerts||!item||delivered(item)||!links(n,item).some(([i,num])=>i===18&&num===n))return
 if((await chrome.windows.get(tab.windowId)).type!=='normal')return
 const match=t=>t.url===tab.url
 const observed=await inspectAllegro(n,tab,'manual',match).catch(()=>null)
 if(!observed?.rows.length&&!observed?.status)return
 queue=queue.then(()=>update(n,true,observed)).catch(console.error)
})
