import {createWorld,stepWorld,fmtTime,RNG,initializeBusinessModels} from "./engine-v19.js";
import {CityRenderer} from "./renderer-v15.js";
const $=s=>document.querySelector(s);
let world=load(),renderer;
function load(){
 try{
  const x=JSON.parse(localStorage.getItem("novaria-world-v2"));
  if(x&&x.schemaVersion===2&&x.citizens?.length){const state=x.rng?.s;x.rng=new RNG(x.seed);if(Number.isFinite(state))x.rng.s=state>>>0;x.buildings=[];x.roads=[];x.districts=[];x.roadGraph=null;x.businesses=x.businesses||[];x.paused=false;x.speed=x.speed||1;return x}
 }catch(e){console.warn("NOVARIA save migration",e)}
 // The old prototype had no coherent household/economic schema. Start a clean,
 // reproducible v2 world rather than silently mixing incompatible state.
 const w=createWorld();w.rng=new RNG(w.seed);w.paused=false;w.speed=1;return w;
}
function save(){try{const snapshot={...world,buildings:[],roads:[],districts:[],roadGraph:null,businesses:(world.businesses||[]).map(b=>({...b,employees:[...(b.employees||[])],orders:[...(b.orders||[])],history:[...(b.history||[])],transactions:[...(b.transactions||[])],costBreakdown:{...(b.costBreakdown||{})}}))};localStorage.setItem("novaria-world-v2",JSON.stringify(snapshot))}catch(e){console.warn("NOVARIA save failed",e)}}
function closePanel(){$("#panel").classList.remove("show");world.selectedId=null;renderer.draw()}
function line(label,value){return '<p><b>'+label+'</b><br>'+value+'</p>'}
function inspect(hit){
 if(!hit){closePanel();return}
 const panel=$("#panel");panel.classList.add("show");
 if(hit.kind==="citizen"){
  const c=world.citizens.find(x=>x.id===hit.id);if(!c)return;
  world.selectedId=c.id;
  const home=world.buildings.find(b=>b.id===c.homeId),work=world.buildings.find(b=>b.id===c.workId);
  const hh=world.households.find(x=>x.id===c.householdId);
  const family=(hh?.members||[]).filter(id=>id!==c.id).map(id=>world.citizens.find(x=>x.id===id)?.name).filter(Boolean);
  const friends=c.relationships.filter(x=>x.type!=="famiglia").sort((a,b)=>b.strength-a.strength).slice(0,3).map(r=>world.citizens.find(x=>x.id===r.id)?.name).filter(Boolean);
  $("#ptag").textContent=c.trait+" · "+Math.round(c.age)+" ANNI";
  $("#ptitle").textContent=c.name;
  const householdMoney=n=>"€ "+Math.round(n||0).toLocaleString("it-IT");
  $("#pbody").innerHTML=
   line("In questo momento",c.activity)+
   line("Destinazione",c.destination)+
   line("Famiglia",family.length?family.join(", "):"Vive da solo/a")+
   line("Abitazione",home?.name||(c.osmUnplaced?"Non localizzato: manca una casa reale mappata":"—"))+
   line("Occupazione",c.job+(c.workplaceBusinessId?" · "+(world.businesses.find(b=>b.id===c.workplaceBusinessId)?.name||work?.name||""):""))+
   line("Reddito mensile","€ "+Math.round(c.income).toLocaleString("it-IT"))+
   line("Sostegno al reddito",c.job==="Disoccupato"&&c.previousIncome&&world.time.day<=(c.benefitEndDay||0)?"Indennità teorica fino al giorno "+c.benefitEndDay:"Nessuna indennità attiva")+
   line("Denaro personale","€ "+Math.round(c.money).toLocaleString("it-IT"))+
   line("Bilancio familiare",(()=>{const h=world.households.find(x=>x.id===c.householdId);return h?"Conto "+householdMoney(h.balance)+" · debito "+householdMoney(h.debt)+" · arretrati "+householdMoney(h.arrears):"Non disponibile"})())+
   line("Casa e spese",(()=>{const h=world.households.find(x=>x.id===c.householdId);return h?(h.tenure==="affitto"?"In affitto · canone "+householdMoney(h.monthlyRent)+"/mese":"Proprietà · manutenzione "+householdMoney(h.monthlyPropertyCosts)+"/mese · mutuo "+householdMoney(h.mortgage)+"/mese")+" · bollette e spese essenziali "+householdMoney((h.monthlyUtilities||0)+(h.monthlyFood||0)+(h.monthlyTransport||0)+(h.monthlyHealth||0)+(h.monthlySchool||0)+(h.monthlyPropertyCosts||0))+"/mese":"Non disponibile"})())+
   line("Entrate e uscite familiari",(()=>{const h=world.households.find(x=>x.id===c.householdId);return h?"Entrate registrate "+householdMoney(h.monthlyIncome)+"/mese · uscite "+householdMoney(h.monthlyExpenses)+"/mese · saldo "+householdMoney(h.monthlySavings):"Non disponibile"})())+
   line("Situazione finanziaria familiare",(()=>{const h=world.households.find(x=>x.id===c.householdId);return h?(h.arrearsDays>=30?"In grave difficoltà · "+h.arrearsDays+" giorni di arretrato":h.debt>0?"Indebitamento attivo":"Regolare"):"Non disponibile"})())+
   line("Rischio abitativo",(()=>{const h=world.households.find(x=>x.id===c.householdId);return h?h.housingStatus+" · arretrati abitativi "+householdMoney(h.housingArrears):"Non disponibile"})())+
   line("Obiettivo personale",c.goal||"—")+
   line("Bisogni","Fame "+Math.round(c.need.hunger)+"% · Energia "+Math.round(c.need.energy)+"% · Socialità "+Math.round(c.need.social)+"%")+
   line("Benessere",Math.round(c.happiness)+" / 100")+
   line("Relazioni",friends.length?friends.join(", "):"Sta ancora costruendo la propria rete sociale")+
   line("Ricordi recenti",(c.memory||[]).slice(0,3).map(m=>m.text).join(" · ")||"Nessun ricordo significativo registrato")+
   '<p class="tag">IDENTITÀ SIMULATA · '+c.id+'</p>';
  renderer.follow(c);
 }else{
  const b=world.buildings.find(x=>x.id===hit.id);if(!b)return;
  world.selectedId=null;
  const companies=world.businesses.filter(x=>x.buildingId===b.id);
  const money=n=>"€ "+Math.round(n||0).toLocaleString("it-IT");
  const section=(title,body,open=false)=>'<details class="dossier-section" '+(open?'open':'')+'><summary>'+title+'</summary><div class="dossier-content">'+body+'</div></details>';
  const companyPanel=company=>{
   const staff=(company.employees||[]).map(id=>world.citizens.find(c=>c.id===id)).filter(Boolean);
   const owner=world.citizens.find(c=>c.id===company.ownerId);
   const owners=(company.ownership||[{citizenId:company.ownerId,share:company.ownerShare||100}]).map(o=>{const c=world.citizens.find(x=>x.id===o.citizenId);return (c?.name||"Socio non disponibile")+" · "+o.share+"%";}).join(" | ");
   const costs=company.costBreakdown||{};
   const lastDaily=company.history?.find(x=>x.day!==undefined),lastMonth=company.history?.find(x=>x.monthlyRevenue!==undefined);
   const suppliers=[...new Set((company.orders||[]).map(o=>o.supplier).filter(Boolean))];
   const identity=line("Settore",company.category||company.sector)+(company.brand?line("Marchio",company.brand):"")+(company.operator?line("Gestore registrato su OSM",company.operator):"")+(company.address?line("Indirizzo",company.address):"")+(company.phone?line("Telefono",company.phone):"")+(company.website?line("Sito web",'<a href="'+company.website+'" target="_blank" rel="noopener">Apri sito</a>'):"")+(company.openingHours?line("Orari OSM",company.openingHours):line("Orari","Orario standard simulato, non verificato"));
   const management=line("Titolare principale",owner?owner.name+" · "+Math.round(owner.age)+" anni":"Non assegnato")+
    line("Soci e quote",owners||"Non assegnati")+
    line("Quota di proprietà simulata",(company.ownerShare||100)+"%")+
    line("Forma giuridica del modello",company.legalForm||"Impresa individuale simulata")+
    line("Stato",company.active===false?"Sospesa nella simulazione":company.openNow?"Aperta ora":"Chiusa ora")+
    line("Reputazione e qualità",Math.round(company.reputation||0)+"/100 · "+Math.round(company.quality||0)+"/100")+
    line("Concorrenza locale",String(company.competitorCount||0)+" concorrenti · quota mercato simulata "+(company.marketShare||0)+"%")+
    line("Prezzo medio concorrenti",money(company.averageCompetitorPrice));
   const people=line("Organico",staff.length+" dipendenti · "+(company.presentEmployees||0)+" presenti")+
    line("Costo mensile teorico del personale",money(staff.reduce((sum,c)=>sum+(c.income||0),0)))+
    line("Contratti e retribuzioni","Retribuzioni mensili simulate; aumenti legati a competenze e risultati aziendali.")+
    line("Ultimo aumento",company.lastNegotiatedRaise?world.citizens.find(c=>c.id===company.lastNegotiatedRaise.citizenId)?.name+" · "+money(company.lastNegotiatedRaise.oldWage)+" → "+money(company.lastNegotiatedRaise.newWage):"Nessuna trattativa recente")+
    line("Dipendenti",staff.map(c=>c.name+" · "+c.job+" · "+money(c.income)+"/mese · competenza "+(c.skills?.work||0)+"/100 · "+(c.activity==="Al lavoro"?"presente":"assente")).join(" | ")||"Nessun dipendente assegnato")+
    line("Capacità e produttività",(company.capacity||0)+" unità/clienti · "+Math.round((company.productivity||0)*100)+"% · utilizzo "+Math.round((company.utilization||0)*100)+"%");
   const finance=line("Liquidità",money(company.balance))+
    line("Debiti e fido",money(company.debt)+" / "+money(company.creditLimit))+
    line("Patrimonio netto simulato",money(company.netWorth))+
    line("Ricavi oggi / mese",money(company.dailyRevenue)+" / "+money((company.monthlyRevenue||0)+(company.dailyRevenue||0)))+
    line("Costi oggi / mese",money(company.dailyCosts)+" / "+money((company.monthlyCosts||0)+(company.dailyCosts||0)))+
    line("Risultato operativo mese",money((company.monthlyRevenue||0)+(company.dailyRevenue||0)-(company.monthlyCosts||0)-(company.dailyCosts||0)))+
    line("Ricavi e costi cumulati",money(company.revenue)+" / "+money(company.costs))+
    line("Margine simulato",(company.margin||0).toFixed(1)+"%")+
    line("Imposte accantonate",money(company.taxAccrual))+
    line("Utili distribuiti ai soci",money(company.dividendsPaid))+
    line("Costi per voce","Personale "+money(costs.payroll)+" · affitto "+money(costs.rent)+" · utenze "+money(costs.utilities)+" · forniture "+money(costs.supplies)+" · imposte "+money(costs.tax))+
    line("Costi fissi mensili del modello",money(company.monthlyFixed));
   const operations=line("Clienti oggi / mese",(company.dailyCustomers||0)+" / "+(company.monthlyCustomers||0))+
    line("Produzione oggi / mese",(company.dailyProduction||0)+" / "+(company.monthlyProduction||0))+
    line("Scorte e valore",String(company.stock||0)+" unità · "+money(company.inventoryValue))+
    line("Materie prime e prodotti finiti",(company.rawMaterials||0)+" / "+(company.finishedGoods||0))+
    line("Ordini aperti",(company.orders||[]).length)+
    line("Fornitori collegati",suppliers.join(", ")||"Nessun ordine in consegna")+
    line("Dettaglio ordini",(company.orders||[]).map(o=>(o.supplier||"Fornitore esterno")+" · "+(o.quantity||o.rawMaterials||0)+" unità · "+Math.max(0,o.daysRemaining).toFixed(1)+" giorni").join(" | ")||"Nessun ordine aperto")+
    line("Ordini B2B evasi",company.externalOrders||0)+
    line("Finanziamento pubblico simulato",money(company.publicFunding));
   const history=(lastDaily?line("Ultima chiusura giornaliera","Giorno "+lastDaily.day+" · ricavi "+money(lastDaily.revenue)+" · costi "+money(lastDaily.costs)+" · clienti "+(lastDaily.customers||0)):"")+
    (lastMonth?line("Ultimo bilancio mensile",lastMonth.month+"/"+lastMonth.year+" · ricavi "+money(lastMonth.monthlyRevenue)+" · costi "+money(lastMonth.monthlyCosts)+" · risultato operativo "+money(lastMonth.monthlyProfit)):"")+
    line("Andamento ultimi 3 mesi",company.history?.filter(x=>x.monthlyRevenue!==undefined).slice(0,3).map(x=>x.month+"/"+x.year+" · "+money(x.monthlyRevenue-x.monthlyCosts)).join(" | ")||"Non ancora disponibile")+
    line("Andamento ultimi 7 giorni",company.history?.filter(x=>x.day!==undefined).slice(0,7).map(x=>"G"+x.day+" · "+money(x.profit)).join(" | ")||"Non ancora disponibile")+
    line("Ultime transazioni",company.transactions?.slice(0,8).map(t=>"G"+t.day+" "+t.hour+":00 · "+(t.customerName|| (typeof t.customer==="string"?(t.customer==="Mercato esterno simulato"?t.customer:world.citizens.find(c=>c.id===t.customer)?.name||t.customer):world.citizens.find(c=>c.id===t.customer)?.name||"Cliente"))+" · "+money(t.amount)).join(" | ")||"Nessuna transazione registrata");
   return '<section class="company-detail"><h3>'+company.name+'</h3>'+
    '<p class="dossier-note">Dati economici, titolarità e personale sono simulati; identità e localizzazione derivano da OpenStreetMap.</p>'+
    section("Identità e contatti",identity,true)+section("Proprietà e gestione",management)+section("Personale e capacità",people)+section("Contabilità e finanza",finance)+section("Operazioni, scorte e filiera",operations)+section("Storico e movimenti",history)+
    '</section>';
  };
  $("#ptag").textContent=companies.length?"ATTIVITÀ ECONOMICHE · "+companies.length:"LUOGO DELLA CITTÀ";
  $("#ptitle").textContent=b.name;
  $("#pbody").innerHTML=
   line("Categoria geografica",b.type)+
   line("Origine geografica",b.footprint?"Impronta edificio OpenStreetMap":b.realWorld?"Punto attività OpenStreetMap":"Dato simulato")+
   (b.businessNames?.length?line("Attività presenti",b.businessNames.join(", ")):"")+
   (b.osmTags?.["addr:street"]?line("Indirizzo OSM",[b.osmTags["addr:street"],b.osmTags["addr:housenumber"]].filter(Boolean).join(" ")):"")+
   line("Lavoratori associati",b.workers.length)+
   (companies.length?companies.map(companyPanel).join(""):"<p>Nessuna attività economica verificata associata a questo edificio. Non viene inventata un'azienda.</p>");
 }
 renderer.draw();save();
}
function render(){
 $("#clock").textContent="Giorno "+world.time.day+" · "+fmtTime(world.time);
 $("#population").textContent=world.citizens.length;
 const working=world.citizens.filter(c=>c.activity==="Al lavoro").length;
 const outside=world.citizens.filter(c=>c.activity==="In giro"||c.activity==="A fare acquisti").length;
 const school=world.citizens.filter(c=>c.activity==="A scuola").length;
 const unplaced=world.citizens.filter(c=>c.osmUnplaced).length;
 $("#stats").innerHTML="<strong>Verdello è viva</strong>"+working+" al lavoro · "+school+" a scuola · "+outside+" in giro"+(unplaced?" · "+unplaced+" senza abitazione mappata":"");
 $("#activity").textContent=world.events[0]?.text||"La vita quotidiana scorre a Verdello";
 $("#play").textContent=world.paused?"▶ AVVIA":"Ⅱ PAUSA";
 renderer.draw();
}
function tick(n=1){for(let i=0;i<n;i++)stepWorld(world,10);render();save()}
renderer=new CityRenderer($("#map"),world,inspect,()=>{initializeBusinessModels(world);save()});
$("#step").onclick=()=>tick(6);
$("#play").onclick=()=>{world.paused=!world.paused;render();save()};
$("#speed").onchange=e=>{world.speed=Number(e.target.value);save()};
$("#close").onclick=closePanel;
$("#reset").onclick=()=>{if(confirm("Vuoi ricominciare la simulazione? Tutti i progressi locali verranno azzerati.")){localStorage.removeItem("novaria-world-v2");const fresh=createWorld();fresh.rng=new RNG(fresh.seed);fresh.paused=false;fresh.speed=1;Object.assign(world,fresh);closePanel();render();save()}};
setInterval(()=>{if(!world.paused)tick(world.speed||1)},1000);
render();