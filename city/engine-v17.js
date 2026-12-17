// NOVARIA Simulation Core v17 · walk-speed calibration — deterministic, agent-based local simulation.
export class RNG{
 constructor(seed=20261217){this.s=seed>>>0||1}
 next(){this.s=(1664525*this.s+1013904223)>>>0;return this.s/4294967296}
 int(a,b){return Math.floor(this.next()*(b-a+1))+a}
 pick(a){return a[Math.floor(this.next()*a.length)]}
}
const first=["Luca","Giulia","Marco","Sara","Matteo","Elena","Andrea","Sofia","Paolo","Chiara","Davide","Alice","Francesco","Martina","Simone","Anna","Michele","Laura","Stefano","Irene","Giorgio","Marta","Fabio","Claudia","Enrico","Valentina","Tommaso","Beatrice","Riccardo","Noemi"];
const last=["Rossi","Bianchi","Colombo","Romano","Ricci","Marino","Greco","Bruno","Gallo","Conti","Costa","Fontana","Moretti","Barbieri","Lombardi","Villa","Riva","Galli","Sala","Ferri"];
const jobs=["Impiegato","Insegnante","Commessa","Cuoco","Artigiano","Infermiere","Autista","Tecnico","Studente","Libero professionista","Disoccupato","Pensionato"];
const traits=["socievole","riservato","ambizioso","pragmatico","generoso","curioso","prudente","impulsivo"];
const W=1200,H=900;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createWorld(seed=20261217){
 const rng=new RNG(seed),buildings=[],roads=[],citizens=[],events=[],households=[],businesses=[];
 const districts=[{id:"centro",name:"Centro",x:0,y:0,w:400,h:450},{id:"nord",name:"Borgo Nuovo",x:400,y:0,w:400,h:450},{id:"sud",name:"Residenziale",x:0,y:450,w:600,h:450},{id:"est",name:"Zona produttiva",x:600,y:450,w:600,h:450}];
 for(let x=80;x<W;x+=160)roads.push({x1:x,y1:0,x2:x,y2:H});
 for(let y=80;y<H;y+=160)roads.push({x1:0,y1:y,x2:W,y2:y});
 const types=[["casa","Casa",34],["negozio","Negozio",12],["ufficio","Ufficio",8],["servizio","Servizio",6],["fabbrica","Azienda",5],["scuola","Scuola",2],["parco","Parco",4],["municipio","Municipio",1],["bar","Bar",5]];
 let bid=1;
 for(let y=35;y<H-35;y+=80)for(let x=35;x<W-35;x+=80){
  if(x%160<55&&y%160<55)continue;
  const totalWeight=types.reduce((sum,item)=>sum+item[2],0);let roll=rng.int(1,totalWeight),chosenType=types[0];for(const item of types){roll-=item[2];if(roll<=0){chosenType=item;break}}const [type,label]=chosenType;
  buildings.push({id:"B"+bid++,type,name:(type==="casa"?"Residenza ":label+" ")+bid,x:x+rng.int(-12,12),y:y+rng.int(-12,12),w:type==="casa"?34:42,h:type==="casa"?30:38,capacity:type==="casa"?5:type==="ufficio"?18:12,workers:[],owner:null,stock:rng.int(65,130),open:true,visitors:0});
 }
 const homes=buildings.filter(b=>b.type==="casa"),workplaces=buildings.filter(b=>["negozio","ufficio","fabbrica","servizio","scuola","bar","municipio"].includes(b.type));
 for(const b of workplaces){const business={id:"C"+b.id,name:b.name,buildingId:b.id,sector:b.type,employees:[],balance:rng.int(12000,55000),revenue:0,costs:0,stock:b.stock,active:true};businesses.push(business);b.businessId=business.id}
 const homePools=homes.map(h=>({home:h,remaining:Math.max(1,Math.min(5,h.capacity))}));
 let householdSeq=1;
 while(citizens.length<100&&homePools.some(p=>p.remaining>0)){
  const available=homePools.filter(p=>p.remaining>0);const pool=rng.pick(available);if(!pool)break;
  const count=Math.min(100-citizens.length,pool.remaining,rng.int(1,Math.min(3,pool.remaining)));
  const hh={id:"F"+String(householdSeq++).padStart(3,"0"),homeId:pool.home.id,members:[],balance:rng.int(500,5000),monthlyExpenses:0,history:[]};
  households.push(hh);pool.remaining-=count;
  for(let j=0;j<count;j++){
   const age=rng.int(5,82);let job=age<18?"Studente":age>66?"Pensionato":rng.pick(jobs.slice(0,11));
   const eligible=workplaces.filter(b=>b.workers.length<b.capacity);const workplace=job==="Pensionato"||job==="Disoccupato"||job==="Studente"?null:(eligible.length?rng.pick(eligible):null);if(!workplace&&age>=18&&age<=66&&job!=="Disoccupato")job="Disoccupato";
   const c={id:"P"+String(citizens.length+1).padStart(3,"0"),name:rng.pick(first)+" "+rng.pick(last),age,job,trait:rng.pick(traits),homeId:pool.home.id,householdId:hh.id,workId:workplace?.id||null,workplaceBusinessId:workplace?businesses.find(x=>x.buildingId===workplace.id)?.id||null:null,x:pool.home.x,y:pool.home.y,tx:pool.home.x,ty:pool.home.y,activity:"A casa",destination:"Casa",need:{hunger:rng.int(15,55),energy:rng.int(30,85),social:rng.int(20,80),safety:rng.int(5,20),belonging:rng.int(10,55)},money:rng.int(200,4500),income:job==="Pensionato"?rng.int(850,1450):job==="Disoccupato"||job==="Studente"?0:rng.int(1150,2600),happiness:rng.int(48,85),relationships:[],history:[],memory:[],skills:{work:rng.int(15,85),social:rng.int(15,85)},goal:rng.pick(["risparmiare","fare carriera","stare con la famiglia","conoscere persone","migliorare la casa"]),speed:.35+rng.next()*.35,route:[],routeIndex:0,lastPlan:"",lastPayDay:0};
   citizens.push(c);hh.members.push(c.id);if(workplace){workplace.workers.push(c.id);const company=businesses.find(x=>x.buildingId===workplace.id);if(company)company.employees.push(c.id)}
  }
 }
 for(const hh of households){const members=hh.members.map(id=>citizens.find(c=>c.id===id));for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++){members[i].relationships.push({id:members[j].id,type:"famiglia",strength:85,trust:90,lastMet:0});members[j].relationships.push({id:members[i].id,type:"famiglia",strength:85,trust:90,lastMet:0})}}
 const world={schemaVersion:2,seed,rng,time:{day:1,hour:6,minute:0,year:2026,month:1},districts,roads,buildings,citizens,households,businesses,events,ledger:[],stats:{transactions:0,visits:0,wagesPaid:0,births:0,deaths:0},selectedId:null,paused:true,roadGraph:null,weather:"sereno",politics:{mayor:"Amministrazione provvisoria",term:0,nextElectionDay:1460}};
 initializeHouseholdModels(world);initializeBusinessModels(world);
 addEvent(world,"NOVARIA nasce: una comunità di "+citizens.length+" abitanti prende vita.");
 return world;
}
export function addEvent(w,text,people=[]){
 const event={id:"E"+(w.events.length+1),day:w.time.day,hour:w.time.hour,year:w.time.year,text,people};
 w.events.unshift(event);if(w.events.length>120)w.events.pop();
 if(!w.ledger)w.ledger=[];w.ledger.unshift({...event});if(w.ledger.length>500)w.ledger.pop();
}
function nearestRoadNode(graph,x,y){
 let best=0,bd=Infinity;for(let i=0;i<graph.nodes.length;i++){const n=graph.nodes[i],d=(n.x-x)**2+(n.y-y)**2;if(d<bd){bd=d;best=i}}return best;
}
function heapPush(h,item){h.push(item);let i=h.length-1;while(i>0){const p=(i-1)>>1;if(h[p].cost<=item.cost)break;h[i]=h[p];i=p}h[i]=item}
function heapPop(h){const root=h[0],last=h.pop();if(h.length){let i=0;while(true){let l=i*2+1,r=l+1,s=i;if(l<h.length&&h[l].cost<h[s].cost)s=l;if(r<h.length&&h[r].cost<h[s].cost)s=r;if(s===i)break;h[i]=h[s];i=s}h[i]=last}return root}
function findRoadRoute(graph,start,end){
 const a=nearestRoadNode(graph,start.x,start.y),b=nearestRoadNode(graph,end.x,end.y);if(a===b)return [graph.nodes[a]];
 const d=new Float64Array(graph.nodes.length);d.fill(Infinity);d[a]=0;const prev=new Int32Array(graph.nodes.length);prev.fill(-1);const heap=[];heapPush(heap,{id:a,cost:0});
 while(heap.length){const cur=heapPop(heap),u=cur.id;if(cur.cost!==d[u])continue;if(u===b)break;for(const e of graph.edges[u]){const nd=cur.cost+e.cost;if(nd<d[e.to]){d[e.to]=nd;prev[e.to]=u;heapPush(heap,{id:e.to,cost:nd})}}}
 if(!Number.isFinite(d[b]))return [];const path=[];for(let v=b;v!==-1;v=prev[v]){path.push(graph.nodes[v]);if(v===a)break}return path.reverse();
}
function setDestination(c,b,label,w){
 if(!b)return;
 c.tx=b.x;c.ty=b.y;const workplace=w.businesses?.find(x=>x.id===c.workplaceBusinessId);c.destination=label==="Al lavoro"&&workplace?workplace.name:b.name;c.targetBusinessId=(label==="A fare acquisti"||label==="A un servizio")&&w.businesses?.some(x=>x.id===b.id)?b.id:null;c.activity=label;c.route=[];
 if(w.roadGraph?.nodes?.length){
  const path=findRoadRoute(w.roadGraph,{x:c.x,y:c.y},{x:b.x,y:b.y});
  if(path.length)c.route=[...path,{x:b.x,y:b.y}];
 }
 if(!c.route.length)c.route=[{x:b.x,y:b.y}];
 c.routeIndex=0;c.lastPlan=label+" → "+c.destination;
}
function chooseShop(c,w){
 const shops=(w.businesses||[]).filter(b=>["negozio","bar"].includes(b.sector)&&b.active!==false&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&b.stock>0);
 if(!shops.length)return null;
 return shops.reduce((best,b)=>{
  const score=x=>dist(c,x)-Math.min(100,(x.reputation||60))*.32+Math.max(0,(x.unitPrice||18)-10)*.65;
  return !best||score(b)<score(best)?b:best;
 },null);
}
function targetFor(c,w){
 const h=w.time.hour,rawHome=w.buildings.find(b=>b.id===c.homeId),home=rawHome&&!rawHome.osmUnmatched?rawHome:null,rawWork=w.buildings.find(b=>b.id===c.workId),company=(w.businesses||[]).find(b=>b.id===c.workplaceBusinessId&&b.active),work=company||rawWork&&!rawWork.osmUnmatched?company||rawWork:null;
 if(!home)return [null,"Non localizzato"];
 if(c.age<6)return [home,"A casa"];
 if(c.age<18){const school=w.buildings.find(b=>b.type==="scuola"&&!b.osmUnmatched);if(h>=8&&h<13&&school)return [school,"A scuola"];return [home,"A casa"]}
 if(h>=8&&h<17&&work&&c.job!=="Pensionato"&&c.job!=="Disoccupato")return [work,"Al lavoro"];
 if(h>=7&&h<21&&c.need.hunger>48){const shop=chooseShop(c,w);if(shop&&shop.openNow!==false)return [shop,"A fare acquisti"]}
 if(h>=17&&h<19&&c.age>=18&&c.nextServiceDay!==undefined&&w.time.day>=c.nextServiceDay){
  const services=(w.businesses||[]).filter(b=>["servizio","ufficio"].includes(b.sector)&&b.active!==false&&b.openNow&&Number.isFinite(b.x)&&Number.isFinite(b.y));
  const service=services.reduce((best,b)=>!best||dist(c,b)<dist(c,best)?b:best,null);if(service)return [service,"A un servizio"];
 }
 if(h>=18&&h<22&&c.need.social>62){const place=w.buildings.find(b=>b.type==="parco"&&!b.osmUnmatched)||chooseShop(c,w);if(place)return [place,"In giro"]}
 return [home,"A casa"];
}
function moveCitizen(c,w,minutes){
 const route=c.route||[],target=route[c.routeIndex]||{x:c.tx,y:c.ty};
 let dx=target.x-c.x,dy=target.y-c.y,d=Math.hypot(dx,dy),remaining=c.speed*minutes*80;
 while(d<=remaining&&c.routeIndex<route.length-1){
  c.x=target.x;c.y=target.y;remaining-=d;c.routeIndex++;
  const next=route[c.routeIndex];dx=next.x-c.x;dy=next.y-c.y;d=Math.hypot(dx,dy);
 }
 if(d>0.5){const amount=Math.min(d,remaining);c.x+=dx/d*amount}
 else if(c.routeIndex>=route.length-1){c.x=c.tx;c.y=c.ty}
}
function recordMemory(c,text,w){c.memory.unshift({day:w.time.day,text});if(c.memory.length>30)c.memory.pop();c.history.unshift({day:w.time.day,text});if(c.history.length>30)c.history.pop()}
function updateNeeds(c,minutes){
 c.need.hunger=clamp(c.need.hunger+minutes*.035,0,100);
 c.need.energy=clamp(c.need.energy+minutes*(c.activity==="A casa"?.065:-.012),0,100);
 c.need.social=clamp(c.need.social+minutes*.012,0,100);
 c.need.belonging=clamp(c.need.belonging+minutes*.0015,0,100);
 c.happiness=clamp(c.happiness+(c.need.hunger<35&&c.need.social<55?.015:-.008)*minutes,0,100);
}

function initializeHouseholdModels(w){
 w.publicFinance=w.publicFinance||{treasury:0,socialContributions:0,benefitsPaid:0,publicServices:0};
 for(const hh of w.households||[]){
  if(hh.financeInitialized)continue;
  const members=(hh.members||[]).map(id=>w.citizens.find(c=>c.id===id)).filter(Boolean);
  let hash=2166136261;for(const ch of String(hh.id))hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  const seed=hash>>>0,ownerOccupied=seed%100<64;
  hh.tenure=ownerOccupied?"proprietà":"affitto";
  hh.monthlyRent=ownerOccupied?0:Math.round(440+(seed%360));
  hh.monthlyPropertyCosts=ownerOccupied?Math.round(230+(seed%240)):0;
  hh.mortgage=ownerOccupied&&seed%3===0?Math.round(260+(seed%390)):0;
  hh.landlordHouseholdId=null;
  if(!ownerOccupied&&w.households.length>1){
   const others=w.households.filter(x=>x.id!==hh.id);
   hh.landlordHouseholdId=others[(seed>>>5)%others.length]?.id||null;
  }
  hh.monthlyUtilities=Math.round(115+members.length*28);
  hh.monthlyFood=Math.round(members.length*225);
  hh.monthlyTransport=Math.round(members.filter(c=>c.workplaceBusinessId||c.job==="Studente").length*72);
  hh.monthlyHealth=Math.round(members.length*34);
  hh.monthlySchool=Math.round(members.filter(c=>c.age>=6&&c.age<19).length*26);
  hh.monthlyIncome=0;hh.monthlyExpenses=hh.monthlyExpenses||0;hh.monthlySavings=0;
  hh.debt=hh.debt||0;hh.arrears=hh.arrears||0;hh.arrearsDays=hh.arrearsDays||0;hh.housingArrears=hh.housingArrears||0;hh.housingArrearsDays=hh.housingArrearsDays||0;hh.housingStatus=hh.housingStatus||"regolare";
  hh.creditLimit=hh.creditLimit??Math.round(500+members.length*450);
  hh.history=hh.history||[];hh.lastFinanceDay=w.time.day;
  hh.financeInitialized=true;
 }
}
function householdDailyClose(w){
 for(const hh of w.households||[]){
  const members=(hh.members||[]).map(id=>w.citizens.find(c=>c.id===id)).filter(Boolean);
  if(!hh.financeInitialized)continue;
  const workers=members.filter(c=>c.workplaceBusinessId&&c.job!=="Disoccupato").length;
  const dailyRent=(hh.monthlyRent||0)/30,dailyMortgage=(hh.mortgage||0)/30;
  const dailyBills=((hh.monthlyUtilities||0)+(hh.monthlyFood||0)+(hh.monthlyTransport||0)+(hh.monthlyHealth||0)+(hh.monthlySchool||0)+(hh.monthlyPropertyCosts||0))/30;
  const essential=dailyRent+dailyMortgage+dailyBills;
  const due=essential+(hh.arrears||0)*.02/30;
  const paidAmount=Math.min(Math.max(0,hh.balance),due);hh.balance=Math.max(0,hh.balance-paidAmount);
  if(paidAmount>=due){hh.arrears=0;hh.arrearsDays=0}
  else{
   const shortfall=due-paidAmount;
   const availableCredit=Math.max(0,(hh.creditLimit||0)-(hh.debt||0));
   const borrowed=Math.min(shortfall,availableCredit);hh.debt=(hh.debt||0)+borrowed;hh.arrears=(hh.arrears||0)+(shortfall-borrowed);hh.arrearsDays=(hh.arrearsDays||0)+1;
  }
  const housingDue=dailyRent+dailyMortgage,housingShortfall=Math.max(0,housingDue-paidAmount);
  if(housingShortfall>0){hh.housingArrears=(hh.housingArrears||0)+housingShortfall;hh.housingArrearsDays=(hh.housingArrearsDays||0)+1}
  else{hh.housingArrearsDays=0;hh.housingArrears=Math.max(0,(hh.housingArrears||0)-Math.max(0,paidAmount-essential))}
  const previousHousingStatus=hh.housingStatus||"regolare";
  if(hh.housingArrearsDays>=150)hh.housingStatus=hh.tenure==="affitto"?"sfratto esecutivo":"esecuzione immobiliare";
  else if(hh.housingArrearsDays>=90)hh.housingStatus=hh.tenure==="affitto"?"procedura di sfratto":"rischio pignoramento";
  else if(hh.arrearsDays>=30)hh.housingStatus="morosità";
  else if(hh.housingArrearsDays===0)hh.housingStatus="regolare";
  if(hh.housingStatus!==previousHousingStatus&&["procedura di sfratto","sfratto esecutivo","rischio pignoramento","esecuzione immobiliare"].includes(hh.housingStatus)){
   addEvent(w,"Famiglia "+hh.id+": situazione abitativa critica ("+hh.housingStatus+").",members.map(c=>c.id));
  }
  if(hh.tenure==="affitto"&&hh.landlordHouseholdId){
   const landlord=(w.households||[]).find(x=>x.id===hh.landlordHouseholdId);
   if(landlord)landlord.balance=(landlord.balance||0)+Math.min(dailyRent,paidAmount);
  }
  hh.monthlyExpenses=(hh.monthlyExpenses||0)+essential;
  hh.lastDailyOutflow=essential;hh.lastDailyIncome=0;
  const allowance=Math.min(hh.balance,members.length*2.2);
  if(allowance>0){hh.balance-=allowance;for(const c of members)c.money=(c.money||0)+allowance/Math.max(1,members.length)}
  if(hh.arrearsDays>=30&&!hh.financialDistressNotified){hh.financialDistressNotified=true;addEvent(w,"La famiglia "+hh.id+" accumula arretrati: le spese essenziali non sono più coperte.",members.map(c=>c.id))}
  if(hh.arrearsDays===0)hh.financialDistressNotified=false;
  if(hh.debt>Math.max(1800,(hh.monthlyIncome||0)*2)||hh.arrearsDays>=30){
   for(const c of members)c.happiness=clamp(c.happiness-.12,0,100);
  }
 }
}

function householdMonthClose(w){
 if(w.time.day%30!==0||w.time.hour!==0||w.time.minute!==0)return;
 for(const hh of w.households||[]){
  if(!hh.financeInitialized)continue;
  const interest=(hh.debt||0)*.012;hh.debt+=interest;
  hh.monthlySavings=(hh.monthlyIncome||0)-(hh.monthlyExpenses||0);
  hh.history.unshift({day:w.time.day,month:w.time.month,year:w.time.year,income:hh.monthlyIncome||0,expenses:hh.monthlyExpenses||0,savings:hh.monthlySavings,balance:hh.balance,debt:hh.debt,arrears:hh.arrears});
  if(hh.history.length>24)hh.history.length=24;
  hh.monthlyIncome=0;hh.monthlyExpenses=0;hh.monthlyPurchases=0;
 }
}

function payCitizenIncome(w,c){
 const hh=(w.households||[]).find(x=>x.id===c.householdId);
 if(!hh)return;
 let gross=0,source="stipendio",company=null;
 if(c.job==="Pensionato"&&c.income>0){gross=c.income/22;source="pensione"}
 else if(c.job==="Disoccupato"&&(c.previousIncome||0)>0&&w.time.day-(c.unemploymentSinceDay||w.time.day)>=15&&w.time.day<=(c.benefitEndDay||0)){
  gross=Math.min(900,(c.previousIncome||0)*.55)/22;source="indennità di disoccupazione";
 }else if(c.activity==="Al lavoro"&&c.income>0){
  gross=c.income/22;company=w.businesses.find(b=>b.id===c.workplaceBusinessId)||w.businesses.find(b=>b.buildingId===c.workId);
 }
 if(gross<=0)return;
 const deductions=source==="stipendio"?gross*.20:source==="pensione"?gross*.10:gross*.0;
 const net=gross-deductions;
 if(company){company.balance-=gross;company.costs+=gross;company.dailyCosts=(company.dailyCosts||0)+gross;company.dailyWages=(company.dailyWages||0)+gross;company.costBreakdown=company.costBreakdown||{};company.costBreakdown.payroll=(company.costBreakdown.payroll||0)+gross}
 w.publicFinance.treasury+=deductions;w.publicFinance.socialContributions+=deductions;
 hh.balance=(hh.balance||0)+net*.78;c.money=(c.money||0)+net*.22;
 hh.monthlyIncome=(hh.monthlyIncome||0)+net;hh.lastDailyIncome=(hh.lastDailyIncome||0)+net;
 if(source==="indennità di disoccupazione"||source==="pensione"){w.publicFinance.benefitsPaid+=gross;w.publicFinance.treasury-=gross;}
 w.stats.wagesPaid+=gross;
}

function hourlyEconomy(w,payrollDue=false,householdCloseDue=false){
 const h=w.time.hour;
 if(payrollDue){for(const c of w.citizens)payCitizenIncome(w,c)}
 for(const c of w.citizens){
  if(!["A fare acquisti","A un servizio"].includes(c.activity)||!c.targetBusinessId||c.lastPurchaseDay===w.time.day||c.money<=0)continue;
  const shop=w.businesses.find(b=>b.id===c.targetBusinessId&&b.active);if(!shop||!shop.openNow||Math.hypot(c.x-shop.x,c.y-shop.y)>14)continue;
  const service=c.activity==="A un servizio",amount=Math.min(c.money,Math.round(service?(shop.unitPrice||38):(5+c.need.hunger*.12)));c.money-=amount;const household=(w.households||[]).find(h=>h.id===c.householdId);if(household){household.monthlyExpenses=(household.monthlyExpenses||0)+amount;household.monthlyPurchases=(household.monthlyPurchases||0)+amount}recordBusinessSale(shop,c,amount,service?0:1,w);if(!service)c.need.hunger=Math.max(0,c.need.hunger-amount*.55);else c.nextServiceDay=w.time.day+w.rng.int(14,35);c.lastPurchaseDay=w.time.day;w.stats.transactions++;w.ledger.unshift({day:w.time.day,hour:h,text:c.name+" ha acquistato da "+shop.name+" (€"+amount+")",people:[c.id]});if(w.ledger.length>500)w.ledger.pop();
 }
 if(householdCloseDue)householdDailyClose(w)
}

const businessProfiles={
 negozio:{label:"Commercio al dettaglio",monthlyFixed:1450,capacity:45,price:18,margin:.31,stockTarget:90,opening:[8,20]},
 bar:{label:"Ristorazione e somministrazione",monthlyFixed:1900,capacity:55,price:9,margin:.68,stockTarget:120,opening:[6,23]},
 fabbrica:{label:"Produzione industriale",monthlyFixed:6200,capacity:180,price:145,margin:.38,stockTarget:240,opening:[6,22]},
 ufficio:{label:"Servizi professionali",monthlyFixed:2200,capacity:35,price:95,margin:.78,stockTarget:0,opening:[8,19]},
 servizio:{label:"Servizi alla persona e alla comunità",monthlyFixed:1700,capacity:30,price:38,margin:.62,stockTarget:0,opening:[8,19]},
 scuola:{label:"Istruzione",monthlyFixed:2800,capacity:100,price:0,margin:0,stockTarget:0,opening:[7,17]}
};

function businessIsOpen(b,w,p){
 const raw=String(b.openingHours||"").trim();
 if(!raw)return w.time.hour>=p.opening[0]&&w.time.hour<p.opening[1];
 if(raw==="24/7")return true;
 const dayNames={Mo:1,Tu:2,We:3,Th:4,Fr:5,Sa:6,Su:0};
 const dow=new Date(Date.UTC(w.time.year||2026,(w.time.month||1)-1,w.time.day||1)).getUTCDay();
 let matched=false,open=false;
 for(const part of raw.split(";")){
  const m=part.trim().match(/^([A-Za-z,-]+)\s+(.+)$/);if(!m)continue;
  const dayExpr=m[1],times=m[2];
  const dayMatch=dayExpr.split(",").some(token=>{const pair=token.split("-");if(pair.length===2&&dayNames[pair[0]]!==undefined&&dayNames[pair[1]]!==undefined){const a=dayNames[pair[0]],z=dayNames[pair[1]];return a<=z?dow>=a&&dow<=z:dow>=a||dow<=z}return dayNames[token]===dow});
  if(!dayMatch)continue;matched=true;
  if(times==="off"||times==="closed"){open=false;continue}
  for(const span of times.split(",")){const t=span.match(/(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})/);if(!t)continue;const start=Number(t[1])*60+Number(t[2]),end=Number(t[3])*60+Number(t[4]),now=w.time.hour*60+w.time.minute;if(now>=start&&now<end)open=true}
 }
 return matched?open:(w.time.hour>=p.opening[0]&&w.time.hour<p.opening[1]);
}

function ensureBusinessModel(b,w){
 const p=businessProfiles[b.sector]||businessProfiles.servizio;
 if(!b.financeInitialized){
  let hash=2166136261;for(const ch of String(b.id))hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  const seed=(hash>>>0)/4294967295;
  b.balance=b.balance??Math.round(18000+seed*52000);
  b.revenue=b.revenue??0;b.costs=b.costs??0;b.stock=b.stock??p.stockTarget;
  b.monthlyFixed=p.monthlyFixed;b.capacity=p.capacity;b.unitPrice=p.price;b.grossMargin=p.margin;
  b.stockTarget=p.stockTarget;b.inventoryValue=Math.round((b.stock||0)*p.price*(1-p.margin));
  b.rawMaterials=b.sector==="fabbrica"?Math.round(120+seed*160):0;
  b.finishedGoods=b.sector==="fabbrica"?Math.round(35+seed*45):0;b.productionCarry=0;
  b.debt=Math.round(seed*9000);b.creditLimit=Math.round(8000+seed*22000);b.taxAccrual=0;
  b.reputation=Math.round(55+seed*25);b.quality=Math.round(60+seed*25);b.productivity=.72+seed*.25;
  b.dailyRevenue=0;b.dailyCosts=0;b.dailyCustomers=0;b.dailyUnits=0;b.dailyWages=0;
  b.monthlyRevenue=0;b.monthlyCosts=0;b.monthlyCustomers=0;b.monthlyUnits=0;b.monthlyProduction=0;b.monthlyProduction=0;b.dailyProduction=0;
  b.orders=[];b.history=[];b.transactions=[];b.costBreakdown={payroll:0,rent:0,utilities:0,supplies:0,tax:0,other:0};
  b.lastSimDay=w.time?.day||1;b.lastSimMonth=w.time?.month||1;b.lastFinancialClose=0;b.financeInitialized=true;
 }
 b.employees=b.employees||[];b.orders=b.orders||[];
 if(!b.ownerId&&w.citizens?.length){
  const candidates=w.citizens.filter(c=>c.age>=25&&c.age<=70);
  if(candidates.length){
   let hash=2166136261;for(const ch of String(b.id))hash=Math.imul(hash^ch.charCodeAt(0),16777619);
   const index=(hash>>>0)%candidates.length,owner=candidates[index];
   b.ownerId=owner.id;b.ownerShare=100;b.ownerIds=[owner.id];b.ownership=[{citizenId:owner.id,share:100}];b.legalForm="Impresa individuale simulata";
   if(candidates.length>1&&(hash>>>4)%4===0){
    const partner=candidates[(index+1+((hash>>>8)%(candidates.length-1)))%candidates.length];
    b.ownerIds.push(partner.id);b.ownerShare=60;b.ownership=[{citizenId:owner.id,share:60},{citizenId:partner.id,share:40}];b.legalForm="Società tra soci simulata";
   }
  }
 }
 b.history=b.history||[];b.transactions=b.transactions||[];
 b.costBreakdown=b.costBreakdown||{payroll:0,rent:0,utilities:0,supplies:0,tax:0,other:0};
 b.dailyRevenue=b.dailyRevenue||0;b.dailyCosts=b.dailyCosts||0;b.dailyCustomers=b.dailyCustomers||0;b.dailyUnits=b.dailyUnits||0;b.dailyWages=b.dailyWages||0;
 b.openNow=b.active!==false&&businessIsOpen(b,w,p);
}
export function initializeBusinessModels(w){for(const b of w.businesses||[])ensureBusinessModel(b,w)}
function closeBusinessDay(b,w){
 if(b.lastSimDay===w.time.day)return;
 b.history.unshift({day:b.lastSimDay,revenue:b.dailyRevenue,costs:b.dailyCosts,customers:b.dailyCustomers,units:b.dailyUnits,production:b.dailyProduction||0,profit:b.dailyRevenue-b.dailyCosts});
 if(b.history.length>90)b.history.length=90;
 b.monthlyRevenue+=b.dailyRevenue;b.monthlyCosts+=b.dailyCosts;b.monthlyCustomers+=b.dailyCustomers;b.monthlyUnits+=b.dailyUnits;b.monthlyProduction=(b.monthlyProduction||0)+(b.dailyProduction||0);
 b.dailyRevenue=0;b.dailyCosts=0;b.dailyCustomers=0;b.dailyUnits=0;b.dailyWages=0;b.dailyProduction=0;b.lastSimDay=w.time.day;
}
function businessOperations(w,minutes){
 for(const b of w.businesses||[]){
  ensureBusinessModel(b,w);closeBusinessDay(b,w);
  const p=businessProfiles[b.sector]||businessProfiles.servizio;
  b.openNow=b.active!==false&&businessIsOpen(b,w,p);
  const staff=(b.employees||[]).map(id=>w.citizens.find(c=>c.id===id)).filter(Boolean);
  const present=staff.filter(c=>c.activity==="Al lavoro").length;
  b.presentEmployees=present;
  b.productivity=clamp(.48+(staff.reduce((s,c)=>s+(c.skills?.work||50),0)/Math.max(1,staff.length))/180,.35,1.15);
  b.utilization=clamp((b.dailyCustomers||0)/Math.max(1,b.capacity),0,1.5);
  const hourlyFixed=(b.monthlyFixed/30/24)*(minutes/60);
  if(b.active!==false){
   const rent=hourlyFixed*.48,utilities=hourlyFixed*.22*(b.openNow?1:.18),other=hourlyFixed*.30;
   const overhead=rent+utilities+other;b.balance-=overhead;b.costs+=overhead;b.dailyCosts+=overhead;
   b.costBreakdown.rent+=rent;b.costBreakdown.utilities+=utilities;b.costBreakdown.other+=other;
   if(b.publicService){b.balance+=hourlyFixed;b.revenue+=hourlyFixed;b.dailyRevenue+=hourlyFixed;b.publicFunding=(b.publicFunding||0)+hourlyFixed;}
   if(b.openNow&&b.sector==="fabbrica"&&present>0&&b.rawMaterials>0){
    b.productionCarry=(b.productionCarry||0)+present*.055*b.productivity*(minutes/10);
    const made=Math.floor(b.productionCarry);b.productionCarry-=made;
    const actual=Math.min(made,b.rawMaterials);b.rawMaterials-=actual;b.finishedGoods+=actual;b.dailyProduction=(b.dailyProduction||0)+actual;
   }
   if(b.openNow&&b.sector==="fabbrica"&&w.time.hour===17&&w.time.minute===0&&(b.finishedGoods||0)>0){
    const units=Math.min(b.finishedGoods,Math.max(1,Math.floor(1+w.rng.next()*4))),revenue=units*(b.unitPrice||145),cost=revenue*(1-(b.grossMargin||.38));
    b.finishedGoods-=units;b.balance+=revenue-cost;b.revenue+=revenue;b.costs+=cost;b.dailyRevenue+=revenue;b.dailyCosts+=cost;b.dailyUnits+=units;b.monthlyRevenue=(b.monthlyRevenue||0);b.monthlyCosts=(b.monthlyCosts||0);b.externalOrders=(b.externalOrders||0)+1;
    b.transactions.unshift({day:w.time.day,hour:w.time.hour,customer:"Mercato esterno simulato",amount:revenue,units});if(b.transactions.length>100)b.transactions.length=100;
    w.ledger.unshift({day:w.time.day,hour:w.time.hour,text:b.name+" ha evaso un ordine B2B esterno simulato (€"+Math.round(revenue)+").",people:[]});if(w.ledger.length>500)w.ledger.pop();
   }
  }
  for(const order of b.orders){
   order.daysRemaining-=minutes/1440;
   if(order.daysRemaining<=0){
    b.stock=(b.stock||0)+order.quantity;b.rawMaterials=(b.rawMaterials||0)+order.rawMaterials;
    b.balance-=order.cost;b.costs+=order.cost;b.dailyCosts+=order.cost;b.costBreakdown.supplies+=order.cost;
    const supplier=(w.businesses||[]).find(x=>x.id===order.supplierId&&x.active!==false);
    if(supplier){
     const supplierCost=order.cost,supplierMargin=clamp(supplier.grossMargin??.35,.05,.85),supplierCostBase=supplierCost*(1-supplierMargin);
     supplier.balance+=supplierCost-supplierCostBase;supplier.revenue+=supplierCost;supplier.costs+=supplierCostBase;supplier.dailyRevenue+=supplierCost;supplier.dailyCosts+=supplierCostBase;
     supplier.transactions.unshift({day:w.time.day,hour:w.time.hour,customer:b.id,customerName:b.name,amount:supplierCost,units:order.quantity||order.rawMaterials||0,type:"fornitura"});
     if(supplier.transactions.length>100)supplier.transactions.length=100;
     order.supplier=supplier.name;
    }
    b.transactions.unshift({day:w.time.day,hour:w.time.hour,customer:order.supplier||"Fornitore esterno",amount:-order.cost,units:order.quantity||order.rawMaterials||0,type:"acquisto"});
    if(b.transactions.length>100)b.transactions.length=100;
    order.delivered=true
   }
  }
  b.orders=b.orders.filter(o=>!o.delivered);
  if(b.active!==false&&b.sector!=="ufficio"&&b.sector!=="servizio"&&b.sector!=="scuola"&&b.stock<Math.max(8,(b.stockTarget||p.stockTarget)*.28)&&!b.orders.length){
   const quantity=Math.max(20,(b.stockTarget||p.stockTarget)-b.stock),cost=Math.round(quantity*p.price*(1-p.margin)*.72);
   const candidates=(w.businesses||[]).filter(s=>s.id!==b.id&&s.active!==false&&s.sector==="fabbrica"&&Number.isFinite(s.x)&&Number.isFinite(s.y));
   const supplier=candidates.sort((a,z)=>Math.hypot((a.x||0)-(b.x||0),(a.y||0)-(b.y||0))-Math.hypot((z.x||0)-(b.x||0),(z.y||0)-(b.y||0)))[0]||null;
   b.orders.push({id:"ORD-"+b.id+"-"+w.time.day,quantity:b.sector==="fabbrica"?0:quantity,rawMaterials:b.sector==="fabbrica"?quantity:0,cost,daysRemaining:1.5,supplier:supplier?.name||"Fornitore esterno simulato",supplierId:supplier?.id||null});
  }
  b.cashFlow=b.dailyRevenue-b.dailyCosts;b.profit=b.revenue-b.costs;b.netWorth=b.balance-b.debt;
  b.margin=b.revenue>0?((b.revenue-b.costs)/b.revenue)*100:0;
  b.taxAccrual=b.taxAccrual||0;
  if(b.balance<0&&b.debt<b.creditLimit){const loan=Math.min(b.creditLimit-b.debt,Math.abs(b.balance)+500);b.balance+=loan;b.debt+=loan}
  if(b.balance<0&&b.debt>=b.creditLimit*.98&&b.active!==false){b.financialDistress=(b.financialDistress||0)+minutes/1440;if(b.financialDistress>=44.999){b.active=false;b.openNow=false;b.closureReason="Insolvenza nella simulazione";addEvent(w,b.name+" ha sospeso l'attività nella simulazione per insolvenza.",[])}}
  else b.financialDistress=Math.max(0,(b.financialDistress||0)-minutes/1440*.2);
  if(b.reputation===undefined)b.reputation=65;
 }
}
function recordBusinessSale(b,c,amount,units,w){
 const cost=amount*(1-b.grossMargin);
 b.taxAccrual=(b.taxAccrual||0)+Math.max(0,(amount-cost)*.22);
 b.balance+=amount;b.revenue+=amount;b.costs+=cost;b.dailyRevenue+=amount;b.dailyCosts+=cost;b.dailyCustomers++;b.dailyUnits+=units;
 b.stock=Math.max(0,(b.stock||0)-units);b.inventoryValue=Math.max(0,(b.inventoryValue||0)-cost);
 b.reputation=clamp(b.reputation+(c.happiness>65?.08:-.06),0,100);
 b.transactions.unshift({day:w.time.day,hour:w.time.hour,customer:c.id,amount,units});if(b.transactions.length>100)b.transactions.length=100;
 b.cashFlow=b.dailyRevenue-b.dailyCosts;b.profit=b.revenue-b.costs;b.margin=b.revenue>0?(b.revenue-b.costs)/b.revenue*100:0;
}
function businessMonthClose(w){
 if(w.time.day%30===0&&w.time.hour===0&&w.time.minute===0){
  for(const b of w.businesses||[]){
   if(!b.financeInitialized)continue;
   const taxableProfit=Math.max(0,b.monthlyRevenue-b.monthlyCosts);
   b.history.unshift({month:w.time.month-1||12,year:w.time.month===1?w.time.year-1:w.time.year,monthlyRevenue:b.monthlyRevenue,monthlyCosts:b.monthlyCosts,monthlyProfit:b.monthlyRevenue-b.monthlyCosts,customers:b.monthlyCustomers,units:b.monthlyUnits,production:b.monthlyProduction||0});
   if(b.history.length>90)b.history.length=90;
   const tax=b.publicService?0:taxableProfit*.22;b.balance-=tax;b.costs+=tax;b.costBreakdown.tax+=tax;b.taxAccrual=0;
   if(!b.publicService&&taxableProfit>0){
    const reserve=Math.max(2500,(b.monthlyFixed||1500)*1.5);
    const dividend=Math.min((taxableProfit-tax)*.25,Math.max(0,b.balance-reserve));
    if(dividend>0){
     const owners=b.ownership?.length?b.ownership:[{citizenId:b.ownerId,share:100}];
     for(const share of owners){
      const owner=w.citizens.find(c=>c.id===share.citizenId),household=owner&&w.households.find(h=>h.id===owner.householdId);
      if(!household)continue;
      const gross=dividend*(share.share||0)/100,net=gross*.85;
      household.balance=(household.balance||0)+net;household.monthlyIncome=(household.monthlyIncome||0)+net;
      w.publicFinance.treasury+=gross*.15;
     }
     b.balance-=dividend;b.dividendsPaid=(b.dividendsPaid||0)+dividend;
    }
   }
   if(b.debt>0){const interest=b.debt*.006;b.balance-=interest;b.costs+=interest;b.costBreakdown.other+=interest}
   b.monthlyRevenue=0;b.monthlyCosts=0;b.monthlyCustomers=0;b.monthlyUnits=0;b.monthlyProduction=0;
  }
 }
}


function marketAndLaborPulse(w){
 const businesses=(w.businesses||[]).filter(b=>b.active!==false);
 for(const b of businesses){
  const same=businesses.filter(x=>x.id!==b.id&&x.sector===b.sector&&Number.isFinite(x.x)&&Number.isFinite(x.y)&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&Math.hypot(x.x-b.x,x.y-b.y)<420);
  b.competitorIds=same.map(x=>x.id);b.competitorCount=same.length;
  b.averageCompetitorPrice=same.length?same.reduce((sum,x)=>sum+(x.unitPrice||0),0)/same.length:0;
  const local=[b,...same],localRevenue=local.reduce((sum,x)=>sum+Math.max(0,x.dailyRevenue||0),0);
  b.marketShare=localRevenue>0?Math.round((Math.max(0,b.dailyRevenue||0)/localRevenue)*1000)/10:Math.round(100/local.length*10)/10;
  const p=businessProfiles[b.sector]||businessProfiles.servizio;
  if(same.length&&p.price>0){
   const current=b.unitPrice||p.price,target=b.averageCompetitorPrice||current;
   const demand=(b.dailyCustomers||0)/Math.max(1,b.capacity||p.capacity);
   const reputation=(b.reputation||60)>78?.002:(b.reputation||60)<42?-.003:0;
   const pressure=demand>.45?.003:demand<.08?-.002:0;
   b.unitPrice=clamp(current*.985+target*.015+current*(reputation+pressure),p.price*.65,p.price*1.6);
  }
  const staff=(b.employees||[]).map(id=>w.citizens.find(c=>c.id===id)).filter(c=>c&&c.age>=18&&c.age<67);
  const distress=b.financialDistress||0;
  if(distress>=10&&staff.length>1&&b.balance<0&&!b.publicService){
   const victim=staff.slice().sort((x,y)=>(x.skills?.work||0)-(y.skills?.work||0))[0];
   b.employees=b.employees.filter(id=>id!==victim.id);victim.workId=null;victim.workplaceBusinessId=null;victim.previousIncome=victim.income||1400;victim.unemploymentSinceDay=w.time.day;victim.benefitEndDay=w.time.day+90;victim.job="Disoccupato";victim.income=0;victim.activity="A casa";victim.destination="Casa";victim.route=[];
   const building=w.buildings.find(x=>x.id===b.buildingId);if(building)building.workers=(building.workers||[]).filter(id=>id!==victim.id);
   addEvent(w,b.name+" ha ridotto il personale: "+victim.name+" ha perso il lavoro.",[victim.id]);continue;
  }
  const demandSignal=(b.dailyCustomers||0)>=2||(b.monthlyCustomers||0)>=4||(b.history?.[0]?.customers||0)>=2||(b.sector==="fabbrica"&&(b.finishedGoods||0)>0);
  const staffCap=Math.min(8,Math.max(1,Math.ceil((b.capacity||30)/14)));
  if(demandSignal&&staff.length<staffCap&&b.balance>Math.max(1200,(b.monthlyFixed||1500)*.35)&&!b.publicService){
   const unemployed=w.citizens.filter(c=>c.age>=18&&c.age<67&&c.job==="Disoccupato"&&!c.workplaceBusinessId&&c.id!==b.ownerId);
   unemployed.sort((x,y)=>{
    const score=c=>Math.hypot((c.x||0)-(b.x||0),(c.y||0)-(b.y||0))-(c.skills?.work||40)*.22;
    return score(x)-score(y);
   });
   const candidate=unemployed[0];
   if(candidate){
    const skill=candidate.skills?.work||40,sectorPremium=b.sector==="fabbrica"?180:b.sector==="ufficio"?260:b.sector==="bar"?100:0;
    const wage=Math.round(clamp(1050+skill*9+sectorPremium,1150,2600)/10)*10;
    candidate.job=b.sector==="fabbrica"?"Operaio":b.sector==="bar"?"Addetto alla ristorazione":b.sector==="negozio"?"Addetto alle vendite":b.sector==="ufficio"?"Impiegato":"Operatore";
    candidate.income=wage;candidate.workId=b.buildingId||null;candidate.workplaceBusinessId=b.id;candidate.jobSatisfaction=68;candidate.hiredDay=w.time.day;candidate.lastRaiseDay=w.time.day;
    b.employees.push(candidate.id);
    const building=w.buildings.find(x=>x.id===b.buildingId);if(building){building.workers=building.workers||[];if(!building.workers.includes(candidate.id))building.workers.push(candidate.id)}
    addEvent(w,b.name+" ha assunto "+candidate.name+" con uno stipendio di €"+wage+" al mese.",[candidate.id]);
   }
  }
  if(w.time.day%30===0&&b.monthlyRevenue>b.monthlyCosts&&b.balance>5000){
   const eligible=staff.filter(c=>(c.skills?.work||0)>=78&&w.time.day-(c.lastRaiseDay||0)>=60);
   if(eligible.length){
    const employee=eligible.sort((x,y)=>(y.skills?.work||0)-(x.skills?.work||0))[0],old=employee.income||0,raised=Math.round(old*1.04/10)*10;
    if(raised>old){employee.income=raised;employee.lastRaiseDay=w.time.day;b.lastNegotiatedRaise={day:w.time.day,citizenId:employee.id,oldWage:old,newWage:raised};addEvent(w,employee.name+" ha ottenuto un aumento del 4% da "+b.name+".",[employee.id]);}
   }
  }
 }
}

function socialMeetings(w){
 if(w.time.minute!==0||w.time.hour%2!==0)return;
 const active=w.citizens.filter(c=>c.activity==="In giro"||c.activity==="A fare acquisti"||c.activity==="Al lavoro");
 for(let i=0;i<active.length;i++){const a=active[i];if(w.rng.next()>.12)continue;const b=active.find(x=>x.id!==a.id&&dist(x,a)<38);if(!b)continue;
  let rel=a.relationships.find(x=>x.id===b.id);if(!rel){rel={id:b.id,type:"conoscente",strength:5,trust:15,lastMet:w.time.day};a.relationships.push(rel);b.relationships.push({id:a.id,type:"conoscente",strength:5,trust:15,lastMet:w.time.day})}
  rel.strength=clamp(rel.strength+1,0,100);rel.lastMet=w.time.day;const back=b.relationships.find(x=>x.id===a.id);if(back){back.strength=clamp(back.strength+1,0,100);back.lastMet=w.time.day}
  a.need.social=clamp(a.need.social-9,0,100);b.need.social=clamp(b.need.social-9,0,100);w.stats.visits++;
  if(w.rng.next()<.08){const msg=a.name+" ha incontrato "+b.name+" a "+(a.destination||"Verdello")+".";
   addEvent(w,msg,[a.id,b.id]);recordMemory(a,"Ha incontrato "+b.name+".",w);recordMemory(b,"Ha incontrato "+a.name+".",w)}
 }
}
function removeCitizen(w,c){
 const hh=w.households.find(x=>x.id===c.householdId);
 if(hh){hh.members=hh.members.filter(id=>id!==c.id);if(!hh.members.length)w.households=w.households.filter(x=>x.id!==hh.id)}
 for(const other of w.citizens)other.relationships=other.relationships.filter(r=>r.id!==c.id);
 for(const b of w.buildings)b.workers=b.workers.filter(id=>id!==c.id);
 for(const b of w.businesses)b.employees=b.employees.filter(id=>id!==c.id);
 w.citizens=w.citizens.filter(x=>x.id!==c.id);
}
function addNewborn(w,hh){
 const home=w.buildings.find(b=>b.id===hh.homeId);if(!home)return null;
 const id="P"+String(Math.max(0,...w.citizens.map(c=>Number(c.id.slice(1))||0))+1).padStart(3,"0");
 const c={id,name:w.rng.pick(first)+" "+w.rng.pick(last),age:0,job:"Neonato",trait:w.rng.pick(traits),homeId:home.id,householdId:hh.id,workId:null,x:home.x,y:home.y,tx:home.x,ty:home.y,activity:"A casa",destination:home.name,need:{hunger:25,energy:65,social:25,safety:5,belonging:10},money:0,income:0,happiness:72,relationships:[],history:[],memory:[{day:w.time.day,text:"È nato/a a NOVARIA."}],skills:{work:0,social:5},goal:"crescere e scoprire il mondo",speed:.25,route:[],routeIndex:0,lastPlan:"",lastPayDay:0};
 for(const memberId of hh.members){const member=w.citizens.find(x=>x.id===memberId);if(member){c.relationships.push({id:member.id,type:"famiglia",strength:90,trust:95,lastMet:w.time.day});member.relationships.push({id:c.id,type:"famiglia",strength:90,trust:95,lastMet:w.time.day})}}
 hh.members.push(c.id);w.citizens.push(c);w.stats.births=(w.stats.births||0)+1;
 addEvent(w,c.name+" è nato/a nella famiglia "+hh.id+".",[c.id,...hh.members.filter(id=>id!==c.id)]);
 return c;
}
function demographics(w){
 const deaths=[];
 for(const c of w.citizens){
  if(c.age<100)c.age+=1/12;
  const monthlyRisk=c.age>=90?.004:c.age>=85?.002:c.age>=75?.0006:c.age>=65?.00015:.000015;
  if(w.rng.next()<monthlyRisk)deaths.push(c);
 }
 for(const c of deaths){addEvent(w,c.name+" è venuto/a a mancare. La comunità lo/la ricorderà.",[c.id]);removeCitizen(w,c);w.stats.deaths=(w.stats.deaths||0)+1}
 for(const hh of [...w.households]){
  if(hh.members.length>=5)continue;
  const home=w.buildings.find(b=>b.id===hh.homeId);if(!home)continue;
  const occupancy=w.citizens.filter(c=>c.homeId===home.id).length;if(occupancy>=home.capacity)continue;
  const adults=hh.members.map(id=>w.citizens.find(c=>c.id===id)).filter(c=>c&&c.age>=22&&c.age<=42);
  if(adults.length&&w.rng.next()<.0025){addNewborn(w,hh);break}
 }
}
function calendar(w,oldDay){
 if(w.time.day===oldDay)return;
 if(w.time.day%7===0)addEvent(w,"È terminata un'altra settimana a Verdello.");
 if(w.time.day%30===0){
  w.time.month++;if(w.time.month>12){w.time.month=1;w.time.year++}
  demographics(w);
  
  addEvent(w,"Si chiude il mese: età, nascite, mortalità, salari, scorte e bilanci vengono aggiornati.");
 }
}
export function stepWorld(w,minutes=10){
 if(!w.rng||typeof w.rng.next!=="function")w.rng=new RNG(w.seed);
 if(!w.households)w.households=[];if(!w.businesses)w.businesses=[];if(!w.ledger)w.ledger=[];initializeHouseholdModels(w);if(!w.stats)w.stats={transactions:0,visits:0,wagesPaid:0,births:0,deaths:0};
 const oldDay=w.time.day,oldHour=w.time.hour,oldMinute=w.time.minute,total=w.time.hour*60+w.time.minute+minutes,days=Math.floor(total/1440);
 w.time.hour=Math.floor((total%1440)/60);w.time.minute=total%60;
 for(let d=0;d<days;d++){w.time.day++;addEvent(w,"È iniziato un nuovo giorno a NOVARIA.");}
 const elapsed=minutes;
 businessOperations(w,minutes);
 for(const c of w.citizens){
  updateNeeds(c,elapsed);
  const [dest,label]=targetFor(c,w);
  if(dest&&(c.destination!==dest.name||c.activity!==label||Math.hypot(c.tx-dest.x,c.ty-dest.y)>3))setDestination(c,dest,label,w);
  moveCitizen(c,w,elapsed);
  if(c.need.hunger>94&&c.money>0&&c.activity==="A casa"){c.need.hunger=80;c.money-=3}
  if(c.need.energy<5&&c.activity!=="A casa")c.happiness=clamp(c.happiness-0.1,0,100);
 }
 const startMinute=oldHour*60+oldMinute,endMinute=w.time.hour*60+w.time.minute,crossedAt=target=>w.time.day>oldDay?(target>startMinute||target<=endMinute):(target>startMinute&&target<=endMinute);hourlyEconomy(w,crossedAt(960),crossedAt(1380));businessMonthClose(w);householdMonthClose(w);const crossedLabor=crossedAt(420);if(crossedLabor&&w.lastLaborMarketDay!==w.time.day){marketAndLaborPulse(w);w.lastLaborMarketDay=w.time.day}socialMeetings(w);calendar(w,oldDay);
 if(oldHour!==w.time.hour&&w.time.hour===6)addEvent(w,"La città si sveglia: comincia una nuova giornata.");
}
export function selectAt(w,x,y){
 let best=null,near=24;for(const c of w.citizens){const d=Math.hypot(c.x-x,c.y-y);if(d<near){best={kind:"citizen",id:c.id};near=d}}
 if(best)return best;for(const b of w.buildings){if(Math.hypot(b.x-x,b.y-y)<Math.max(b.w,b.h)*.65)return {kind:"building",id:b.id}}return null;
}
export const fmtTime=t=>String(t.hour).padStart(2,"0")+":"+String(t.minute).padStart(2,"0");
