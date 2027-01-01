const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const api = {}
vm.runInNewContext(fs.readFileSync(__dirname + '/../extension/carriers.js','utf8'), api)
test('DPD i automatyczny etap Cainiao', () => {
  const num='0000000000000U'
  const pairs=api.links(num,{route:'auto',other:''})
  assert.equal(pairs.length,2)
  assert.equal(pairs[0][0],1)
  assert.equal(pairs[1][0],0)
  assert.equal(api.links(num,{route:'auto',localOnly:true}).length,1)
})
test('Wybrany drugi numer ma pierwszeństwo', () => {
  const pairs=api.links('TEST01',{route:'1',other:'0',second:'TEST02'})
  assert.equal(pairs.length,2)
  assert.equal(pairs[1][1],'TEST02')
})
test('InPost sprawdza numer i strefę czasową', () => {
  const data={tracking_number:'DEMO01',tracking_details:[{status:'delivered',datetime:'2026-03-01T00:10:00+01:00'}]}
  assert.equal(api.parseIn(data,'DEMO02').length,0)
  assert.equal(api.parseIn(data,'DEMO01')[0].t, Date.parse('2026-02-28T23:10:00Z'))
})
test('17TRACK odrzuca przykładową historię', () => {
  const t='TEST01\nSynchronizacja czasu\n2026-01-10 09:00 (UTC+08:00)\nIn transit'
  assert.equal(api.parse17(t,'TEST01',15).length,1)
  assert.equal(api.parse17('TestNumber00017\n'+t,'TEST01',15).length,0)
})

test('Dwie rejestracje DPD i angielski wpis 17TRACK nie wypierają zgłoszenia sprzedawcy',()=>{
 const rows=[{i:1,s:'Zarejestrowano dane przesyłki',t:480000},{i:15,s:'Registered parcel data, parcel not dispatched yet',t:0},{i:'ali',s:'Sprzedawca zgłosił wysyłkę',t:0},{i:1,s:'Zarejestrowano dane przesyłki',t:1000}]
 assert.equal(api.summary({rows}),rows[2].s)
 const {visible,additional}=api.timeline(rows)
 assert.deepEqual(Array.from(visible),[rows[2],rows[3]])
 assert.equal(additional.length,2)
 assert.equal(rows.length,4)
 assert.equal(api.summary({rows:[rows[1]]}),'Zarejestrowano dane przesyłki')
})
test('Cainiao – terminal i odprawa importowa bez fikcyjnej lokalizacji',()=>{
 for(const s of ['Arrived at linehaul office','[City] ARRIVED AT THE LINE-HAUL OFFICE.','Arrived at line haul hub']){
  const r={i:0,s,t:2}
  assert.equal(api.summary({rows:[r]}),'Dotarcie do terminala przeładunkowego')
  assert.equal(api.delivered({rows:[r]}),false)
 }
})
