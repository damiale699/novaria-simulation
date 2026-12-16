// NOVARIA spatial simulation core — deterministic prototype
export class RNG {
  constructor(seed=20261216){this.s=seed>>>0||1}
  next(){this.s=(1664525*this.s+1013904223)>>>0;return this.s/4294967296}
  int(a,b){return Math.floor(this.next()*(b-a+1))+a}
  pick(a){return a[Math.floor(this.next()*a.length)]}
}
const first=["Luca","Giulia","Marco","Sara","Matteo","Elena","Andrea","Sofia","Paolo","Chiara","Davide","Alice","Francesco","Martina","Simone","Anna","Michele","Laura","Stefano","Irene","Giorgio","Marta","Fabio","Claudia","Enrico","Valentina"];
const last=["Rossi","Bianchi","Colombo","Romano","Ricci","Marino","Greco","Bruno","Gallo","Conti","Costa","Fontana","Moretti","Barbieri","Lombardi","Villa"];
const jobs=["Impiegato","Insegnante","Commessa","Cuoco","Artigiano","Infermiere","Autista","Tecnico","Studente","Libero professionista","Disoccupato","Pensionato"];
const traits=["socievole","riservato","ambizioso","pragmatico","generoso","curioso","prudente","impulsivo"];
const W=1200,H=900;
export function createWorld(seed=20261216){
 const rng=new RNG(seed), buildings=[], roads=[], citizens=[], events=[];
 const districts=[{id:"centro",name:"Centro",x:0,y:0,w:400,h:450},{id:"nord",name:"Borgo Nuovo",x:400,y:0,w:400,h:450},{id:"sud",name:"Residenziale",x:0,y:450,w:600,h:450},{id:"est",name:"Zona produttiva",x:600,y:450,w:600,h:450}];
 // road grid
 for(let x=80;x<W;x+=160) roads.push({x1:x,y1:0,x2:x,y2:H});
 for(let y=80;y<H;y+=160) roads.push({x1:0,y1:y,x2:W,y2:y});
 const types=[["casa","Casa",34],["negozio","Negozio",12],["ufficio","Ufficio",8],["servizio","Servizio",6],["fabbrica","Azienda",5],["scuola","Scuola",2],["parco","Parco",4],["municipio","Municipio",1],["bar","Bar",5]];
 let bid=1;
 for(let y=35;y<H-35;y+=80) for(let x=35;x<W-35;x+=80){
   if((x%160<55)&&(y%160<55)) continue;
   const [type,label]=rng.pick(types);
   buildings.push({id:"B"+bid++,type,name:type==="casa"?"Residenza "+bid:label+" "+bid,x:x+rng.int(-12,12),y:y+rng.int(-12,12),w:type==="casa"?34:42,h:type==="casa"?30:38,capacity:type==="casa"?4: type==="ufficio"?18:12,workers:[],owner:null,stock:100,open:true});
 }
 const homes=buildings.filter(b=>b.type==="casa"), workplaces=buildings.filter(b=>["negozio","ufficio","fabbrica","servizio","scuola","bar","municipio"].includes(b.type));
 for(let i=0;i<100;i++){
   const home=rng.pick(homes), age=rng.int(18,78), job=age>66?"Pensionato":rng.pick(jobs.slice(0,11));
   const workplace=job==="Pensionato"||job==="Disoccupato"?null:rng.pick(workplaces);
   const c={id:"P"+String(i+1).padStart(3,"0"),name:rng.pick(first)+" "+rng.pick(last),age,job,trait:rng.pick(traits),homeId:home.id,workId:workplace?.id||null,x:home.x,y:home.y,tx:home.x,ty:home.y,activity:"A casa",destination:"Casa",need:{hunger:rng.int(15,55),energy:rng.int(30,85),social:rng.int(20,80)},money:rng.int(400,4500),income:job==="Pensionato"?rng.int(850,1450):job==="Disoccupato"?0:rng.int(1150,2600),happiness:rng.int(48,85),relationships:[],history:[],speed:0.35+rng.next()*0.35,route:[],routeIndex:0,selected:false};
   citizens.push(c); if(workplace) workplace.workers.push(c.id);
 }
 return {seed,rng,time:{day:1,hour:6,minute:0,year:2026,month:1},districts,roads,buildings,citizens,events,stats:{transactions:0,visits:0},selectedId:null,paused:true};
}
export function addEvent(w,text,people=[]){w.events.unshift({id:"E"+(w.events.length+1),day:w.time.day,hour:w.time.hour,text,people});if(w.events.length>100)w.events.pop()}
function targetFor(c,w){
 const hour=w.time.hour, home=w.buildings.find(b=>b.id===c.homeId);
 if(hour>=8&&hour<17&&c.workId&&c.job!=="Pensionato"&&c.job!=="Disoccupato") return [w.buildings.find(b=>b.id===c.workId),"Al lavoro"];
 if(hour>=17&&hour<20&&c.need.hunger>48){const shops=w.buildings.filter(b=>["negozio","bar"].includes(b.type));return [shops[Math.abs(parseInt(c.id.slice(1))+w.time.day)%shops.length],"A fare acquisti"]}
 if(hour>=18&&hour<21&&c.need.social>70){const p=w.buildings.find(b=>b.type==="parco")||home;return [p,"In giro"]}
 return [home,"A casa"];
}
function nearestRoadNode(graph,x,y){
 let best=0,bd=Infinity;
 for(let i=0;i<graph.nodes.length;i++){const n=graph.nodes[i],d=(n.x-x)**2+(n.y-y)**2;if(d<bd){bd=d;best=i}}
 return best;
}
function heapPush(heap,item){heap.push(item);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p].cost<=item.cost)break;heap[i]=heap[p];i=p}heap[i]=item}
function heapPop(heap){const root=heap[0],last=heap.pop();if(heap.length){let i=0;while(true){let l=i*2+1,r=l+1,s=i;if(l<heap.length&&heap[l].cost<heap[s].cost)s=l;if(r<heap.length&&heap[r].cost<heap[s].cost)s=r;if(s===i)break;heap[i]=heap[s];i=s}heap[i]=last}return root}
function findRoadRoute(graph,start,end){
 const a=nearestRoadNode(graph,start.x,start.y),b=nearestRoadNode(graph,end.x,end.y);
 if(a===b)return [graph.nodes[a]];
 const dist=new Float64Array(graph.nodes.length);dist.fill(Infinity);dist[a]=0;
 const prev=new Int32Array(graph.nodes.length);prev.fill(-1);
 const heap=[];heapPush(heap,{id:a,cost:0});
 while(heap.length){
  const current=heapPop(heap),u=current.id;
  if(current.cost!==dist[u])continue;
  if(u===b)break;
  for(const edge of graph.edges[u]){const v=edge.to,nd=current.cost+edge.cost;if(nd<dist[v]){dist[v]=nd;prev[v]=u;heapPush(heap,{id:v,cost:nd})}}
 }
 if(!Number.isFinite(dist[b]))return [];
 const path=[];for(let v=b;v!==-1;v=prev[v]){path.push(graph.nodes[v]);if(v===a)break}
 return path.reverse();
}
function setDestination(c,b,label,w){
 if(!b)return;
 c.tx=b.x;c.ty=b.y;c.destination=b.name;c.activity=label;c.route=[];
 if(w.roadGraph?.nodes?.length){c.route=findRoadRoute(w.roadGraph,{x:c.x,y:c.y},{x:b.x,y:b.y});c.routeIndex=1}
 if(!c.route.length){c.route=[{x:b.x,y:b.y}];c.routeIndex=0}
}
export function stepWorld(w,minutes=10){
 const oldDay=w.time.day, total=w.time.hour*60+w.time.minute+minutes;
 w.time.hour=Math.floor(total/60)%24;w.time.minute=total%60;
 if(total>=1440){w.time.day++;w.time.hour=Math.floor((total%1440)/60);addEvent(w,"È iniziato un nuovo giorno a NOVARIA.");}
 const hour=w.time.hour;
 for(const c of w.citizens){
   c.need.hunger=Math.min(100,c.need.hunger+minutes*.035);
   c.need.energy=Math.max(0,Math.min(100,c.need.energy-minutes*(hour>=22||hour<6?-.07:.012)));
   c.need.social=Math.min(100,c.need.social+minutes*.012);
   const home=w.buildings.find(b=>b.id===c.homeId);
   const [dest,label]=targetFor(c,w);
   if(dest && (Math.hypot(c.tx-dest.x,c.ty-dest.y)>3 || c.destination!==dest.name)) setDestination(c,dest,label,w);
   let target=c.route?.[c.routeIndex]||{x:c.tx,y:c.ty};
   let dx=target.x-c.x,dy=target.y-c.y,d=Math.hypot(dx,dy),move=c.speed*minutes*.15;
   while(d<=Math.max(2,move)&&c.route&&c.routeIndex<c.route.length-1){c.x=target.x;c.y=target.y;c.routeIndex++;target=c.route[c.routeIndex];dx=target.x-c.x;dy=target.y-c.y;d=Math.hypot(dx,dy)}
   if(d>2){const amount=Math.min(d,move);c.x+=dx/d*amount;c.y+=dy/d*amount;}
   else {
     c.x=c.tx;c.y=c.ty;
     if(c.activity==="A casa"){c.need.energy=Math.max(0,c.need.energy-minutes*.025);if(hour>=22||hour<6)c.need.energy=Math.max(0,c.need.energy-minutes*.12);}
     if(c.activity==="A fare acquisti"&&c.money>5&&w.time.minute%20===0){c.money-=8;c.need.hunger=Math.max(0,c.need.hunger-8);w.stats.transactions++;}
     if(c.activity==="Al lavoro"&&w.time.minute===0&&hour>=9&&hour<=16)c.money+=c.income/160;
   }
 }
 // Small social encounters when two agents converge at same public place
 if(w.time.minute===0&&w.time.hour%2===0){
   const active=w.citizens.filter(c=>c.activity!=="A casa"&&c.activity!=="Al lavoro");
   if(active.length>1){const a=active[w.rng.int(0,active.length-1)],b=active.find(x=>x.id!==a.id&&Math.hypot(x.x-a.x,x.y-a.y)<55);
     if(b){a.need.social=Math.max(0,a.need.social-10);b.need.social=Math.max(0,b.need.social-10);w.stats.visits++;addEvent(w,a.name+" ha incontrato "+b.name+".",[a.id,b.id]);}
   }
 }
 if(w.time.hour===0&&w.time.minute===0&&w.time.day!==oldDay)addEvent(w,"La città si prepara a un nuovo giorno.");
}
export function selectAt(w,x,y){
 let best=null,dist=18;
 for(const c of w.citizens){const d=Math.hypot(c.x-x,c.y-y);if(d<dist){best={kind:"citizen",id:c.id};dist=d;}}
 if(best)return best;
 for(const b of w.buildings){const d=Math.hypot(b.x-x,b.y-y);if(d<Math.max(b.w,b.h)*.65){return {kind:"building",id:b.id};}}
 return null;
}
export const fmtTime=t=>String(t.hour).padStart(2,"0")+":"+String(t.minute).padStart(2,"0");
