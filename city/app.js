import {createWorld,stepWorld,fmtTime} from "./engine.js";
import {CityRenderer} from "./renderer.js";
const $=s=>document.querySelector(s);
let world=load(),renderer;
function load(){try{const x=JSON.parse(localStorage.getItem("novaria-world-v2"));if(x){x.paused=true;return x}}catch{}return createWorld()}
function save(){try{localStorage.setItem("novaria-world-v2",JSON.stringify(world))}catch{}}
function closePanel(){$("#panel").classList.remove("show");world.selectedId=null;renderer.draw()}
function inspect(hit){if(!hit){closePanel();return}const panel=$("#panel");panel.classList.add("show");if(hit.kind==="citizen"){const c=world.citizens.find(x=>x.id===hit.id);if(!c)return;world.selectedId=c.id;const home=world.buildings.find(b=>b.id===c.homeId),work=world.buildings.find(b=>b.id===c.workId);$("#ptitle").textContent=c.name;$("#pbody").innerHTML='<div class="tag">'+c.job+' · '+c.age+' anni</div><p><b>Attività</b><br>'+c.activity+'</p><p><b>Destinazione</b><br>'+c.destination+'</p><p><b>Casa</b><br>'+(home?.name||"—")+'</p><p><b>Lavoro</b><br>'+(work?.name||"—")+'</p><p><b>Personalità</b><br>'+c.trait+'</p><p><b>Reddito mensile</b><br>€ '+Math.round(c.income).toLocaleString("it-IT")+'</p><p><b>Denaro</b><br>€ '+Math.round(c.money).toLocaleString("it-IT")+'</p><p><b>Fame</b><br>'+Math.round(c.need.hunger)+'%</p><p><b>Energia</b><br>'+Math.round(c.need.energy)+'%</p><p><b>Bisogno sociale</b><br>'+Math.round(c.need.social)+'%</p><p class="tag">ID simulato: '+c.id+'</p>'}else{const b=world.buildings.find(x=>x.id===hit.id);if(!b)return;world.selectedId=null;$("#ptitle").textContent=b.name;$("#pbody").innerHTML='<div class="tag">'+b.type+'</div><p><b>Stato</b><br>'+(b.open?"Operativo":"Chiuso")+'</p><p><b>Lavoratori associati</b><br>'+b.workers.length+'</p><p><b>Capacità</b><br>'+b.capacity+'</p>'}renderer.draw()}
function render(){ $("#clock").textContent='Giorno '+world.time.day+' · '+fmtTime(world.time);$("#stats").textContent=world.citizens.length+' abitanti simulati · '+world.events.length+' eventi';renderer.draw()}
function tick(n=6){for(let i=0;i<n;i++)stepWorld(world,10);render();save()}
renderer=new CityRenderer($("#map"),world,inspect);
$("#step").onclick=()=>tick(6);
$("#play").onclick=()=>{world.paused=!world.paused;$("#play").textContent=world.paused?"▶ Avvia":"Ⅱ Pausa"};
$("#speed").onchange=e=>world.speed=Number(e.target.value);
$("#close").onclick=closePanel;
$("#reset").onclick=()=>{if(confirm("Vuoi ricominciare la simulazione?")){localStorage.removeItem("novaria-world-v2");world=createWorld();closePanel();render()}};
$("#follow").onclick=()=>{const c=world.citizens.find(x=>x.id===world.selectedId);if(c)renderer.follow(c)};
setInterval(()=>{if(!world.paused)tick(world.speed||1)},1000);
render();