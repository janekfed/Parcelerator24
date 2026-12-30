const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
test('Domyślna godzina i zachowanie ustawień użytkownika',async()=>{
 let data={},period,noop={addListener(){}}
 const ctx=vm.createContext({console,importScripts(){},chrome:{runtime:{getURL:()=>'',onStartup:noop,onMessage:noop,onInstalled:noop},action:{onClicked:noop},notifications:{onClicked:noop},storage:{local:{get:async()=>data},onChanged:noop},alarms:{onAlarm:noop,get:async()=>({periodInMinutes:period}),clear:()=>period=0,create:(n,o)=>period=o.periodInMinutes}}})
 vm.runInContext(fs.readFileSync(__dirname+'/../extension/worker.js','utf8'),ctx)
 await ctx.schedule();assert.equal(period,60)
 for(const interval of [15,180,360,60]){
  data={alerts:true,interval};await ctx.schedule();assert.equal(period,interval)
  data.alerts=false;await ctx.schedule();assert.equal(period,0)
 }
})
