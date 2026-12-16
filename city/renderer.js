import {selectAt} from "./engine.js";
export class CityRenderer{
 constructor(canvas,world,onSelect){this.canvas=canvas;this.ctx=canvas.getContext("2d");this.w=world;this.onSelect=onSelect;this.cam={x:0,y:0,z:.72};this.drag=null;this.resize();new ResizeObserver(()=>this.resize()).observe(canvas.parentElement);this.bind();}
 resize(){const r=this.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);this.canvas.width=r.width*d;this.canvas.height=r.height*d;this.ctx.setTransform(d,0,0,d,0,0);this.vw=r.width;this.vh=r.height;this.draw();}
 screen(x,y){return {x:(x-this.cam.x)*this.cam.z+this.vw/2,y:(y-this.cam.y)*this.cam.z+this.vh/2};}
 world(x,y){return {x:(x-this.vw/2)/this.cam.z+this.cam.x,y:(y-this.vh/2)/this.cam.z+this.cam.y};}
 bind(){
  const pos=e=>{const r=this.canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  this.canvas.addEventListener("pointerdown",e=>{this.canvas.setPointerCapture(e.pointerId);this.drag={...pos(e),cx:this.cam.x,cy:this.cam.y,moved:false};});
  this.canvas.addEventListener("pointermove",e=>{if(!this.drag)return;const p=pos(e),dx=p.x-this.drag.x,dy=p.y-this.drag.y;if(Math.abs(dx)+Math.abs(dy)>4)this.drag.moved=true;if(this.drag.moved){this.cam.x=this.drag.cx-dx/this.cam.z;this.cam.y=this.drag.cy-dy/this.cam.z;this.draw();}});
  this.canvas.addEventListener("pointerup",e=>{if(this.drag&&!this.drag.moved){const p=pos(e),q=this.world(p.x,p.y),hit=selectAt(this.w,q.x,q.y);this.onSelect(hit);}this.drag=null;});
  this.canvas.addEventListener("wheel",e=>{e.preventDefault();this.cam.z=Math.max(.35,Math.min(2.4,this.cam.z*(e.deltaY<0?1.12:.89)));this.draw();},{passive:false});
  let last=0;this.canvas.addEventListener("touchmove",e=>{if(e.touches.length===2){e.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(last)this.cam.z=Math.max(.35,Math.min(2.4,this.cam.z*d/last));last=d;this.draw();}},{passive:false});this.canvas.addEventListener("touchend",()=>last=0);
 }
 draw(){
  const c=this.ctx;if(!c||!this.vw)return;c.clearRect(0,0,this.vw,this.vh);c.fillStyle="#a9b99b";c.fillRect(0,0,this.vw,this.vh);
  const rect=(x,y,w,h,color)=>{const p=this.screen(x,y);c.fillStyle=color;c.fillRect(p.x-w*this.cam.z/2,p.y-h*this.cam.z/2,w*this.cam.z,h*this.cam.z)};
  // district base areas
  const colors=["#d9d4b8","#c9d5bd","#d4d9c0","#c5cdb8"];
  this.w.districts.forEach((d,i)=>{const p=this.screen(d.x+d.w/2,d.y+d.h/2);c.fillStyle=colors[i];c.fillRect(p.x-d.w*this.cam.z/2,p.y-d.h*this.cam.z/2,d.w*this.cam.z,d.h*this.cam.z);});
  // parks
  this.w.buildings.filter(b=>b.type==="parco").forEach(b=>{rect(b.x,b.y,62,54,"#75a878");for(let i=0;i<4;i++){const p=this.screen(b.x-18+i*12,b.y-8);c.fillStyle="#477c50";c.beginPath();c.arc(p.x,p.y,5*this.cam.z,0,Math.PI*2);c.fill();}});
  // road network
  c.strokeStyle="#f1eee1";c.lineWidth=28*this.cam.z;c.lineCap="round";c.beginPath();this.w.roads.forEach(r=>{let a=this.screen(r.x1,r.y1),b=this.screen(r.x2,r.y2);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)});c.stroke();
  c.strokeStyle="#b6b5a7";c.lineWidth=1*this.cam.z;c.setLineDash([6*this.cam.z,7*this.cam.z]);c.stroke();c.setLineDash([]);
  // buildings
  for(const b of this.w.buildings){const p=this.screen(b.x,b.y),s=this.cam.z;c.fillStyle=({casa:"#d6a77d",negozio:"#d58e61",ufficio:"#8499b4",fabbrica:"#89918e",servizio:"#b2a1c9",scuola:"#d6c16f",municipio:"#d4a9a0",bar:"#bc896d",parco:"#75a878"})[b.type]||"#aaa";c.fillRect(p.x-b.w*s/2,p.y-b.h*s/2,b.w*s,b.h*s);c.strokeStyle="#5e6256";c.lineWidth=1;c.strokeRect(p.x-b.w*s/2,p.y-b.h*s/2,b.w*s,b.h*s);if(s>.58){c.fillStyle="#343c35";c.font=`${Math.max(7,9*s)}px system-ui`;c.textAlign="center";c.fillText(b.name,p.x,p.y+b.h*s/2+10*s);}}
  // citizens
  for(const a of this.w.citizens){const p=this.screen(a.x,a.y),s=this.cam.z;c.fillStyle=a.activity==="Al lavoro"?"#365f9a":a.activity==="A fare acquisti"?"#b65e35":"#343a34";c.beginPath();c.arc(p.x,p.y,Math.max(2.5,4*s),0,Math.PI*2);c.fill();if(this.w.selectedId===a.id){c.strokeStyle="#fff";c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,8*s+3,0,Math.PI*2);c.stroke();}}
  c.fillStyle="#26352b";c.font="600 11px system-ui";c.fillText("NOVARIA • "+this.w.citizens.length+" residenti",12,20);
 }
}
