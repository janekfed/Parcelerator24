const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
test('Doręczenie kończy tylko automatyczne sprawdzanie danej paczki',async()=>{
 let alarm,fail=false,noop={addListener(){}},requests=[],notices=[]
 const parcel=()=>({route:'2',other:'',name:'test',rows:[{i:2,t:1,s:'Wydano do doręczenia'}]})
 const data={alerts:true,list:{AAAAAA:parcel(),BBBBBB:parcel()}}
 const db={get:async()=>structuredClone(data),set:async o=>Object.assign(data,structuredClone(o)),remove:async k=>delete data[k]}
 const ctx=vm.createContext({console:{error:e=>{if(!fail)throw e}},importScripts(){},chrome:{storage:{local:db,onChanged:noop},action:{onClicked:noop},runtime:{getURL:()=>'',onMessage:noop,onStartup:noop},notifications:{onClicked:noop,create:async(k,o)=>{if(fail)throw Error('offline');notices.push(o.message)}},alarms:{onAlarm:{addListener:f=>alarm=f}}}})
 for(const f of ['carriers','worker'])vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+f+'.js','utf8'),ctx)
 ctx.source=async ([i,n])=>{requests.push(n);return {rows:[{i,t:2,s:n==='AAAAAA'?'Delivered':'Gotowa do odbioru'}]}}
 for(const s of ['Wydano do doręczenia','Odebrana przez kuriera','Gotowa do odbioru','Delivery failed','Delivered to local carrier','Dostarczono do punktu odbioru'])assert.equal(ctx.finalDelivery(s),false)
 const check=()=>alarm({name:'sync'})
 await check();await check()
 assert.deepEqual(requests,['AAAAAA','AAAAAA','BBBBBB','BBBBBB','BBBBBB','BBBBBB'])
 assert.deepEqual(notices,['Doręczono','Gotowa do odbioru'])
 await ctx.run('AAAAAA');assert.equal(requests.at(-1),'AAAAAA');assert.equal(notices.length,2)
 data.list={AAAAAA:parcel()};fail=true;await check();fail=false;await check();await check()
 assert.equal(notices.length,3);assert.equal(requests.length,10)
})
