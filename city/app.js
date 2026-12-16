import {createWorld,stepWorld,fmtTime,RNG} from "./engine.js";
import {CityRenderer} from "./renderer.js";
const $=s=>document.querySelector(s);
let world=load(),renderer;
function load(){try{const raw=localStorage.getItem("novaria-world-v2");if(raw){const x=JSON.parse(raw);const rngState=x.rng?.s;x.rng=new RNG(x.seed);if(Number.isFinite(rngState))x.rng.s=rngState>>>0;x.paused=true;return x;}}catch{}return createWorld();}
function save(){localStorage.setItem("novaria-world-v2",JSON.stringify(world));}
function selected(){return world.citizens.find(c=>c.id===world.selectedId)||null}
function showInspector(hit){
 const panel=$("#inspector");if(!hit){panel.classList.remove("show");world.selectedId=null;renderer.draw();return;}
 panel.classList.add("show");
 if(hit.kind==="citizen"){
  const c=world.citizens.find(x=>x.id===hit.id);world.selectedId=c.id;
  const home=world.buildings.find(b=>b.id===c.homeId),work=world.buildings.find(b=>b.id===c.workId);
  $("#inspectTitle").textContent=c.name;$("#inspectBody").innerHTML=`<div class="tag">${c.job} · ${c.age} anni</div><p><b>In questo momento</b><br>${c.activity}</p><p><b>Destinazione</b><br>${c.destination}</p><p><b>Abitazione</b><br>${home?.name||"—"}</p><p><b>Luogo di lavoro</b><br>${work?.name||"—"}</p><p><b>Personalità</b><br>${c.trait}</p><p><b>Reddito mensile</b><br>€ ${Math.round(c.income).toLocaleString("it-IT")}</p><p><b>Disponibilità</b><br>€ ${Math.round(c.money).toLocaleString("it-IT")}</p><div class="meter"><label>Fame</label><span>${Math.round(c.need.hunger)}%</span><i style="--v:${c.need.hunger}%"></i></div><div class="meter"><label>Energia</label><span>${Math.round(c.need.energy)}%</span><i style="--v:${c.need.energy}%"></i></div><div class="meter"><label>Socialità</label><span>${Math.round(100-c.need.social)}% bisogno</span><i style="--v:${100-c.need.social}%"></i></div><p class="muted">ID simulazione: ${c.id}</p>`;
 }else{
  const b=world.buildings.find(x=>x.id===hit.id);world.selectedId=null;
  $("#inspectTitle").textContent=b.name;$("#inspectBody").innerHTML=`<div class="tag">${b.type}</div><p><b>Stato</b><br>${b.open?"Operativo":"Chiuso"}</p><p><b>Persone associate</b><br>${b.workers.length} lavoratori</p><p><b>Capacità</b><br>${b.capacity}</p><p><b>Coordinate</b><br>${Math.round(b.x)}, ${Math.round(b.y)}</p>`;
 }
 renderer.draw();
}
function render(){
 $("#clock").textContent=`Giorno ${world.time.day} · ${fmtTime(world.time)}`;
 $("#residents").textContent=world.citizens.length+" residenti";
 $("#eventCount").textContent=world.events.length+" eventi";
 const ev=$("#events");ev.innerHTML=world.events.slice(0,12).map(e=>`<li><time>G${e.day} · ${String(e.hour).padStart(2,"0")}</time> ${e.text}</li>`).join("");
 renderer.draw();
}
function tick(n=1){for(let i=0;i<n;i++)stepWorld(world,10);render();save();}
renderer=new CityRenderer($("#city"),world,showInspector);
$("#step").onclick=()=>tick(6);
$("#play").onclick=()=>{world.paused=!world.paused;$("#play").textContent=world.paused?"▶ Avvia":"Ⅱ Pausa";};
$("#speed").onchange=e=>{world.speed=Number(e.target.value)};
$("#closeInspector").onclick=()=>showInspector(null);
$("#reset").onclick=()=>{if(confirm("Vuoi ricominciare NOVARIA da zero?")){localStorage.removeItem("novaria-world-v2");world=createWorld();showInspector(null);render();}};
$("#follow").onclick=()=>{const c=selected();if(c){renderer.cam.x=c.x;renderer.cam.y=c.y;renderer.cam.z=Math.max(renderer.cam.z,1.1);renderer.draw();}};
setInterval(()=>{if(!world.paused)tick(world.speed||1)},1000);
render();
