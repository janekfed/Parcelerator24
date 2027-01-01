const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const number='1234567890123U'
const tracking='Sprzedawca wysłał przesyłkę.\nŚr. | Dec. 30 02:06\nNumer do śledzenia: '+number
const location={protocol:'https:',hostname:'pl.aliexpress.com'}
const ctx=vm.createContext({location,document:{body:{innerText:tracking}}})
for(const f of ['carriers','seller'])vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+f+'.js','utf8'),ctx)
test('Dwie paczki, deklaracja i DPD o tej samej godzinie, ponowny import',async()=>{
 const evt=ctx.sellerEvent()
 assert.equal(evt.n,number)
 assert.equal(new Date(evt.t).getMinutes(),6)
 const row={i:1,s:'Zarejestrowano dane przesyłki, przesyłka jeszcze nienadana',t:evt.t}
 const list={AAAAAA:{rows:[row]},[number]:{rows:[row]}}
 ctx.db={get:async()=>({list}),set:async()=>{}}
 ctx.chrome={scripting:{executeScript:async()=>[{result:evt}]}}
 ctx.openTracker=id=>assert.equal(id,number)
 for(let i=0;i<2;i++)await ctx.fromSeller({url:'https://pl.aliexpress.com/test',id:1})
 assert.equal(list.AAAAAA.rows.length,1)
 assert.match(ctx.summary(list.AAAAAA),/pierwszy skan/)
 assert.equal(list[number].rows.length,2)
 assert.equal(ctx.summary(list[number]),'Sprzedawca zgłosił wysyłkę')
 list[number].rows.push({i:0,s:'Processing at sorting center',t:evt.t-100})
 assert.equal(ctx.summary(list[number]),'Przetworzenie w sortowni')
})
test('Brak deklaracji lub kilka numerów nie daje importu',()=>{
 for(const text of [tracking+ ' Numer do śledzenia: DEMO1234','Numer do śledzenia: DEMO1234']) {
 ctx.document.body.innerText=text
 assert.equal(ctx.sellerEvent(),undefined)
 }
})
test('Kolejność w obrębie minuty niezależna od sekund DPD i kolejności importu',()=>{
 const t=Date.UTC(2026,11,30,1,6)
 const seller={i:'ali',s:'Sprzedawca zgłosił wysyłkę',t}
 const scan={i:0,s:'Processing at sorting center',t}
 for(const delta of [0,59000]){
  const dpd={i:1,s:'Zarejestrowano dane przesyłki',t:t+delta}
  for(const rows of [[dpd,seller,scan],[scan,seller,dpd]])assert.deepEqual(rows.sort(ctx.historyOrder),[scan,seller,dpd])
  assert.equal(dpd.t,t+delta)
  const next={...dpd,t:t+60000}
  assert.deepEqual([seller,next].sort(ctx.historyOrder),[next,seller])
 }
})
test('AliExpress 14:09 uzupełnia Cainiao, a pasek bez godziny nie staje się skanem',()=>{
 ctx.document.body.innerText='Paczka dotarła na lokalne lotnisko\nŚr. | Dec. 30 14:09\nW drodze do kraju docelowego\nPaczka opuściła kraj/region nadania.\nWt. | Dec. 29 22:19\nOczekiwanie na lot\nWt. | Dec. 29 16:30\nNumer do śledzenia: '+number
 const {rows}=ctx.sellerEvent()
 assert.equal(rows.length,3)
 const cn={i:0,s:'Arrived at linehaul office',t:rows[0].t+32000}
 const merged=ctx.mergeShopScans([cn,...rows])
 assert.equal(merged.length,3)
 assert.equal(ctx.summary({rows:merged}),'Paczka dotarła na lokalne lotnisko')
 assert.equal(merged[0].phase,undefined)
 assert.equal(merged[0].also,0)
 assert.equal(merged[0].place,undefined)
 assert.equal(ctx.mergeShopScans([...merged,cn,...rows]).length,3)
})
