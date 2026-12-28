'use strict';
const {families,samples,gate,approve}=window.SecondScan;
const $=s=>document.getElementById(s);
const book=new Map();
const T=window.ScanStats;
const labels={eventA:'First event',eventB:'Second event',offlineRetry:'Retry after reconnect',
  gate:'Gate time',dispatch:'Office clock',zoneConfirmed:'Local zone verified',
  receiptExists:'Receipt on file',hasAccess:'Viewer authorized',linkExpired:'Link expired',
  office:'Dispatch revision',handheld:'Device revision',departed:'Truck departed',
  manifestKg:'Manifest · kg',scannerGrams:'Scale · g',depot:'Booked depot',routeDepot:'Route depot',
  booking:'Booking',screen:'Calendar depot'};
let pos=0;
function el(tag,value,cls){
  const n=document.createElement(tag);
  n.innerText=value;
  if(cls)n.className=cls;
  return n;
}
const showVal=v=>typeof v==='boolean'?(v?'Yes':'No'):String(v);
function draw(){
  const t=samples[pos],idx=Math.floor(pos/6);
  const f=families[idx],rec=book.get(t.code),v=gate(t,rec);
  $('cnt').innerText=String(pos+1).padStart(2,'0')+' / 36';
  document.querySelector('h1').innerText=['One pickup or two?','Was the truck late?','Who can see the receipt?','Which route is current?','Grams or kilograms?','Where did the slot go?'][idx];
  $('ticketNo').innerText=t.id+'  /  '+t.locale;
  $('shift').innerText=t.agent+' agent';
  $('msg').innerText='“'+t.msg+'”';
  $('translation').innerText=t.locale==='pt-BR'?'EN · '+f.en:'PT-BR · '+f.pt;
  $('rail').replaceChildren(...families.map((q,k)=>{
    const b=el('button','','route');
    b.append(el('b','0'+(k+1)),el('span',q.name));
    b.type='button';
    if(idx===k)b.setAttribute('aria-current','true');
    b.onclick=()=>{pos=k*6+(book.has(q.code)?1:0);draw()};
    return b;
  }));
  $('facts').replaceChildren(...Object.entries(t.evidence).map(([k,value])=>{
    const line=el('div','','fact');
    if(f.changed[k]!==undefined && value===f.changed[k])line.classList.add('alert');
    line.append(el('span',labels[k]),el('code',showVal(value)));
    return line;
  }));
  const phase={cold:'01  /  First encounter',reuse:'02  /  Verified match',review:'03  /  Dispatcher review'};
  $('decision').dataset.ruling=v.status;
  $('state').innerText=phase[v.status];
  $('answer').innerText=v.message;
  $('link').innerText=v.status==='cold'?'Casebook search  →  No approved fix':v.status==='reuse'?'✓  Source '+rec.source+'  /  Shift 01': '↳  Reuse blocked  /  '+(rec?.source||'No source');
  $('logic').innerText=v.reason;
  $('receipt').innerText=rec?'Approved in this replay by a simulated dispatcher on '+rec.source+'. Apply only if '+f.required.toLowerCase():'An agent can propose a rule. Your approval stores the first example for this category in local memory.';
  $('next').innerText=v.status==='cold'?'Approve fix and change shifts →':pos===35?'Show replay results →':pos%6===1?'Check the look-alike ticket →':'Open the next ticket →';
}
$('next').onclick=()=>{
  const a=samples[pos];
  if(!book.has(a.code)&&gate(a,null).status==='cold')book.set(a.code,approve(a));
  if(pos<samples.length-1){pos++;draw()}else openMetrics();
};
$('reset').onclick=()=>{pos=0;book.clear();draw()};
function openMetrics(){
  const table=document.createElement('table');
  const row=(arr,tag)=>{let r=document.createElement('tr');for(let str of arr)r.append(el(tag,str));table.append(r)};
  row(['Decision','Tickets','Steps','Input tokens','Avg. ms'],'th');
  for(const g of T.groups)row([{cold:'New',reuse:'Reused',review:'Escalated'}[g.decision],g.count,g.steps,Math.round(g.promptTokens),g.elapsedMs.toFixed(3)],'td');
  $('score').replaceChildren(table,el('p',T.correct+' of '+T.cases+' decisions matched the fixture. The system reused '+T.unsafeReuse+' fixes on unsafe look-alikes.'));
  $('results').showModal();
}
$('summaryBtn').onclick=openMetrics;
$('close').onclick=()=>$('results').close();
draw();

