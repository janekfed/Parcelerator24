const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
test('Kliknięcie otwiera właściwą przesyłkę bez duplikatów i przywraca okno',async()=>{
 const data={list:{A:{},B:{}}},tabs=[],windows=[]
 let click
 const noop={addListener(){}}
 const chrome={storage:{local:{get:async()=>data,set:async o=>Object.assign(data,o)},onChanged:noop},
 runtime:{getURL:p=>'chrome-extension://demo/'+p,onMessage:noop,onStartup:noop},
 notifications:{onClicked:{addListener:f=>click=f},clear:()=>{}},action:{onClicked:noop},
 alarms:{onAlarm:noop},tabs:{query:async()=>tabs,create:async o=>{const t={...o,id:1,windowId:5};tabs.push(t);return t},update:async id=>tabs.find(t=>t.id===id)},
 windows:{get:async()=>({state:windows.length?'normal':'minimized'}),update:async(id,o)=>windows.push({id,...o})}}
 const ctx=vm.createContext({chrome,importScripts(){},console,crypto:require('node:crypto')})
 vm.runInContext(fs.readFileSync(__dirname+'/../extension/worker.js','utf8'),ctx)
 const wait=()=>vm.runInContext('opening',ctx)
 click('parcel:A');await wait()
 assert.equal(data.selected,'A');assert.equal(windows[0].state,'normal')
 const initial=data.openParcel.token
 click('parcel:A');click('parcel:B');await wait()
 assert.equal(data.selected,'B');assert.notEqual(initial,data.openParcel.token)
 click('parcel:deleted');await wait()
 assert.equal(data.selected,'B');assert.equal(tabs.length,1);assert.ok(windows.every(w=>w.focused&&w.id===5))
})
test('Powiadomienie o terminalu jest po polsku',async()=>{
 const noop={addListener(){}}
 let message
 const ctx=vm.createContext({importScripts(){},chrome:{storage:{local:{},onChanged:noop},runtime:{getURL:()=>'',onMessage:noop,onStartup:noop},action:{onClicked:noop},notifications:{onClicked:noop,create:async(k,o)=>message=o.message},alarms:{onAlarm:noop}}})
 for(const f of ['carriers','worker'])vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+f+'.js','utf8'),ctx)
 await ctx.notifyParcel('TEST01',{name:'Okulary'},{i:0,s:'Arrived at linehaul office'})
 assert.equal(message,'Dotarcie do terminala przeładunkowego')
})
