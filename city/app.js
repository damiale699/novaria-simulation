import {createWorld,stepWorld,fmtTime,RNG} from "./engine.js";
import {CityRenderer} from "./renderer.js";
const $=s=>document.querySelector(s);
let world=load(),renderer;
function load(){
 try{const x=JSON.parse(localStorage.getItem("novaria-world-v2"));if(x){const state=x.rng?.s;x.rng=new RNG(x.seed);if(Number.isFinite(state))x.rng.s=state>>>0;x.paused=false;x.speed=x.speed||1;return x}}catch{}
 const w=createWorld();w.paused=false;w.speed=1;return w;
}
function save(){try{localStorage.setItem("novaria-world-v2",JSON.stringify(world))}catch{}}
function closePanel(){$("#panel").classList.remove("show");world.selectedId=null;renderer.draw()}
function inspect(hit){
 if(!hit){closePanel();return}
 const panel=$("#panel");panel.classList.add("show");
 if(hit.kind==="citizen"){
  const c=world.citizens.find(x=>x.id===hit.id);if(!c)return;
  world.selectedId=c.id;const home=world.buildings.find(b=>b.id===c.homeId),work=world.buildings.find(b=>b.id===c.workId);
  $("#ptag").textContent=c.trait+" · "+c.age+" ANNI";$("#ptitle").textContent=c.name;
  $("#pbody").innerHTML='<p><b>In questo momento</b><br>'+c.activity+'</p><p><b>Sta andando a</b><br>'+c.destination+'</p><p><b>Abitazione</b><br>'+(home?.name||"—")+'</p><p><b>Occupazione</b><br>'+c.job+(work?" · "+work.name:"")+'</p><p><b>Reddito mensile</b><br>€ '+Math.round(c.income).toLocaleString("it-IT")+'</p><p><b>Risparmi</b><br>€ '+Math.round(c.money).toLocaleString("it-IT")+'</p><p><b>Bisogni</b><br>Fame '+Math.round(c.need.hunger)+'% · Energia '+Math.round(c.need.energy)+'% · Socialità '+Math.round(c.need.social)+'%</p><p><b>Benessere</b><br>'+Math.round(c.happiness)+' / 100</p><p class="tag">IDENTITÀ SIMULATA · '+c.id+'</p>';
  renderer.follow(c);
 }else{
  const b=world.buildings.find(x=>x.id===hit.id);if(!b)return;
  world.selectedId=null;$("#ptag").textContent="LUOGO DELLA CITTÀ";$("#ptitle").textContent=b.name;
  $("#pbody").innerHTML='<p><b>Categoria</b><br>'+b.type+'</p><p><b>Stato</b><br>'+(b.open?"Operativo":"Chiuso")+'</p><p><b>Lavoratori associati</b><br>'+b.workers.length+'</p><p><b>Capacità</b><br>'+b.capacity+'</p>';
 }
 renderer.draw();
}
function render(){
 $("#clock").textContent="Giorno "+world.time.day+" · "+fmtTime(world.time);
 $("#population").textContent=world.citizens.length;
 const working=world.citizens.filter(c=>c.activity==="Al lavoro").length;
 const outside=world.citizens.filter(c=>c.activity==="In giro"||c.activity==="A fare acquisti").length;
 $("#stats").innerHTML="<strong>Verdello è viva</strong>"+working+" al lavoro · "+outside+" in giro";
 $("#activity").textContent=world.events[0]?.text||"La vita quotidiana scorre a Verdello";
 $("#play").textContent=world.paused?"▶ AVVIA":"Ⅱ PAUSA";
 renderer.draw();
}
function tick(n=1){for(let i=0;i<n;i++)stepWorld(world,10);render();save()}
renderer=new CityRenderer($("#map"),world,inspect);
$("#step").onclick=()=>tick(6);
$("#play").onclick=()=>{world.paused=!world.paused;render();save()};
$("#speed").onchange=e=>{world.speed=Number(e.target.value);save()};
$("#close").onclick=closePanel;
$("#reset").onclick=()=>{if(confirm("Vuoi ricominciare la simulazione?")){localStorage.removeItem("novaria-world-v2");const fresh=createWorld();fresh.paused=false;fresh.speed=1;Object.assign(world,fresh);closePanel();render();save()}};
setInterval(()=>{if(!world.paused)tick(world.speed||1)},1000);
render();