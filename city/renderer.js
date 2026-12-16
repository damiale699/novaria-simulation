// NOVARIA — renderer geospaziale OSM per Verdello.
// La cartografia e gli elementi geografici provengono da OpenStreetMap.
// Le identità e le attività dei residenti sono generate dalla simulazione.
const B={s:45.5940,n:45.6170,w:9.6120,e:9.6460};
const OVERPASS=[
 "https://overpass-api.de/api/interpreter",
 "https://overpass.kumi.systems/api/interpreter"
];
const q='[out:json][timeout:25];(way[building]('+B.s+','+B.w+','+B.n+','+B.e+');way[highway]('+B.s+','+B.w+','+B.n+','+B.e+');way[leisure=park]('+B.s+','+B.w+','+B.n+','+B.e+');way[landuse~"grass|forest|meadow|recreation_ground"]('+B.s+','+B.w+','+B.n+','+B.e+'););out geom;';
const bounds=L.latLngBounds([[B.s,B.w],[B.n,B.e]]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>{const dx=(a[1]-b[1])*70000,dy=(a[0]-b[0])*111000;return dx*dx+dy*dy};
function centerOf(geometry){let lat=0,lon=0;for(const p of geometry){lat+=p.lat;lon+=p.lon}return [lat/geometry.length,lon/geometry.length]}
function nearestOnSegment(p,a,b){const x=(p[1]-a[1])*70000,y=(p[0]-a[0])*111000,dx=(b[1]-a[1])*70000,dy=(b[0]-a[0])*111000,t=clamp((x*dx+y*dy)/(dx*dx+dy*dy||1),0,1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
export class CityRenderer{
 constructor(el,world,onSelect){
  this.w=world;this.onSelect=onSelect;this.people=new Map();this.places=new Map();this.realBuildings=[];this.roadLines=[];this.roadSegments=[];this.osmReady=false;this.loading=true;
  this.map=L.map(el,{zoomControl:false,preferCanvas:true,minZoom:13,maxZoom:20,zoomSnap:.5}).setView([45.605345,9.628872],16);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(this.map);
  L.control.zoom({position:"topright"}).addTo(this.map);L.control.scale({position:"bottomleft",metric:true,imperial:false}).addTo(this.map);
  this.geoLayer=L.featureGroup().addTo(this.map);this.agentLayer=L.featureGroup().addTo(this.map);
  this.map.setMaxBounds(bounds.pad(.08));this.map.on("click",()=>this.onSelect(null));
  setTimeout(()=>this.map.invalidateSize(),300);this.draw();this.loadOSM();
 }
 geo(x,y){return [B.n-clamp(y/900,0,1)*(B.n-B.s),B.w+clamp(x/1200,0,1)*(B.e-B.w)]}
 async loadOSM(){
  const query=q;
  for(const endpoint of OVERPASS){
   try{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(query),signal:controller.signal});clearTimeout(timer);
    if(!response.ok)throw Error("Overpass "+response.status);
    const data=await response.json();this.renderOSM(data.elements||[]);this.osmReady=true;this.loading=false;this.draw();return;
   }catch(e){this.lastError=String(e)}
  }
  this.loading=false;this.showMapStatus("Dati geografici non disponibili: riprova quando la connessione è attiva.");
 }
 renderOSM(elements){
  const roads=[],buildings=[],greens=[];
  for(const el of elements){if(!el.geometry||el.geometry.length<2)continue;const line=el.geometry.map(p=>[p.lat,p.lon]),tags=el.tags||{};
   if(tags.highway)roads.push({line,kind:tags.highway});
   else if(tags.building)buildings.push({line,tags});
   else greens.push({line,tags});
  }
  const roadStyle=(kind)=>({color:["motorway","trunk","primary","secondary"].includes(kind)?"#f5f2e9":"#ffffff",weight:["motorway","trunk","primary","secondary"].includes(kind)?4.5:2.7,opacity:.96,lineCap:"round",lineJoin:"round"});
  roads.sort((a,b)=>(["residential","living_street","service","footway","path"].includes(a.kind)?-1:1));
  for(const r of roads){L.polyline(r.line,{...roadStyle(r.kind),interactive:false}).addTo(this.geoLayer);for(let i=1;i<r.line.length;i++)this.roadSegments.push([r.line[i-1],r.line[i]])}
  for(const g of greens)L.polygon(g.line,{color:"#8ca98b",weight:1,fillColor:"#b9cfad",fillOpacity:.42,interactive:false}).addTo(this.geoLayer);
  buildings.sort((a,b)=>{const ca=centerOf(a.line),cb=centerOf(b.line);return ca[0]-cb[0]||ca[1]-cb[1]});
  this.realBuildings=buildings.map((b,i)=>({id:i,center:centerOf(b.line),line:b.line,tags:b.tags}));
  for(const b of this.realBuildings)L.polygon(b.line,{color:"#8e958d",weight:.65,fillColor:"#e9e5d9",fillOpacity:.28,interactive:false}).addTo(this.geoLayer);
  this.map.fitBounds(bounds,{padding:[8,8]});
  this.showMapStatus(this.realBuildings.length+" edifici e "+roads.length+" tracciati OSM caricati");
 }
 showMapStatus(message){let el=document.getElementById("map-status");if(!el){el=document.createElement("div");el.id="map-status";el.style.cssText="position:absolute;z-index:500;left:10px;top:10px;max-width:75%;padding:7px 10px;border-radius:9px;background:#17251ddd;color:#eef3e9;font:11px system-ui;pointer-events:none";this.map.getContainer().appendChild(el)}el.textContent=message;setTimeout(()=>{if(el.parentNode)el.remove()},5500)}
 snapToRoad(point){
  if(!this.roadSegments.length)return point;
  let best=point,bd=Infinity;
  for(const [a,b] of this.roadSegments){const p=nearestOnSegment(point,a,b),d=dist(point,p);if(d<bd){bd=d;best=p}}
  return best;
 }
 draw(){
  if(!this.osmReady)return;
  this.agentLayer.clearLayers();
  // I punti degli agenti sono proiettati sulla rete stradale reale: nessun reticolo di isolati inventato.
  for(const c of this.w.citizens){
   const raw=this.geo(c.x,c.y),ll=this.snapToRoad(raw),working=c.activity==="Al lavoro",shopping=c.activity==="A fare acquisti";
   const marker=L.circleMarker(ll,{radius:this.w.selectedId===c.id?6:2.8,color:"#fff",weight:1,fillColor:working?"#356b9c":shopping?"#bd7548":"#283d31",fillOpacity:.96});
   marker.on("click",e=>{L.DomEvent.stopPropagation(e);this.onSelect({kind:"citizen",id:c.id})});marker.addTo(this.agentLayer);
  }
  if(this.w.selectedId){const c=this.w.citizens.find(x=>x.id===this.w.selectedId);if(c){const ll=this.snapToRoad(this.geo(c.x,c.y));L.circleMarker(ll,{radius:12,color:"#a6d69b",weight:2,fill:false,interactive:false}).addTo(this.agentLayer)}}
 }
 follow(c){const ll=this.snapToRoad(this.geo(c.x,c.y));this.map.setView(ll,Math.max(this.map.getZoom(),18),{animate:true})}
}