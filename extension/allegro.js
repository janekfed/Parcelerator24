function allegroPage(number,open,submit){
 if(location.origin!=='https://allegro.pl'||location.pathname.replace(/\/$/,'')!=='/allegrodelivery/sledzenie-paczki')return
 const query=new URL(location.href).searchParams.get('numer')
 if(query&&query.toUpperCase()!==number)return
 const body=(document.body?.innerText||'').replace(/[\u00a0\u202f]/g,' ')
 const field=document.querySelector?.('main input:not([type=hidden]):not([type=submit])')
 if(field?.value.trim()&&field.value.trim().toUpperCase()!==number)return {reason:'formularz zawiera inny numer'}
 const matching=Array.from(document.querySelectorAll('input')).some(el=>el.value.trim().toUpperCase()===number)||body.split(/\s+/).includes(number)
 if(!matching&&query!==number)return
 const dialog=document.querySelector?.('[role=dialog],dialog[open]')
 const content=/historia przesyłki/i.test(dialog?.innerText)?dialog.innerText:body
 const history=content.match(/(?:^|\n)\s*historia\s+przesyłki\s+([\s\S]*?)(?:\s*Zamknij\b|$)/i)
 if(history&&history[1].trim())return {text:history[1].slice(0,20000)}
 const main=document.querySelector?.('main')
 const status=main?.querySelector('h6')?.innerText.trim().slice(0,200)||body.match(/(?:^|\n)\s*(Przesyłka (?:została |jest |czeka |oczekuje |dotarła |w drodze)[^\n]{2,130})\s*\n\s*sprawdź\s+historię\s+przesyłki/i)?.[1]?.trim()
 const controls=Array.from(document.querySelectorAll('button,a,[role=button]'))
 const find=re=>controls.find(el=>re.test(el.innerText?.trim().replace(/\s+/g,' ')))
 const button=find(/^sprawdź historię przesyłki$/i)
 if(button&&open&&!dialog&&!button.disabled){button.click();return {clicked:true,status}}
 const track=find(/^śledź przesyłkę$/i)
 if(submit&&field&&track&&!status&&!button&&!dialog&&query===number){
  if(!field.value.trim()){
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,number)
   for(const event of ['input','change'])field.dispatchEvent(new Event(event,{bubbles:true}))
  }
  if(!track.disabled&&field.value.trim().toUpperCase()===number){track.click();return {submitted:true}}
 }
 const reason=/captcha|potwierdź, że|nie jesteś robotem/i.test(body)?'strona wymaga weryfikacji':
  document.querySelector?.('[role=alertdialog]')?'strona wyświetla okno zgody':
  !body.trim()?'pusta strona śledzenia':!main?'brak formularza śledzenia':button?'okno historii nie odpowiedziało':'brak wyniku śledzenia'
 return {status,reason}
}
function parseAllegro(text,zone='Europe/Warsaw'){
 const rows=[],months='sty lut mar kwi maj cze lip sie wrz paź lis gru'.split(' ')
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',hourCycle:'h23',minute:'2-digit'})
 for(const [,d,month,y,h,m,status] of text.replace(/\u00a0/g,' ').matchAll(/(?:^|\n)\s*(\d{1,2}) +([a-ząćęłńóśźż]{3})\.? +(\d{4}),?\s*(\d{1,2}):(\d\d)\s+([^\n\t]+)/gi)){
  const mo=months.indexOf(month.toLowerCase()),utc=Date.UTC(+y,mo,+d,+h,+m)
  if(mo<0||new Date(utc).getUTCMonth()!==mo||+h>23||+m>59)continue
  const t=zone===Intl.DateTimeFormat().resolvedOptions().timeZone?new Date(+y,mo,+d,+h,+m).getTime():[utc-3600000,utc-7200000].find(v=>clock.format(v)===h.padStart(2,'0')+':'+m)
  if(t&&status.trim())rows.push({i:18,t,s:status.trim()})
 }
 return rows.sort((a,b)=>b.t-a.t)
}
async function readAllegro(n,lastScan=0,origin){
 if(!await chrome.permissions.contains({origins:['https://allegro.pl/*']}))return {rows:[],reason:'wymagana zgoda na odczyt Allegro'}
 const url=address(n,18)
 const matches=t=>{
  if(!t?.url)return false
  const u=new URL(t.url)
  return u.origin+u.pathname===url.split('?')[0]&&u.searchParams.get('numer')===n
 }
 if(origin?.id!=null){
  const current=await chrome.tabs.get(origin.id).catch(()=>null)
  if(current?.active&&current.windowId===origin.windowId){
   const tab=await chrome.tabs.create({url,active:true,windowId:current.windowId,openerTabId:current.id,index:current.index+1})
   return inspectAllegro(n,tab,'foreground',matches)
  }
 }
 let fallback
 const tabs=await chrome.tabs.query({url:'https://allegro.pl/allegrodelivery/sledzenie-paczki*'})
 for(const t of tabs.filter(matches)){
  const existing=await inspectAllegro(n,t,'existing',matches).catch(()=>null)
  if(existing?.rows.length&&existing.rows[0].t>lastScan)return existing
  if(existing?.status&&!lastScan)fallback=existing
 }
 const win=await chrome.windows.create({url,focused:false,type:'popup',width:1280,height:800}).catch(()=>null)
 if(!win?.tabs?.length)return fallback||{rows:[],reason:'nie udało się otworzyć okna Allegro'}
 const fresh=await inspectAllegro(n,win.tabs[0],'popup',matches)
 return !fresh.rows.length&&!fresh.status&&fallback?fallback:fresh
}
async function inspectAllegro(n,tab,mode,matches){
 const url=address(n,18)
 const popup=mode==='popup'||mode==='foreground',existing=!popup
 let keep=existing
 let status,opened=false,submitted=false,reason='strona śledzenia nie została załadowana'
 try{
  for(let k=0;k<(existing?10:24);k++){
   if(popup||k)await new Promise(resolve=>setTimeout(resolve,850))
   const t=await chrome.tabs.get(tab.id)
   if(popup&&t.windowId!==tab.windowId){keep=true;return {rows:[],reason:'karta przeniesiona'}}
   if(t.url&&!matches(t)&&t.url!=='about:blank')return {rows:[],reason:'strona śledzenia zmieniła adres'}
   const result=await chrome.scripting.executeScript({target:{tabId:tab.id},func:allegroPage,args:[n,!opened&&(!existing||k>0),!keep&&!submitted&&k>=6]}).catch(()=>{reason='przeglądarka nie pozwoliła odczytać karty Allegro';return []})
   const r=result[0]?.result
   if(r?.reason)reason=r.reason
   if(existing&&!r?.status&&!r?.clicked&&!r?.text&&!opened&&t.status!=='loading'&&mode!=='manual')break
   if(r?.submitted)submitted=true
   if(popup&&!keep&&k===12&&['pusta strona śledzenia','brak wyniku śledzenia','brak formularza śledzenia'].includes(r?.reason)&&!status&&!opened&&matches(t)&&!t.pendingUrl&&t.status!=='loading'){
    await chrome.tabs.reload(tab.id)
    submitted=false
    continue
   }
   if(r?.status)status=r.status
   if(r?.clicked)opened=true
   if(k===9&&!r?.text)opened=false
   if(r?.text){
    const rows=parseAllegro(r.text,Intl.DateTimeFormat().resolvedOptions().timeZone)
    if(rows.length)return {rows}
    reason='nie rozpoznano formatu historii'
   }
  }
  if(mode==='foreground'&&reason==='brak wyniku śledzenia')reason='aktywna karta – nie odczytano wyniku z formularza'
  if(popup&&reason==='brak wyniku śledzenia')reason=submitted?'nie odczytano wyniku po wysłaniu numeru':'nie znaleziono aktywnego przycisku śledzenia'
  return {rows:[],status,reason:status?'bieżący status bez daty · historia niedostępna':reason}
 }finally{
  const t=await chrome.tabs.get(tab.id).catch(()=>null)
  // Edge may focus an extension-created popup despite focused:false.
  // Only release our own tracking tab, never the entire window.
  if(!keep&&t&&t.windowId===tab.windowId&&matches(t)&&
     (!t.pendingUrl||matches({url:t.pendingUrl}))){
   await chrome.tabs.remove(tab.id).catch(()=>{})
  }
 }
}
