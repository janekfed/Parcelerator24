// Runs in the selected tracking tab. Return no address, order details or page text.
function sellerEvent(){
 if(location.protocol!=='https:'||!/(^|\.)aliexpress\.com$/i.test(location.hostname))return
 const text=document.body.innerText.replace(/\s+/g,' ')
 const ids=[...text.matchAll(/(?:Numer do śledzenia|Numer śledzenia|Tracking (?:number|no\.?))\s*[:：]?\s*([A-Z0-9]{6,35})\b/gi)]
 if(ids.length!==1)return
 const events=[]
 const stages=[
  [/sprzedawca wysłał przesyłkę|(?:the )?seller (?:has )?shipped (?:your |the )?(?:package|order)/iu,'Sprzedawca zgłosił wysyłkę'],
  [/(?:paczka dotarła na lokalne lotnisko|przesyłka dotarła na lokalne lotnisko|(?:package |parcel )?(?:has )?arrived at (?:the )?local airport)/iu,'Paczka dotarła na lokalne lotnisko'],
  [/paczka opuściła kraj(?:\/region)? nadania|departed from departure country\/region/iu,'Opuszczenie kraju nadania'],
  [/oczekiwanie na lot|awaiting flight/iu,'Oczekiwanie na lot'],
  [/zakończono eksportową odprawę celną|export customs clearance complete/iu,'Odprawa eksportowa zakończona'],
  [/rozpoczęto eksportową odprawę celną|export customs clearance started/iu,'Rozpoczęto odprawę eksportową'],
  [/zakończono importową odprawę celną|import customs clearance complete/iu,'Odprawa importowa zakończona'],
  [/rozpoczęto importową odprawę celną|import customs clearance started/iu,'Rozpoczęto odprawę importową'],
  [/w drodze do kraju docelowego|on the way to (?:the )?destination country/iu,'W drodze do kraju docelowego']
 ]
 const datePattern=/\.?\s*(?:\p{L}{2,12}\.?\s*[|,]\s*)?(\p{L}{3,4})\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?\s+(\d\d?):(\d\d)\b/u
 const months='jan feb mar apr may jun jul aug sep oct nov dec sty lut mar kwi maj cze lip sie wrz paź lis gru'.split(' ')
 const now=new Date()
 for(const [pattern,s] of stages){
  const re=new RegExp('(?:'+pattern.source+')'+datePattern.source,'giu')
  for(const [,mon,day,year,h,m] of text.matchAll(re)){
   const month=months.indexOf(mon.toLowerCase().slice(0,3))%12
   if(month<0||+h>23||+m>59)continue
   const date=new Date(year?+year:now.getFullYear(),month,+day,+h,+m)
   if(!year&&date-now>86400000)date.setFullYear(date.getFullYear()-1)
   if(date.getMonth()!==month||date-now>86400000)continue
   events.push({i:'ali',s,t:+date})
  }
 }
 if(!events.length)return
 events.sort((a,b)=>b.t-a.t)
 return {n:ids[0][1].toUpperCase(),t:events[0].t,rows:events}
}
function sellerRows(event){
 return event.rows||[{i:'ali',s:'Sprzedawca zgłosił wysyłkę',t:event.t}]
}
async function fromSeller(tab){
 if(!/^https:\/\/(?:[\w-]+\.)*aliexpress\.com\//i.test(tab?.url||''))return openTracker()
 const event=await chrome.scripting.executeScript({target:{tabId:tab.id},func:sellerEvent}).then(a=>a[0]?.result).catch(()=>null)
 const {list={}}=await db.get('list')
 const id=event?.n
 if(!event||!Object.hasOwn(list,id)){
  await chrome.notifications.create('seller-help',{type:'basic',iconUrl:'icon.png',title:'Parcelerator24',message:'Nie znaleziono jednoznacznego wpisu wysyłki dla zapisanej paczki. Otwórz szczegóły śledzenia jednej przesyłki.'}).catch(()=>{})
  return openTracker()
 }
 const p=list[id]
 p.rows=mergeShopScans([...p.rows,...sellerRows(event)])
 await db.set({list})
 return openTracker(id)
}

// Limit the lookup to the first page of recent orders. Never click order actions.
function orderLinks(){
 const links=new Set()
 for(const a of document.querySelectorAll('a[href]')){
  let u
  try{u=new URL(a.href)}catch{continue}
  if(u.protocol!=='https:'||!/(^|\.)aliexpress\.com$/.test(u.hostname))continue
  const tracking=/\/(?:p\/)?tracking(?:\/|\.|$)/i.test(u.pathname)
  if(!tracking&&!/order\/detail|orderdetail/i.test(u.pathname))continue
  const id=u.searchParams.get('tradeOrderId')||u.searchParams.get('orderId')
  if(/^\d{8,25}$/.test(id))links.add('https://www.aliexpress.com/p/tracking/index.html?tradeOrderId='+id)
 }
 const text=document.body?.innerText||''
 for(const m of text.matchAll(/(?:Order ID|Numer zamówienia|ID zamówienia)\s*[:：]\s*(\d{8,25})\b/gi)){
  links.add('https://www.aliexpress.com/p/tracking/index.html?tradeOrderId='+m[1])
 }
 return [...links].slice(0,8)
}
async function shopPage(url,func){
 const tab=await chrome.tabs.create({active:false,url})
 let last
 try{
  for(let i=0;i<10;i++){
   await new Promise(resolve=>setTimeout(resolve,850))
   const t=await chrome.tabs.get(tab.id)
   if(t.active)return {reason:'karta przejęta'}
   if(!/^https:\/\/(?:[\w-]+\.)*aliexpress\.com\//i.test(t.url||''))continue
   if(/\/(?:login|signin|sign-in|passport)|^https:\/\/(?:login|passport)\./i.test(t.url))return {reason:'wymagane logowanie'}
   if(/captcha|punish|challenge/i.test(t.url))return {reason:'wymagana weryfikacja'}
   const result=await chrome.scripting.executeScript({target:{tabId:tab.id},func}).catch(()=>[])
   last=result[0]?.result
   if(Array.isArray(last)?last.length:last?.n)return {value:last}
  }
  return {reason:'brak rozpoznanych danych'}
 }finally{
  const t=await chrome.tabs.get(tab.id).catch(()=>null)
  if(t&&!t.active&&/^https:\/\/(?:[\w-]+\.)*aliexpress\.com\//i.test(t.url||''))await chrome.tabs.remove(tab.id).catch(()=>{})
 }
}
let recent
async function autoSeller(ids){
 if(!await chrome.permissions.contains({origins:['https://*.aliexpress.com/*']}))return {reason:'brak uprawnienia'}
 if(!recent||Date.now()-recent.time>120000){
  const orders=await shopPage('https://www.aliexpress.com/p/order/index.html',orderLinks)
  if(!orders.value)return orders
  recent={time:Date.now(),links:orders.value,events:new Map()}
 }
 const cache=recent
 for(const url of cache.links){
  if(!(await db.get('shop')).shop)return {reason:'wyłączono'}
  if(!cache.events.has(url)){
   const r=await shopPage(url,sellerEvent)
   if(r.reason&&r.reason!=='brak rozpoznanych danych')return r
   cache.events.set(url,r.value)
  }
  const evt=cache.events.get(url)
  if(evt&&ids.includes(evt.n))return {rows:sellerRows(evt),reason:'odczytano historię'}
 }
 return {reason:'brak dopasowania w ostatnich zamówieniach'}
}
