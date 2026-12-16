// NOVARIA — Verdello geospatial renderer.
// Geographic geometry is sourced from OpenStreetMap; inhabitants are synthetic agents.
const B={s:45.5940,n:45.6170,w:9.6120,e:9.6460};
const OVERPASS=["https://overpass.private.coffee/api/interpreter","https://lz4.overpass-api.de/api/interpreter","https://overpass-api.de/api/interpreter"];
const q='[out:json][timeout:25];(way[building]('+B.s+','+B.w+','+B.n+','+B.e+');way[highway]('+B.s+','+B.w+','+B.n+','+B.e+');way[leisure=park]('+B.s+','+B.w+','+B.n+','+B.e+');way[landuse~"grass|forest|meadow|recreation_ground"]('+B.s+','+B.w+','+B.n+','+B.e+'););out geom;';
const bounds=L.latLngBounds([[B.s,B.w],[B.n,B.e]]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>{const dx=(a[1]-b[1])*70000,dy=(a[0]-b[0])*111000;return dx*dx+dy*dy};
function centerOf(g){let lat=0,lon=0;for(const p of g){lat+=p.lat;lon+=p.lon}return [lat/g.length,lon/g.length]}
export class CityRenderer{
 constructor(el,world,onSelect){
  this.w=world;this.onSelect=onSelect;this.people=new Map();this.realBuildings=[];this.roadSegments=[];this.osmReady=false;this.loading=true;
  this.map=L.map(el,{zoomControl:false,preferCanvas:true,minZoom:13,maxZoom:20,zoomSnap:.5,zoomControl:false}).setView([45.605345,9.628872],16);
  L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",{maxZoom:20,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'}).addTo(this.map);
  L.control.zoom({position:"topright"}).addTo(this.map);L.control.scale({position:"bottomleft",metric:true,imperial:false}).addTo(this.map);
  this.geoLayer=L.featureGroup().addTo(this.map);this.agentLayer=L.featureGroup().addTo(this.map);
  this.map.setMaxBounds(bounds.pad(.08));this.map.on("click",()=>this.onSelect(null));
  setTimeout(()=>this.map.invalidateSize(),300);this.draw();this.loadOSM();
 }
 geo(x,y){return [B.s+y/111000,B.w+x/70000]}
 async loadOSM(){
  for(const endpoint of OVERPASS){
   try{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(q),signal:controller.signal});clearTimeout(timer);
    if(!response.ok)throw Error("Overpass "+response.status);
    const data=await response.json();this.renderOSM(data.elements||[]);this.osmReady=true;this.loading=false;this.draw();return;
   }catch(e){this.lastError=String(e)}
  }
  this.loading=false;this.showMapStatus("Cartografia dettagliata non raggiungibile. Riproverò al prossimo accesso.");
 }
 renderOSM(elements){
  const roads=[],buildings=[],greens=[];
  for(const el of elements){if(!el.geometry||el.geometry.length<2)continue;const line=el.geometry.map(p=>[p.lat,p.lon]),tags=el.tags||{};if(tags.highway)roads.push({line,kind:tags.highway,tags});else if(tags.building)buildings.push({line,tags});else greens.push({line,tags})}
  if(!roads.length||!buildings.length)throw Error("Dati OSM incompleti");
  const roadStyle=kind=>({color:["motorway","trunk","primary","secondary"].includes(kind)?"#f1d9a8":"#fff",weight:["motorway","trunk","primary","secondary"].includes(kind)?5:3.1,opacity:.98,lineCap:"round",lineJoin:"round"});
  roads.sort((a,b)=>(["residential","living_street","service","footway","path"].includes(a.kind)?-1:1));
  for(const r of roads){L.polyline(r.line,{...roadStyle(r.kind),interactive:false}).addTo(this.geoLayer);for(let i=1;i<r.line.length;i++)this.roadSegments.push([r.line[i-1],r.line[i]])}
  for(const g of greens)L.polygon(g.line,{color:"#87a77e",weight:1,fillColor:"#b6d0a6",fillOpacity:.48,interactive:false}).addTo(this.geoLayer);
  buildings.sort((a,b)=>{const x=centerOf(a.line),y=centerOf(b.line);return x[0]-y[0]||x[1]-y[1]});
  this.realBuildings=buildings.map((b,i)=>({id:i,center:centerOf(b.line),line:b.line,tags:b.tags}));
  for(const b of this.realBuildings)L.polygon(b.line,{color:"#a5a49a",weight:.65,fillColor:"#f0eee5",fillOpacity:.56,interactive:false}).addTo(this.geoLayer);
  const nodeMap=new Map(),nodes=[],edges=[];
  const nodeFor=ll=>{const key=ll[0].toFixed(7)+","+ll[1].toFixed(7);if(nodeMap.has(key))return nodeMap.get(key);const id=nodes.length;nodes.push({x:(ll[1]-B.w)*70000,y:(ll[0]-B.s)*111000});edges.push([]);nodeMap.set(key,id);return id};
  for(const r of roads){const ids=r.line.map(nodeFor);for(let i=1;i<ids.length;i++){const a=ids[i-1],b=ids[i];if(a===b)continue;const A=nodes[a],C=nodes[b],cost=Math.hypot(A.x-C.x,A.y-C.y);if(cost>0){edges[a].push({to:b,cost});edges[b].push({to:a,cost})}}}
  this.w.roadGraph={nodes,edges};
  const real=this.realBuildings,nearestNode=(x,y)=>{let id=0,bd=Infinity;for(let i=0;i<nodes.length;i++){const d=(nodes[i].x-x)**2+(nodes[i].y-y)**2;if(d<bd){bd=d;id=i}}return id};
  const used=new Set();
  for(let i=0;i<this.w.buildings.length;i++){const b=this.w.buildings[i];let chosen=null;for(let k=0;k<real.length;k++){const candidate=real[(i*37+k)%real.length];if(!used.has(candidate.id)){chosen=candidate;used.add(candidate.id);break}}if(!chosen)chosen=real[i%real.length];const x=(chosen.center[1]-B.w)*70000,y=(chosen.center[0]-B.s)*111000,n=nodes[nearestNode(x,y)];b.x=n.x;b.y=n.y;b.lat=chosen.center[0];b.lon=chosen.center[1];}
  for(const c of this.w.citizens){const home=this.w.buildings.find(b=>b.id===c.homeId);if(home){c.x=home.x;c.y=home.y;c.tx=home.x;c.ty=home.y;c.route=[];c.routeIndex=0}}
  this.map.fitBounds(bounds,{paddingTopLeft:[10,95],paddingBottomRight:[10,105]});
  this.showMapStatus("VERDELLO · "+this.realBuildings.length+" edifici reali · rete stradale caricata");
 }
 showMapStatus(message){let el=document.getElementById("map-status");if(!el){el=document.createElement("div");el.id="map-status";el.className="map-status";this.map.getContainer().appendChild(el)}el.textContent=message;clearTimeout(this.statusTimer);this.statusTimer=setTimeout(()=>{if(el.parentNode)el.remove()},6000)}
 draw(){
  if(!this.osmReady)return;
  this.agentLayer.clearLayers();
  for(const c of this.w.citizens){
   let x=c.x,y=c.y;
   if(c.activity==="A casa"){const n=Number(c.id.slice(1))||1,angle=n*2.399963,r=4+(n%5)*2.1;x+=Math.cos(angle)*r;y+=Math.sin(angle)*r}
   const ll=this.geo(x,y),kind=c.activity==="Al lavoro"?"work":c.activity==="A fare acquisti"||c.activity==="In giro"?"out":"home";
   const initial=(c.name||"?").split(" ").map(p=>p[0]).slice(0,2).join("").toUpperCase();
   const selected=this.w.selectedId===c.id;
   const icon=L.divIcon({className:"novaria-person-icon",html:'<span class="person-dot '+kind+(selected?" selected":"")+'">'+initial+'</span>',iconSize:[19,19],iconAnchor:[9,9]});
   const marker=L.marker(ll,{icon,keyboard:true,title:c.name,alt:"Abitante simulato: "+c.name});
   marker.on("click",e=>{L.DomEvent.stopPropagation(e);this.onSelect({kind:"citizen",id:c.id})});marker.addTo(this.agentLayer);
  }
 }
 follow(c){const ll=this.geo(c.x,c.y);this.map.setView(ll,Math.max(this.map.getZoom(),18),{animate:true})}
}