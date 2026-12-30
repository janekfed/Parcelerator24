importScripts('carriers.js')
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
 if(tab)tab=await chrome.tabs.update(tab.id,{active:true}).catch(()=>null)
 if(!tab)tab=await chrome.tabs.create({url:dashboard,active:true})
 pendingTab=tab.id
 const win=await chrome.windows.get(tab.windowId)
 await chrome.windows.update(tab.windowId,win.state==='minimized'?{state:'normal',focused:true}:{focused:true})
}
function openTracker(id){
 opening=opening.then(()=>openDashboard(id)).catch(console.error)
 return opening
}
chrome.action.onClicked.addListener(()=>openTracker())
chrome.notifications.onClicked.addListener(key=>{
 openTracker(key.startsWith('parcel:')?key.slice(7):'').then(()=>chrome.notifications.clear(key))
})
function extract(text,n,i){
 let lines=text.split('\n').map(s=>s.trim()).filter(Boolean), rows=[]
 if(!text.includes(n))return rows
 lines.forEach((s,k)=>{
 if(!i && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d GMT[+-]/.test(s)){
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
 const tab=await chrome.tabs.create({active:false,url:address(n,i)})
 try{
 for(let k=0;k<23;k++){
 await new Promise(r=>setTimeout(r,1100))
 const current=await chrome.tabs.get(tab.id)
 if(current.active)throw Error('Karta przejęta')
 if(!current.url?.startsWith(new URL(address(n,i)).origin+'/'))continue
 let text=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>document.body?.innerText||''}).then(a=>a[0]?.result||'').catch(()=>'')
 if(i===0&&text.includes(n)&&/No tracking updates yet/i.test(text))return {rows:[]}
 const rows=i<2?extract(text,n,i):parse17(text,n,i)
 if(rows.length)return {rows,country:i===0?text.match(/(?:^|\n)Origin\s*\n([^\n]+)/)?.[1]?.trim():null,alias:text.match(/Latest Tracking Number:\s*([A-Z0-9]+)/i)?.[1]}
 }
 return {rows:[]}
 }finally{let t=await chrome.tabs.get(tab.id).catch(()=>null);if(t&&!t.active&&t.url?.startsWith(new URL(address(n,i)).origin+'/'))await chrome.tabs.remove(tab.id).catch(()=>{})}
}
async function source([i,n]){
 if(i===2){
 const res=await fetch('https://api-shipx-pl.easypack24.net/v1/tracking/'+n,{credentials:'omit',signal:AbortSignal.timeout(15000)})
 if(!res.ok)return {rows:[]}
 return {rows:parseIn(await res.json(),n)}
 }
 return read(n,i)
}
const busy=new Set()
async function notifyParcel(n,p,latest){
 await chrome.notifications.create('parcel:'+n,{type:'basic',iconUrl:transportIcon(latest),title:p.name,message:label(latest)})
}
async function update(n,automatic=false){
 if(!/^[A-Z0-9]{6,35}$/.test(n)||busy.has(n))return
 busy.add(n)
 try{
 const before=(await db.get('list')).list?.[n]
 if(!before)return
 const key='deliveryPending:'+n
 if(automatic&&delivered(before)){
  const latest=before.rows.find(isStage)
  if((await db.get(key))[key]===latest.t){
   await notifyParcel(n,before,latest)
   await db.remove(key)
  }
  return
 }
 const pairs=links(n,before)
 const results=await Promise.all(pairs.map(pair=>source(pair).catch(()=>({rows:[]}))))
 const {list={},alerts=true}=await db.get(['list','alerts']),p=list[n]
 if(!p||JSON.stringify(links(n,p))!==JSON.stringify(pairs))return
 if(autoCN(n,p))p.cnAttempt=Date.now()
 const previous=p.rows.find(isStage)
 let all=[...p.rows,...results.flatMap(r=>r.rows)]
 p.rows=[...new Map(all.map(r=>[[r.i,r.t,r.s].join('|'),r])).values()].sort((a,b)=>b.t-a.t)
 p.country=results.find(r=>r.country)?.country||p.country
 p.alias=results.find(r=>r.alias)?.alias||p.alias;p.count=results.map(r=>r.rows.length);p.checked=Date.now()
 const latest=p.rows.find(isStage)
 const changed=alerts&&previous&&latest?.t>previous.t&&label(latest)!==label(previous)
 const finalNotice=changed&&delivered(p)
 await db.set(finalNotice?{list,[key]:latest.t}:{list})
 if(changed)await notifyParcel(n,p,latest)
 if(finalNotice)await db.remove(key)
 }finally{busy.delete(n)}
}
let queue=Promise.resolve()
function run(n,automatic=false){return queue=queue.then(()=>update(n,automatic)).catch(console.error)}
chrome.runtime.onMessage.addListener(({n},sender,reply)=>{run(n).then(()=>reply(true));return true})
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
