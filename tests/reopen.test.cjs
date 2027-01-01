const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs')
const src=fs.readFileSync(__dirname+'/../extension/app.js','utf8')
function setup(){
 let now=100,resolve
 const events={},calls=[],controls={alerts:{checked:true},prefs:{},form:{}}
 const ctx=vm.createContext({console,Date:{now:()=>now},document:{hidden:false,addEventListener:(k,f)=>events[k]=f},window:{addEventListener(){}},chrome:{runtime:{sendMessage:o=>{calls.push(o);return new Promise(f=>resolve=f)}}},loading:new Set(),list:{A:{}},n:'A',adGranted:true,links:()=>[[18]],delivered:p=>p.done,$:id=>controls[id],load:async()=>{},show(){}})
 vm.runInContext(src.slice(src.indexOf('const finishedChecks'),src.indexOf('let draft,revision'))+src.slice(src.indexOf('let dashboardReady'),src.indexOf('async function init()'))+'dashboardReady=true',ctx)
 return {ctx,calls,events,controls,advance:()=>now+=11000,finish:()=>resolve()}
}
test('Otwarcie, powrót z Allegro i ponowne wejście bez duplikatów',async()=>{
 const {ctx,calls,events,advance,finish}=setup()
 const first=ctx.checkOnOpen()
 assert.equal(ctx.loading.has('A'),true)
 assert.equal(calls[0].manual,false)
 assert.equal(calls[0].onOpen,true)
 events.visibilitychange()
 finish();await first
 assert.equal(ctx.loading.size,0)
 events.visibilitychange()
 assert.equal(calls.length,1)
 advance()
 ctx.document.hidden=true;events.visibilitychange()
 assert.equal(calls.length,1)
 ctx.document.hidden=false;events.visibilitychange()
 assert.equal(calls.length,2)
 finish()
})
test('Wyłączona automatyka, brak zgody oraz doręczenie',async()=>{
 const {ctx,controls,calls}=setup()
 controls.alerts.checked=false;await ctx.checkOnOpen()
 controls.alerts.checked=true;ctx.adGranted=false;await ctx.checkOnOpen()
 ctx.adGranted=true;ctx.list.A.done=true;await ctx.checkOnOpen()
 assert.equal(calls.length,0)
})
