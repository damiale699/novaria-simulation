import {createWorld,stepWorld,fmtTime,RNG,initializeBusinessModels} from "./engine-v12.js";
import {CityRenderer} from "./renderer-v11.js";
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
  $("#pbody").innerHTML=
   line("In questo momento",c.activity)+
   line("Destinazione",c.destination)+
   line("Famiglia",family.length?family.join(", "):"Vive da solo/a")+
   line("Abitazione",home?.name||(c.osmUnplaced?"Non localizzato: manca una casa reale mappata":"—"))+
   line("Occupazione",c.job+(c.workplaceBusinessId?" · "+(world.businesses.find(b=>b.id===c.workplaceBusinessId)?.name||work?.name||""):""))+
   line("Reddito mensile","€ "+Math.round(c.income).toLocaleString("it-IT"))+
   line("Denaro disponibile","€ "+Math.round(c.money).toLocaleString("it-IT"))+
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
  const companyPanel=company=>{
   const staff=(company.employees||[]).map(id=>world.citizens.find(c=>c.id===id)).filter(Boolean);
   const costs=company.costBreakdown||{};
   const lastDaily=company.history?.find(x=>x.day!==undefined);const lastMonth=company.history?.find(x=>x.monthlyRevenue!==undefined);
   return '<section class="company-detail"><h3>'+company.name+'</h3>'+
    line("Settore",company.category||company.sector)+
    (company.brand?line("Marchio",company.brand):"")+
    (company.operator?line("Gestore registrato su OSM",company.operator):"")+
    (company.address?line("Indirizzo",company.address):"")+
    (company.phone?line("Telefono",company.phone):"")+
    (company.website?line("Sito web",'<a href="'+company.website+'" target="_blank" rel="noopener">Apri sito</a>'):"")+
    (company.openingHours?line("Orari OSM",company.openingHours):line("Orari","Orario standard simulato, non verificato"))+
    line("Stato operativo simulato",company.active===false?"Sospesa nella simulazione":company.openNow?"Aperta ora":"Chiusa ora")+
    line("Dipendenti simulati",staff.length+" · presenti ora "+(company.presentEmployees||0))+
    line("Organico e costo del personale",staff.map(c=>c.name+" · "+c.job+" · "+money(c.income)+"/mese · skill "+(c.skills?.work||0)+"/100 · "+(c.activity==="Al lavoro"?"presente":"non presente")).join(" | ")||"Nessun dipendente assegnato")+
    line("Capacità operativa",company.capacity||0)+
    line("Produttività",Math.round((company.productivity||0)*100)+"% · utilizzo "+Math.round((company.utilization||0)*100)+"%")+
    line("Clienti oggi",company.dailyCustomers||0)+line("Clienti nel mese",company.monthlyCustomers||0)+line("Ricavi oggi",money(company.dailyRevenue))+line("Ricavi nel mese",money((company.monthlyRevenue||0)+(company.dailyRevenue||0)))+
    line("Costi oggi",money(company.dailyCosts))+line("Risultato operativo oggi",money((company.dailyRevenue||0)-(company.dailyCosts||0)))+line("Costi nel mese",money((company.monthlyCosts||0)+(company.dailyCosts||0)))+line("Risultato nel mese",money((company.monthlyRevenue||0)+(company.dailyRevenue||0)-(company.monthlyCosts||0)-(company.dailyCosts||0)))+
    line("Ricavi cumulati simulati",money(company.revenue))+line("Costi cumulati simulati",money(company.costs))+
    line("Margine simulato",(company.margin||0).toFixed(1)+"%")+
    line("Liquidità",money(company.balance))+line("Debiti simulati",money(company.debt))+line("Imposte accantonate",money(company.taxAccrual))+
    line("Patrimonio netto simulato",money(company.netWorth))+
    line("Scorte",company.stock||0)+line("Valore scorte stimato",money(company.inventoryValue))+line("Materie prime",company.rawMaterials||0)+line("Prodotti finiti",company.finishedGoods||0)+line("Produzione oggi",company.dailyProduction||0)+line("Produzione nel mese",company.monthlyProduction||0)+line("Ordini industriali esterni simulati",company.externalOrders||0)+line("Finanziamento pubblico simulato",money(company.publicFunding))+
    line("Ordini ai fornitori",company.orders?.length||0)+line("Dettaglio ordini",company.orders?.map(o=>o.supplier+" · "+o.quantity+" unità · consegna "+Math.max(0,o.daysRemaining).toFixed(1)+" giorni").join(" | ")||"Nessun ordine aperto")+
    line("Reputazione simulata",Math.round(company.reputation||0)+"/100 · qualità "+Math.round(company.quality||0)+"/100")+
    line("Costi fissi mensili stimati dal modello",money(company.monthlyFixed))+
    line("Costi cumulati per voce","Personale "+money(costs.payroll)+" · affitto "+money(costs.rent)+" · utenze "+money(costs.utilities)+" · forniture "+money(costs.supplies)+" · imposte "+money(costs.tax))+
    (lastDaily?line("Ultima chiusura giornaliera","Giorno "+lastDaily.day+" · ricavi "+money(lastDaily.revenue)+" · costi "+money(lastDaily.costs)+" · clienti "+(lastDaily.customers||0)):"")+
    (lastMonth?line("Ultimo bilancio mensile",lastMonth.month+"/"+lastMonth.year+" · ricavi "+money(lastMonth.monthlyRevenue)+" · costi "+money(lastMonth.monthlyCosts)+" · risultato operativo "+money(lastMonth.monthlyProfit)):"")+
    line("Andamento ultimi 3 mesi",company.history?.filter(x=>x.monthlyRevenue!==undefined).slice(0,3).map(x=>x.month+"/"+x.year+" · "+money(x.monthlyRevenue-x.monthlyCosts)).join(" | ")||"Non ancora disponibile")+
    line("Andamento ultimi 7 giorni",company.history?.filter(x=>x.day!==undefined).slice(0,7).map(x=>"G"+x.day+" · "+money(x.profit)).join(" | ")||"Non ancora disponibile")+
    line("Ultime transazioni",company.transactions?.slice(0,5).map(t=>"G"+t.day+" "+t.hour+":00 · "+(typeof t.customer==="string"?(t.customer==="Mercato esterno simulato"?t.customer:world.citizens.find(c=>c.id===t.customer)?.name||t.customer):world.citizens.find(c=>c.id===t.customer)?.name||"Cliente")+" · "+money(t.amount)).join(" | ")||"Nessuna transazione registrata")+
    '<p class="tag">DATI ECONOMICI E PERSONALE SIMULATI · IDENTITÀ GEOGRAFICA OSM</p></section>';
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