const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const ctx=vm.createContext({URL,importScripts(){},console})
const n='AD0D123456789ABCD'
const text='30 gru 2026, 15:19\tPrzesyłka została odebrana przez kuriera\n29 gru 2026, 16:13\nPrzesyłka została przygotowana przez nadawcę'
for(const f of ['carriers','allegro'])vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+f+'.js','utf8'),ctx)
test('Allegro Delivery odczyt i czas Warszawy',()=>{
 assert.equal(ctx.detect(n),18)
 assert.equal(ctx.links(n,{route:'auto',other:''}).length,1)
 const rows=ctx.parseAllegro(text)
 assert.equal(rows.length,2)
 assert.equal(new Date(rows[0].t).toISOString(),'2026-12-30T14:19:00.000Z')
 assert.equal(ctx.delivered({rows}),false)
 assert.equal(ctx.transportIcon(rows[0]),'van.png')
 assert.equal(ctx.parseAllegro('4 lip 2026, 12:00 Nadano')[0].t,Date.UTC(2026,6,4,10))
})
test('Historia otwiera się tylko dla właściwego numeru',()=>{
 ctx.location=new URL(ctx.address(n,18))
 const body={innerText:''}
 const button={innerText:'SPRAWDŹ HISTORIĘ PRZESYŁKI',childElementCount:0,click(){body.innerText='Historia przesyłki\n'+text+'\nZAMKNIJ'}}
 ctx.document={body,querySelectorAll:s=>s==='input'?[{value:n}]:[button]}
 assert.equal(ctx.allegroPage('WRONG123',true),undefined)
 assert.ok(ctx.allegroPage(n,true).clicked)
 assert.equal(ctx.allegroPage(n,false).text,text)
})
test('DPD, InPost i DHL nadal pozwalają sprawdzić etap międzynarodowy',()=>{
 for(const [num,id] of [['1234567890123U',1],['1'.repeat(24),2],['2'.repeat(11),3]]){
  assert.deepEqual(Array.from(ctx.links(num,{route:'auto',other:''}),a=>a[0]),[id,0])
 }
})
test('Status bez historii nie dostaje wymyślonej godziny',()=>{
 ctx.location=new URL(ctx.address(n,18))
 ctx.document={body:{innerText:'Przesyłka została odebrana przez kuriera\nSPRAWDŹ HISTORIĘ PRZESYŁKI'},querySelectorAll:()=>[]}
 const current=ctx.allegroPage(n,false)
 assert.equal(ctx.summary({rows:[],adStatus:current.status}),'Przesyłka została odebrana przez kuriera')
})
test('Allegro – okno od razu, bez karty w tle, zachowanie kart użytkownika',async()=>{
 const url=ctx.address(n,18), removed=[]
 const tabs=[null,{id:1,url,active:true},{id:2,url,active:false},{id:3,url,active:true,windowId:4}]
 let waits=0
 ctx.setTimeout=fn=>{waits++;fn()}
 ctx.chrome={permissions:{contains:async()=>true},tabs:{
 reload:async()=>{},query:async()=>[tabs[1]],get:async id=>tabs[id],create:async()=>assert.fail("zbędna karta"),remove:async id=>removed.push(id)},
 windows:{create:async opts=>{assert.equal(waits,0);assert.equal(opts.focused,false);return {tabs:[tabs[3]]}},get:async()=>({focused:false})},
 scripting:{executeScript:async({target,args})=>{
 if(target.tabId===1)assert.deepEqual(Array.from(args),[n,false,false])
 return [{result:target.tabId===3?{text}:{reason:'brak wyniku śledzenia'}}]
 }}}
 assert.equal((await ctx.readAllegro(n)).rows.length,2)
 assert.deepEqual(removed,[3])
 waits=0;removed.length=0
 ctx.chrome.windows.get=async()=>({focused:true})
 await ctx.readAllegro(n)
 assert.deepEqual(removed,[3])
 waits=0;removed.length=0
 tabs[3].url=url+'&ref=test'
 ctx.chrome.scripting.executeScript=async()=>[{result:{reason:'brak wyniku śledzenia'}}]
 await ctx.readAllegro(n)
 assert.deepEqual(removed,[3])
 waits=0;removed.length=0
 tabs[3].pendingUrl='https://allegro.pl/'
 await ctx.readAllegro(n)
 assert.deepEqual(removed,[])
 waits=0;removed.length=0
 tabs[3].pendingUrl=''
 tabs[3].url=url+'Z'
 await ctx.readAllegro(n)
 assert.deepEqual(removed,[])
})
test('Allegro – po braku wyniku ponawia odczyt w tym samym oknie',async()=>{
 let reloads=0,closed=0
 const t={id:8,windowId:9,url:ctx.address(n,18),status:'complete'}
 ctx.setTimeout=fn=>fn()
 ctx.chrome={tabs:{get:async()=>t,reload:async id=>{assert.equal(id,8);reloads++},remove:async()=>closed++},
 scripting:{executeScript:async()=>[{result:reloads?{text}:{submitted:true,reason:'brak wyniku śledzenia'}}]}}
 const r=await ctx.inspectAllegro(n,t,'popup',x=>x.url===t.url)
 assert.equal(r.rows.length,2)
 assert.equal(reloads,1)
 assert.equal(closed,1)
})
test('Allegro – otwarta karta, 6 zdarzeń i oczekiwanie na odbiór',async()=>{
 const status='Przesyłka oczekuje na odbiór'
 const six='31 gru 2026, 13:36\n'+status+'\n31 gru 2026, 08:49\nPrzesyłka została wydana do doręczenia\n31 gru 2026, 05:20\nPrzesyłka została przyjęta w oddziale\n30 gru 2026, 20:21\nPrzesyłka została przyjęta w sortowni\n'+text
 const body={innerText:status+'\nSPRAWDŹ HISTORIĘ PRZESYŁKI'}
 const button={innerText:'SPRAWDŹ HISTORIĘ PRZESYŁKI',click(){body.innerText='Historia przesyłki\n'+six+'\nZAMKNIJ'}}
 ctx.location=new URL(ctx.address(n,18))
 ctx.document={body,querySelectorAll:s=>s==='input'?[{value:n}]:[button]}
 const tab={url:ctx.location.href,id:1,status:'complete'}
 ctx.chrome={tabs:{get:async()=>tab},scripting:{executeScript:async({func,args})=>[{result:func(...args)}]}}
 ctx.setTimeout=fn=>fn()
 assert.equal(ctx.allegroPage(n,false).status,status)
 const r=await ctx.inspectAllegro(n,tab,'existing',()=>true)
 assert.equal(r.rows.length,6)
 assert.equal(ctx.summary(r),status)
 assert.equal(ctx.delivered(r),false)
 assert.equal(ctx.summary({rows:r.rows.slice(3),adPartial:true,adStatus:status}),status)
})
test('Stara otwarta historia nie blokuje świeżego odczytu',async()=>{
 const t={url:ctx.address(n,18),id:1}
 const fresh='31 gru 2026, 13:36\nPrzesyłka oczekuje na odbiór\n'+text
 ctx.setTimeout=fn=>fn()
 ctx.chrome={permissions:{contains:async()=>true},tabs:{query:async()=>[t],get:async id=>({...t,id}),remove:async id=>assert.equal(id,2)},windows:{create:async()=>({tabs:[{...t,id:2}]})},scripting:{executeScript:async({target})=>[{result:{text:target.tabId===1?text:fresh}}]}}
 const r=await ctx.readAllegro(n,ctx.parseAllegro(text,Intl.DateTimeFormat().resolvedOptions().timeZone)[0].t)
 assert.equal(r.rows.length,3)
})
test('Ręczne odświeżenie otwiera aktywną kartę obok mapy i zamyka tylko ją',async()=>{
 const origin={id:12,windowId:7,index:3,active:true}
 const tab={...origin,id:13,url:ctx.address(n,18)}
 let opened,closed
 ctx.setTimeout=fn=>fn()
 ctx.chrome={permissions:{contains:async()=>true},tabs:{get:async id=>id===12?origin:tab,create:async opts=>{opened=opts;return tab},remove:async id=>closed=id},scripting:{executeScript:async()=>[{result:{text}}]}}
 const result=await ctx.readAllegro(n,0,origin)
 assert.equal(result.rows.length,2)
 assert.equal(opened.active,true)
 assert.equal(opened.openerTabId,12)
 assert.equal(opened.index,4)
 assert.equal(closed,13)
})
test('Paczka przy mieście docelowym bez współrzędnych skanu',()=>{
 for(const s of ['Przesyłka oczekuje na odbiór','Gotowa do odbioru','Paczka czeka na odbiór']){
  const p={rows:[{i:18,s}]}
  assert.equal(ctx.destinationParcel(p),'Oczekuje na odbiór')
  assert.equal(ctx.delivered(p),false)
 }
 assert.equal(ctx.destinationParcel({rows:[{i:18,s:'Przesyłka została przyjęta w sortowni'}]}),'')
 assert.equal(ctx.destinationParcel({rows:[{i:18,s:'Doręczono'}]}),'Doręczono')
})
