const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
test('Nieudana próba nie jest opisana jako udana aktualizacja',()=>{
 const src=fs.readFileSync(__dirname+'/../extension/app.js','utf8')
 const code=src.slice(src.indexOf(" $('report').textContent=loading.has"),src.indexOf(" if(!ad&&!loading.has(n)&&$('shop')"))
 const ui={report:{},adNote:{}}
 const ctx={$:id=>ui[id],loading:new Set(),n:'TEST',ad:true,adGranted:true,stale:false,base:[[18]],fmt:String,p:{rows:[{i:18}],checked:200,adSuccess:100,count:[0]}}
 vm.runInNewContext(code,ctx)
 assert.match(ui.report.textContent,/Ostatnia próba · 200 · Historia pobrana 100/)
 assert.match(ui.adNote.textContent,/zapisane zdarzenia/)
 delete ctx.p.adSuccess
 vm.runInNewContext(code,ctx)
 assert.equal(ui.report.textContent,'Ostatnia próba · 200')
 ctx.p.count=[3]
 vm.runInNewContext(code,ctx)
 assert.equal(ui.report.textContent,'Sprawdzono · 200')
})
