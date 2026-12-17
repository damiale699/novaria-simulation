// NOVARIA map and citizen renderer v5 — typed building and park anchors. OSM vector data enriches the map when available;
// the live basemap and a clearly-labelled fallback keep citizens visible if Overpass is offline.
const B={s:45.5940,n:45.6170,w:9.6120,e:9.6460};
const OVERPASS=["https://overpass.private.coffee/api/interpreter","https://lz4.overpass-api.de/api/interpreter","https://overpass-api.de/api/interpreter"];
const q='[out:json][timeout:25];(way[building]('+B.s+','+B.w+','+B.n+','+B.e+');way[highway]('+B.s+','+B.w+','+B.n+','+B.e+');way[leisure=park]('+B.s+','+B.w+','+B.n+','+B.e+');way[landuse~"grass|forest|meadow|recreation_ground"]('+B.s+','+B.w+','+B.n+','+B.e+'););out geom;';
const bounds=L.latLngBounds([[B.s,B.w],[B.n,B.e]]);
const centerOf=g=>{let lat=0,lon=0;for(const p of g){lat+=p.lat;lon+=p.lon}return [lat/g.length,lon/g.length]};
export class CityRenderer{
 constructor(el,world,onSelect){
  this.w=world;this.onSelect=onSelect;this.people=new Map();this.realBuildings=[];this.realGreens=[];this.roadSegments=[];this.osmReady=false;this.loading=true;
  this.map=L.map(el,{zoomControl:false,preferCanvas:true,minZoom:13,maxZoom:20,zoomSnap:.5}).setView([45.605345,9.628872],16);
  const baseLayer=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',crossOrigin:true});baseLayer.on("tileerror",()=>this.showMapStatus("Cartografia temporaneamente non disponibile · riprovo automaticamente"));baseLayer.addTo(this.map);
  L.control.zoom({position:"topright"}).addTo(this.map);L.control.scale({position:"bottomleft",metric:true,imperial:false}).addTo(this.map);
  this.geoLayer=L.featureGroup().addTo(this.map);this.agentLayer=L.featureGroup().addTo(this.map);
  this.map.setMaxBounds(bounds.pad(.08));this.map.on("click",()=>this.onSelect(null));this.map.on("zoomend",()=>this.draw());
  setTimeout(()=>{this.map.invalidateSize();this.map.fitBounds(bounds,{paddingTopLeft:[10,95],paddingBottomRight:[10,105]})},300);this.draw();this.loadOSM();
 }
 geo(x,y){return [B.s+y/111000,B.w+x/70000]}
 fallbackGeo(x,y){return [B.s+(y/900)*(B.n-B.s),B.w+(x/1200)*(B.e-B.w)]}
 async loadOSM(){
  for(const endpoint of OVERPASS){
   let timer;
   try{
    const controller=new AbortController();timer=setTimeout(()=>controller.abort(),25000);
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(q),signal:controller.signal});
    if(!response.ok)throw Error("Overpass "+response.status);
    const data=await response.json();this.renderOSM(data.elements||[]);
    this.osmReady=true;this.loading=false;this.agentLayer.clearLayers();this.people.clear();this.draw();return;
   }catch(e){this.lastError=String(e)}finally{clearTimeout(timer)}
  }
  this.loading=false;this.draw();this.showMapStatus("Cartografia dettagliata non disponibile: cittadini nascosti per evitare posizioni inventate",0);
 }
 renderOSM(elements){
  const roads=[],buildings=[],greens=[];
  for(const el of elements){if(!el.geometry||el.geometry.length<2)continue;const line=el.geometry.map(p=>[p.lat,p.lon]),tags=el.tags||{};if(tags.highway)roads.push({line,kind:tags.highway,tags});else if(tags.building)buildings.push({line,tags});else greens.push({line,tags})}
  if(!roads.length||!buildings.length)throw Error("Dati OSM incompleti");
  const roadStyle=kind=>({color:["motorway","trunk","primary","secondary"].includes(kind)?"#f1d9a8":"#fff",weight:["motorway","trunk","primary","secondary"].includes(kind)?5:3.1,opacity:.98,lineCap:"round",lineJoin:"round"});
  roads.sort((a,b)=>(["residential","living_street","service","footway","path"].includes(a.kind)?-1:1));
  for(const r of roads){L.polyline(r.line,{...roadStyle(r.kind),interactive:false}).addTo(this.geoLayer);for(let i=1;i<r.line.length;i++)this.roadSegments.push([r.line[i-1],r.line[i]])}
  this.realGreens=greens.map((g,i)=>({id:i,center:centerOf(g.line),line:g.line,tags:g.tags,layer:L.polygon(g.line,{color:"#87a77e",weight:1,fillColor:"#b6d0a6",fillOpacity:.48,interactive:false}).addTo(this.geoLayer)}));
  buildings.sort((a,b)=>{const x=centerOf(a.line),y=centerOf(b.line);return x[0]-y[0]||x[1]-y[1]});
  this.realBuildings=buildings.map((b,i)=>({id:i,center:centerOf(b.line),line:b.line,tags:b.tags,layer:L.polygon(b.line,{color:"#a5a49a",weight:.65,fillColor:"#f0eee5",fillOpacity:.56}).addTo(this.geoLayer)}));
  const nodeMap=new Map(),nodes=[],edges=[];
  const nodeFor=ll=>{const key=ll[0].toFixed(7)+","+ll[1].toFixed(7);if(nodeMap.has(key))return nodeMap.get(key);const id=nodes.length;nodes.push({x:(ll[1]-B.w)*70000,y:(ll[0]-B.s)*111000});edges.push([]);nodeMap.set(key,id);return id};
  for(const r of roads){const ids=r.line.map(nodeFor);for(let i=1;i<ids.length;i++){const a=ids[i-1],b=ids[i];if(a===b)continue;const A=nodes[a],C=nodes[b],cost=Math.hypot(A.x-C.x,A.y-C.y);if(cost>0){edges[a].push({to:b,cost});edges[b].push({to:a,cost})}}}
  if(nodes.length)this.w.roadGraph={nodes,edges};
  const real=this.realBuildings,green=this.realGreens;
  const unusedBuildings=new Set(real.map((_,i)=>i)),unusedGreens=new Set(green.map((_,i)=>i));
  const tagScore=(sim,t)=>{
   const b=String(t.building||"").toLowerCase(),a=String(t.amenity||"").toLowerCase(),shop=String(t.shop||"").toLowerCase(),office=String(t.office||"").toLowerCase();
   if(sim.type==="casa")return /^(house|residential|detached|semidetached_house|terrace|apartments|dormitory)$/.test(b)?200:/^(commercial|retail|industrial|warehouse|office)$/.test(b)?-100:5;
   if(sim.type==="scuola")return a==="school"||b==="school"?250:a==="kindergarten"?180:/(school|education)/.test(b)?100:-100;
   if(sim.type==="negozio"||sim.type==="bar")return shop?180:a==="restaurant"||a==="cafe"?170:b==="retail"||b==="commercial"?130:office?25:-30;
   if(sim.type==="fabbrica")return b==="industrial"||b==="warehouse"||t.landuse==="industrial"?200:t.man_made==="works"?180:-30;
   if(sim.type==="ufficio")return b==="office"||office||a==="office"?180:b==="commercial"?90:-20;
   if(sim.type==="municipio")return a==="townhall"||a==="public_building"||b==="civic"?220:-40;
   if(sim.type==="servizio")return !!a||!!t.office?80:-5;
   return 0;
  };
  const take=(pool,unused,sim,scoreFn)=>{
   let best=-1,bestScore=-Infinity;
   for(const i of unused){const score=scoreFn(sim,pool[i].tags||{})+((i*7919+sim.id.length*13)%997)/100000;if(score>bestScore){bestScore=score;best=i}}
   if(best<0)return null;unused.delete(best);return pool[best];
  };
  for(const b of this.w.buildings){
   const pool=b.type==="parco"?green:real,unused=b.type==="parco"?unusedGreens:unusedBuildings;
   const chosen=take(pool,unused,b,tagScore);
   if(!chosen){b.osmUnmatched=true;continue}
   const [lat,lon]=chosen.center,x=(lon-B.w)*70000,y=(lat-B.s)*111000;
   b.x=x;b.y=y;b.lat=lat;b.lon=lon;b.osmWayId=chosen.id;b.osmTags=chosen.tags;b.osmUnmatched=false;
   if(!chosen.simBuildingId){chosen.simBuildingId=b.id;chosen.layer.on("click",e=>{e.originalEvent?.stopPropagation?.();this.onSelect({kind:"building",id:b.id})})}
  }
  for(const c of this.w.citizens){
   const home=this.w.buildings.find(b=>b.id===c.homeId),work=this.w.buildings.find(b=>b.id===c.workId);
   const target=c.activity==="Al lavoro"?work:c.activity==="A scuola"?this.w.buildings.find(b=>b.type==="scuola"):c.activity==="In giro"||c.activity==="A fare acquisti"?this.w.buildings.find(b=>b.name===c.destination):home;
   const anchor=(target&&!target.osmUnmatched?target:null)||(home&&!home.osmUnmatched?home:null);
   if(anchor){c.x=anchor.x;c.y=anchor.y;c.tx=anchor.x;c.ty=anchor.y;c.route=[];c.routeIndex=0}
  }
  this.map.fitBounds(bounds,{paddingTopLeft:[10,95],paddingBottomRight:[10,105]});
  this.showMapStatus("VERDELLO · "+this.realBuildings.length+" edifici · "+this.realGreens.length+" aree verdi · rete stradale caricata");
 }
 showMapStatus(message,duration=7000){let el=document.getElementById("map-status");if(!el){el=document.createElement("div");el.id="map-status";el.className="map-status";this.map.getContainer().appendChild(el)}el.textContent=message;clearTimeout(this.statusTimer);if(duration>0)this.statusTimer=setTimeout(()=>{if(el.parentNode)el.remove()},duration)}
 draw(){
  if(!this.osmReady){this.agentLayer.clearLayers();this.people.clear();return}
  const zoom=this.map.getZoom(),baseSize=zoom<15.5?7:zoom<16.5?11:zoom<17.5?15:19;
  for(const c of this.w.citizens){
   const home=this.w.buildings.find(b=>b.id===c.homeId);if(!home||home.osmUnmatched){const old=this.people.get(c.id);if(old)this.agentLayer.removeLayer(old);this.people.delete(c.id);continue}
   const ll=this.geo(c.x,c.y);
   const kind=c.activity==="Al lavoro"||c.activity==="A scuola"?"work":c.activity==="A fare acquisti"||c.activity==="In giro"?"out":"home";
   const initial=(c.name||"?").split(" ").map(p=>p[0]).slice(0,2).join("").toUpperCase(),selected=this.w.selectedId===c.id,size=selected?baseSize+8:baseSize,label=baseSize>=15?initial:"";
   const html='<span class="person-dot '+kind+(selected?" selected":"")+'">'+label+'</span>';
   const icon=L.divIcon({className:"novaria-person-icon",html,iconSize:[size,size],iconAnchor:[size/2,size/2]});
   let marker=this.people.get(c.id);
   if(!marker){marker=L.marker(ll,{icon,keyboard:true,title:c.name,alt:"Abitante simulato: "+c.name});marker._novariaIconKey=kind+"-"+selected+"-"+size;marker.on("click",e=>{e.originalEvent?.stopPropagation?.();this.onSelect({kind:"citizen",id:c.id})});marker.addTo(this.agentLayer);this.people.set(c.id,marker)}
   else{marker.setLatLng(ll);const key=kind+"-"+selected+"-"+size;if(marker._novariaIconKey!==key){marker.setIcon(icon);marker._novariaIconKey=key}}
  }
 }
 follow(c){const ll=this.osmReady?this.geo(c.x,c.y):this.fallbackGeo(c.x,c.y);this.map.setView(ll,Math.max(this.map.getZoom(),18),{animate:true})}
}