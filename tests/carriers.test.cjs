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

