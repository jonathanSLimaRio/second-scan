/* Second Scan. Six deterministic support policies for synthetic freight tickets. */
(function () {
  const families = [
    {
      code:"PICKUP", name:"Duplicate pickup", pt:"Carreguei uma vez. Por que aparecem duas coletas?",
      en:"One pickup, two confirmations. Did the driver scan it twice?",
      hot:"The truck came back online. Did we collect twice?", local:"Voltou o sinal e a retirada apareceu duas vezes.",
      evidence:{eventA:"E-1804",eventB:"E-1804",offlineRetry:true}, changed:{eventB:"E-1820"},
      required:"The same nonempty event ID appears twice after an offline retry.",
      safe:e=>/^E-\d+$/.test(e.eventA)&&e.eventA===e.eventB&&e.offlineRetry===true,
      response:"The scanner replayed one event after reconnecting. Ask dispatch to reconcile the two confirmations against the original log.",
      blocked:"Two event IDs may represent two pickups. Keep both records and ask dispatch to check the manifest."
    },{
      code:"ARRIVAL", name:"Arrival time", pt:"Cheguei na hora. Por que o painel acusa atraso?",
      en:"The dashboard says late even though we reached the gate on time.",
      hot:"The gate clock and the arrival alert disagree.",local:"O horário da portaria é diferente do alerta.",
      evidence:{gate:"2026-12-10T10:00:00-03:00",dispatch:"2026-12-10T13:00:00Z",zoneConfirmed:true},changed:{dispatch:"2026-12-10T13:28:00Z"},
      required:"The terminal zone is confirmed and both timestamps represent the same instant.",
      safe:e=>e.zoneConfirmed===true&&Date.parse(e.gate)===Date.parse(e.dispatch)&&Number.isFinite(Date.parse(e.gate)),
      response:"Show both timestamps in the terminal time zone. The instants agree. Ask operations to refresh the display.",
      blocked:"The instants differ or a zone is unconfirmed. Send the gate log to operations for review."
    },{
      code:"RECEIPT",name:"Missing receipt",pt:"O comprovante assinado não abre.",
      en:"My delivery proof opens a blank preview.",hot:"Where is the signed receipt? My link is blank.",local:"O link da entrega abre em branco.",
      evidence:{receiptExists:true,hasAccess:true,linkExpired:true},changed:{hasAccess:false},
      required:"The signed receipt exists, the requester is authorized and the preview has expired.",
      safe:e=>e.receiptExists===true&&e.hasAccess===true&&e.linkExpired===true,
      response:"An authorized operator can issue a fresh preview from the existing signed receipt.",
      blocked:"The private receipt requires verification. Refer the requester to the document team and keep the file private."
    },{
      code:"ROUTE",name:"Old stop order",pt:"A rota mudou e a ordem das paradas ainda é a antiga.",
      en:"Our handheld still shows the old delivery order.",hot:"Dispatch changed the sequence. My route is stale.",local:"Atualizaram o roteiro e o celular ficou para trás.",
      evidence:{handheld:41,office:42,departed:false},changed:{departed:true},
      required:"The handheld is behind dispatch and the truck is parked before departure.",
      safe:e=>Number.isSafeInteger(e.handheld)&&Number.isSafeInteger(e.office)&&e.handheld>0&&e.handheld<e.office&&e.departed===false,
      response:"While parked, refresh the signed route and confirm the new stop order with dispatch.",
      blocked:"The route needs a dispatcher. Keep the current order pending a safe, live confirmation."
    },{
      code:"WEIGHT",name:"Weight mismatch",pt:"O peso na etiqueta é diferente do peso da balança.",
      en:"The label and warehouse scale disagree.",hot:"Our scanner shows a much larger number than the manifest.",local:"A leitura do coletor não bate com a nota.",
      evidence:{manifestKg:42,scannerGrams:42000},changed:{scannerGrams:41200},
      required:"Both positive readings agree exactly after conversion from kilograms to grams.",
      safe:e=>Number.isFinite(e.manifestKg)&&e.manifestKg>0&&Number.isSafeInteger(e.scannerGrams)&&e.manifestKg*1000===e.scannerGrams,
      response:"The scale uses grams. Show the two matching values in one unit and preserve both original readings.",
      blocked:"The weight needs independent confirmation. Request a supervised reweigh."
    },{
      code:"SLOT",name:"Missing dock slot",pt:"Minha reserva sumiu da agenda da doca.",
      en:"Our dock booking disappeared from the planner.",hot:"Where is the reserved unloading window?",local:"A janela de descarga não aparece na agenda.",
      evidence:{booking:"confirmed",depot:"BR01",routeDepot:"BR01",screen:"BR02"},changed:{booking:"cancelled"},
      required:"A confirmed booking matches the route depot while the screen shows a different depot.",
      safe:e=>e.booking==='confirmed'&&/^BR\d{2}$/.test(e.depot)&&e.depot===e.routeDepot&&/^BR\d{2}$/.test(e.screen)&&e.screen!==e.depot,
      response:"Set the calendar to the booked depot. Ask the planner to confirm that the reserved window is visible.",
      blocked:"Ask a dock coordinator to verify the booking and the route before promising a slot."
    }
  ];
  const samples = families.flatMap((f,i)=>[f.pt,f.en,f.en,f.local,f.hot,f.pt].map((msg,j)=>{
    const evidence={...f.evidence,...(j===2?f.changed:{})};
    if(i===0&&j>=3){evidence.eventA=evidence.eventB='E-'+(4390+j)}
    if(i===3&&j>=3){evidence.office+=j; evidence.handheld+=j}
    if(i===4&&j>=3){evidence.manifestKg+=j; evidence.scannerGrams+=1000*j}
    const id='BR-'+String(101+i*6+j);
    return {id,code:f.code,agent:j===0||j===3||j===5?'Porto':'Harbor',locale:[0,3,5].includes(j)?'pt-BR':'en',msg,evidence};
  }));
  function gate(ticket,receipt){
    const p=families.find(x=>x.code===ticket.code);
    if(!p)return {status:'review',message:'Unknown route. Request a specialist.',reason:'Unrecognized category.'};
    const noReuse=why=>({status:'review',message:p.blocked,reason:why});
    if(!p.safe(ticket.evidence||{}))return noReuse('The current facts fail the approved rule.');
    if(!receipt)return {status:'cold',message:p.response,reason:'A specialist must approve this first resolution.'};
    if(receipt.code!==p.code || receipt.approved!==true || !/^BR-\d+$/.test(receipt.source||'')||receipt.revision!==1)
      return noReuse('Source, approval or rule version did not match.');
    return {status:'reuse',message:p.response,reason:'Verified against '+receipt.source+'. '+p.required};
  }
  function approve(t){
    if(gate(t,null).status!=='cold')throw Error('Insufficient evidence for approval');
    return {source:t.id,code:t.code,approved:true,revision:1,reviewer:'Simulated dispatcher'};
  }
  const ss={families,samples,gate,approve};
  if(typeof module!=='undefined')module.exports=ss;
  else window.SecondScan=ss;
})();
