const carriers=[
 ['Cainiao',190271],['DPD Polska'],['InPost Polska',100043],['DHL eCommerce PL',100226],['DHL Express',100001],['Poczta Polska / Pocztex',16081],['ORLEN Paczka',100675],['GLS Polska',101598],['UPS',100002],['FedEx',100003],['One by Allegro',100648],['Packeta',100132],['YunExpress',190008],['Yanwen',190012],['4PX',190094],['17TRACK – wykrywanie',0],['FedEx Polska',100261],['GLS Group',101109]]
function detect(n){
 if(/^(?:CNG|CNA|CNPL|CAINIAO|LP)[A-Z0-9]{7,30}$/.test(n))return 0
 if(/^Y[A-Z]{1,2}\d{9,16}YW$|^[A-Z]{2}\d{9}YP$/.test(n))return 13
 if(/^4PX[A-Z0-9]{6,}$/.test(n))return 14
 if(/^JD0\d{15,20}$/.test(n))return 3
 for(const [re,id] of [[/^1Z[A-Z0-9]{16}$/,8],[/^YT\d{12,}$/,12],[/^4PX/,14],[/^Z\d{9,}$/,11],[/^\d{13}[A-Z]$/,1],[/^\d{24}$/,2],[/^[A-Z]{2}\d{9}PL$/,5],[/^LP\d{12,}$/,0],[/^\d{10}$/,4],[/^\d{11}$/,3],[/^\d{12}$/,9]])if(re.test(n))return id
 return 15
}
function links(n,p){
 if(!p.route)return [[0,n],[1,n]]
 let id=p.route==='auto'?detect(n):Number(p.route)
 let a=[[id,n]]
 if(p.other!==''&&p.other!=null&&(Number(p.other)!==id||p.second&&p.second!==n))a.push([Number(p.other),p.second||n])
 if(autoCN(n,p))a.push([0,n])
 return a
}
function autoCN(n,p){
 if(!p.route||p.countryFilter||p.localOnly||p.other!=null&&p.other!=='')return false
 const id=p.route==='auto'?detect(n):Number(p.route)
 return id!==0&&![12,13,14].includes(id)
}
function address(n,i){
 if(i===0)return 'https://global.cainiao.com/detail.htm?mailNoList='+n
 if(i===1)return 'https://tracktrace.dpd.com.pl/parcelDetails?typ=1&p1='+n
 return 'https://t.17track.net/pl#nums='+n+(carriers[i][1]?'&fc='+carriers[i][1]:'')
}
function parse17(text,n,i){
 let lines=text.split('\n').map(l=>l.trim()).filter(Boolean),out=[]
 if(!lines.includes(n)||text.includes('TestNumber00017'))return []
 let start=lines.findIndex(l=>/Synchronizacja czasu|Sync Time|Sync time|Last sync/i.test(l))
 if(start<0)return []
 for(let k=start+1;k<lines.length-1;k++){
 let m=lines[k].match(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d(?::\d\d)?) \(UTC([+-]\d\d:\d\d)\)$/)
 if(!m)continue
 let t=Date.parse(m[1]+'T'+m[2]+m[3]),s=lines[k+1].split(', Carrier note:')[0]
 if(Number.isFinite(t)&&s){
  const split=s.match(/^([^,]{2,60}),\s+(.+)$/)
  if(split&&/^(?:arrived|departed|processed|delivered|out for delivery|przyj|nadano|wydano|doręczono|przesyłka)/i.test(split[2]))out.push({i,t,s:split[2],place:split[1]})
  else out.push({i,t,s})
 }
 }
 return out
}
function parseIn(data,n){
 if(String(data.tracking_number)!==n)return []
 const words={delivered:'Doręczono',ready_to_pickup:'Gotowa do odbioru',out_for_delivery:'Wydana do doręczenia',adopted_at_source_branch:'Przyjęta w oddziale nadawczym',adopted_at_target_branch:'Przyjęta w oddziale docelowym',sent_from_source_branch:'Wysłana z oddziału',confirmed:'Przygotowana przez nadawcę',in_transit:'W drodze',taken_by_courier:'Odebrana przez kuriera',dispatched_by_sender:'Nadana przez nadawcę'}
 return (data.tracking_details||[]).filter(r=>r.status&&/(Z|[+-]\d\d:\d\d)$/.test(r.datetime)).map(r=>({i:2,t:Date.parse(r.datetime),s:words[r.status]||r.status,place:r.location?.city||(typeof r.location==='string'?r.location:r.agency?.city||(typeof r.agency==='string'?r.agency:''))||''})).filter(r=>Number.isFinite(r.t))
}

const dict={'Leaving from departure country/region':'Oczekiwanie na lot','Export customs clearance complete':'Odprawa eksportowa zakończona','Export customs clearance started':'Rozpoczęto odprawę eksportową','Arrived at departure transport hub':'Dotarcie do terminala transportowego','Departed from sorting center':'Wyjazd z sortowni','Processing at sorting center':'Przetworzenie w sortowni','Received by logistics company':'Przekazano przewoźnikowi','Carrier update':'Aktualizacja przewoźnika','Departed from departure country/region':'Opuszczenie kraju nadania','Arrived at destination country/region':'Dotarła do kraju docelowego'}
const label=r=>{let s=r.s.replace(/^\[.*?\]\s*/,'').trim();if(finalDelivery(s))return 'Doręczono'
 if(registration(r))return "DPD zarejestrowało dane przesyłki"
 if(preAdvice(r))return "Zarejestrowano dane przesyłki" 
 if(/^(?:seller (?:has )?shipped (?:your |the )?(?:order|package|parcel)|shipment dispatched by seller)\.?$/i.test(s))return "Sprzedawca zgłosił wysyłkę"
 if(/^Out for delivery(?:$|[ .,:–-])/i.test(s))return 'Wydano do doręczenia'
 if(/^Departed from (?:local )?sorting cent(?:er|re)(?:$|[ .,:–-])/i.test(s))return 'Wyjazd z sortowni'
 if(/^Departed from (?:local )?distribution cent(?:er|re)(?:$|[ .,:–-])/i.test(s))return 'Wyjazd z centrum dystrybucyjnego'
 return dict[s]||s}

const isStage=r=>label(r)!=='Aktualizacja przewoźnika'

function transportIcon(row){
 const status=label(row)
 const flight=status==='Opuszczenie kraju nadania'
 const waiting=status==='Oczekiwanie na lot'
 const van=/^(Wyjazd z sortowni|Wyjazd z centrum dystrybucyjnego|Wydan[aoey] do doręczenia|Przekazan[aoey] do doręczenia|W doręczeniu|W drodze do doręczenia|Przesyłka (?:wydana|przekazana) do doręczenia)(?:$|[ .,:–-])/i.test(status)
 return flight||waiting?'jet.png':van?'van.png':'icon.png'
}

function finalDelivery(text){
 const plain=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/\s+/g,' ').replace(/[.!]+$/,'').trim()
 return /^(?:(?:przesylka|paczka) (?:zostala )?(?:doreczona|dostarczona)(?: (?:odbiorcy|do odbiorcy|do adresata))?|(?:doreczono|dostarczono)(?: (?:przesylke|paczke))?(?: (?:odbiorcy|do odbiorcy|do adresata))?|(?:doreczenie|dostarczenie) (?:przesylki|paczki)(?: (?:odbiorcy|do odbiorcy))?|(?:przesylka |paczka )?odebrana przez (?:odbiorce|adresata)|(?:przesylka|paczka) odebrana z (?:paczkomatu|punktu odbioru)|(?:(?:your )?(?:package|parcel|shipment|item|order) (?:has been |was |is )?)?(?:successfully )?delivered(?: successfully| to (?:the )?(?:recipient|addressee|customer))?|delivery (?:successful|completed)|signed for by (?:the )?recipient)$/.test(plain)
}
function delivered(p){
 const latest=currentStage(p)
 return !!latest&&finalDelivery(label(latest))
}

function registration(r){
 return r.i===1&&/^(zarejestrowano dane przesyłki|przesyłka jeszcze nie\s*nadana)/i.test(r.s.trim())
}
function preAdvice(r){
 return registration(r)||/^(?:registered parcel data|parcel data registered|parcel not dispatched yet|shipment information received|information received|shipping info received|label created|shipping label created|pre[- ]?advice received|electronic notification received|zarejestrowano dane przesyłki|utworzono etykietę)(?:$|[ .,:;-])/i.test(r.s.trim())
}
function currentStage(p){
 const rows=p?.rows||[]
 return rows.find(r=>isStage(r)&&!preAdvice(r)&&r.i!=='ali')||
 rows.find(r=>r.i==='ali')||rows.find(isStage)
}
function summary(p){
 const row=currentStage(p)
 if(!row)return 'Oczekiwanie na dane'
 if(preAdvice(row)&&p.rows.some(registration))return 'DPD ma dane przesyłki · oczekiwanie na pierwszy skan'
 return label(row)
}

// AliExpress gives only minutes. Keep original timestamps for display and deduplication.
function historyOrder(a,b){
 const minute=Math.floor(b.t/60000)-Math.floor(a.t/60000)
 if(minute)return minute
 const rank=r=>preAdvice(r)?0:r.i==='ali'||label(r)==='Sprzedawca zgłosił wysyłkę'?1:2
 return rank(b)-rank(a)||b.t-a.t
}

function associatedNumber(text,n){
 const re=/(?:latest tracking number|last[- ]mile tracking number|local tracking number|delivery tracking number|powiązany numer|lokalny numer śledzenia|ostatni numer śledzenia)\s*[:：]\s*([a-z0-9]{6,35})\b/gi
 const ids=[...new Set(Array.from(text.matchAll(re),m=>m[1].toUpperCase()).filter(x=>x!==n&&/\d/.test(x)))]
 return ids.length===1?ids[0]:undefined
}
function extraPairs(n,p,base,alias){
 if(p.localOnly||p.countryFilter||p.other!==''&&p.other!=null||!base.some(([i])=>i===0))return []
 if(!alias||alias===n||!(/^[A-Z0-9]{6,35}$/.test(alias)&&/\d/.test(alias)))return []
 return [[detect(alias),alias]].filter(([i,num])=>!base.some(([j,id])=>i===j&&num===id))
}

function timeline(rows){
 const sorted=[...rows].sort(historyOrder)
 const registrations=sorted.filter(preAdvice)
 const direct=registrations.filter(r=>r.i!==15)
 const first=(direct.length?direct:registrations).at(-1)
 const visible=sorted.filter(r=>!preAdvice(r)||r===first)
 return {visible,additional:registrations.filter(r=>r!==first)}
}
