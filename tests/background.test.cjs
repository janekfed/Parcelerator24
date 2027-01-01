const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
function setup(){
 const noop={addListener(){}},data={shop:true,alerts:false,list:{}},calls=[]
 const db={get:async()=>structuredClone(data),set:async o=>Object.assign(data,structuredClone(o))}
 const ctx=vm.createContext({console,URL,importScripts(){},chrome:{permissions:{contains:async()=>true},storage:{local:db,onChanged:noop},action:{onClicked:noop},runtime:{getURL:()=>'',onMessage:noop,onStartup:noop},notifications:{onClicked:noop},alarms:{onAlarm:noop}}})
 for(const f of ['carriers','seller','worker'])vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+f+'.js','utf8'),ctx)
 ctx.source=async ([i,n])=>{calls.push([i,n]);return {rows:i===1?[{i,t:1,s:'Zarejestrowano dane przesyłki'}]:[]}}
 return {ctx,data,calls}
}
const parcel=()=>({route:'auto',other:'',rows:[]})
const a='1234567890123U',b='2234567890123U'
test('Dwie paczki, tylko jeden pasujący numer, ponowienie i brak dubli',async()=>{
 const {ctx,data,calls}=setup()
 data.list={[a]:parcel(),[b]:parcel()}
 ctx.shopPage=async url=>({value:url.includes('/order/')?['test']:{n:b,t:1}})
 await ctx.update(a);await ctx.update(b);await ctx.update(b)
 assert.match(data.list[a].shopReport,/brak dopasowania/)
 assert.equal(data.list[b].rows.length,2)
 assert.equal(ctx.currentStage(data.list[b]).i,'ali')
 assert.ok(calls.some(([i,n])=>i===15&&n===a))
})
test('Powiązany numer jest wykrywany i sprawdzany ponownie bez zapętlenia',async()=>{
 const {ctx,data,calls}=setup()
 const id='LP000000000000'
 data.list[id]=parcel()
 const alias=ctx.associatedNumber('Local tracking number: '+a,id)
 ctx.source=async ([i,n])=>{calls.push(n);return {alias:i===0?alias:null,rows:[{i,t:2,s:'In transit'}]}}
 await ctx.update(id);await ctx.update(id)
 assert.deepEqual(calls,[id,a,id,a])
 assert.equal(ctx.extraPairs(id,{other:'1'},[[0,id]],a).length,0)
 assert.equal(ctx.associatedNumber('Local tracking number: '+a+' Latest tracking number: '+b,id),undefined)
})
test('Brak sesji zachowuje historię, trasa lokalna bez AliExpress',async()=>{
 const {ctx,data,calls}=setup()
 data.list[a]=parcel()
 let tries=0
 ctx.shopPage=async()=>{tries++;return {reason:'wymagane logowanie'}}
 await ctx.update(a)
 assert.equal(data.list[a].shopReport,'wymagane logowanie')
 data.list[b]={...parcel(),countryFilter:'PL'}
 await ctx.update(b)
 assert.equal(tries,1)
 assert.equal(calls.filter(([,id])=>id===b).length,1)
})
test('Sama etykieta w 17TRACK nie blokuje odczytu deklaracji ze sklepu',async()=>{
 const {ctx,data}=setup()
 data.list[a]=parcel()
 ctx.source=async ([i])=>({rows:i===15?[{i,t:9,s:'Shipping label created'}]:[]})
 ctx.shopPage=async url=>({value:url.includes('/order/')?['test']:{n:a,t:2}})
 await ctx.update(a)
 assert.equal(ctx.currentStage(data.list[a]).i,'ali')
})
test('Automatyczny odczyt AliExpress po pierwszym skanie i zgodność czasu',async()=>{
 const {ctx,data}=setup()
 data.list[a]=parcel()
 data.list[a].rows=[{i:0,s:'Arrived at linehaul office',t:83000}]
 ctx.shopPage=async url=>({value:url.includes('/order/')?['test']:{n:a,rows:[{i:'ali',s:'Paczka dotarła na lokalne lotnisko',t:60000}]}})
 await ctx.update(a)
 assert.equal(ctx.summary(data.list[a]),'Paczka dotarła na lokalne lotnisko')
 assert.equal(data.list[a].rows.filter(r=>r.also===0).length,1)
})
