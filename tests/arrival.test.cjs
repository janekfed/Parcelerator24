const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
test('Przylot bez współrzędnych ma symbol na mapie, kolejny etap go usuwa',()=>{
 const title={},badge=new Proxy({},{get:()=>()=>{}})
 const ui={customs:{querySelector:s=>s==='b'?title:{getContext:()=>badge}},arrival:{offsetWidth:298,offsetHeight:64,style:{}},vehicle:{},estimate:{}}
 const ctx=vm.createContext({$:k=>ui[k],cv:{},w:1150,h:760,points:[[990,490]],dest:[150,300],scanCity:()=>null,p:{rows:[{i:'ali',s:'Paczka dotarła na lokalne lotnisko',phase:'W drodze do kraju docelowego'}]}})
 const src=fs.readFileSync(__dirname+'/../extension/app.js','utf8')
 vm.runInContext(fs.readFileSync(__dirname+'/../extension/carriers.js','utf8')+src.slice(src.indexOf('function showVehicle'),src.indexOf('setInterval(()=>{if(!document.hidden'))+src.slice(src.indexOf('function showArrival')),ctx)
 ctx.showVehicle(x=>x,[[66,219,168],[906,409,168]])
 assert.equal(ui.arrival.hidden,false)
 assert.ok(parseInt(ui.arrival.style.left)>0 && parseInt(ui.arrival.style.left)+298<ctx.w)
 assert.doesNotMatch(fs.readFileSync(__dirname+'/../extension/index.html','utf8'),/arrivalPlace|lotnisko nieznane/i)
 assert.equal(ui.vehicle.hidden,true)
 ctx.p.rows=[{i:0,s:'Import customs clearance started'}]
 ctx.showVehicle(x=>x,[])
 assert.equal(ui.arrival.hidden,true)
 for(const [s,expected] of [['Arrived at customs','Dotarcie do urzędu celnego'],['Import customs clearance started','Rozpoczęto odprawę importową'],['Import customs clearance complete','Odprawa importowa zakończona']]){
  ctx.p.rows=[{i:0,s}]
  ctx.showVehicle(x=>x,[])
  assert.equal(title.textContent,expected)
  assert.equal(ui.customs.hidden,false)
  assert.equal(ctx.summary(ctx.p),expected)
 }
 ctx.p.rows=[{i:0,s:'Przesyłka oczekuje na odbiór'}]
 ctx.showVehicle(x=>x,[])
 assert.equal(ui.customs.hidden,true)
})
