// NOVARIA map and citizen renderer v17 — API-key-free OpenStreetMap raster basemap — typed building and park anchors. OSM vector data enriches the map when available;
// the live basemap and a clearly-labelled fallback keep citizens visible if Overpass is offline.
const B={s:45.5815015,n:45.6198548,w:9.6192581,e:9.6562637};
const OVERPASS=["https://overpass.private.coffee/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://lz4.overpass-api.de/api/interpreter","https://overpass-api.de/api/interpreter"];
const q='[out:json][timeout:35];(way[building](45.5815015,9.6192581,45.6198548,9.6562637);way[highway](45.5815015,9.6192581,45.6198548,9.6562637);way[landuse~"industrial|commercial|retail|residential"](45.5815015,9.6192581,45.6198548,9.6562637);way[leisure](45.5815015,9.6192581,45.6198548,9.6562637);way[waterway](45.5815015,9.6192581,45.6198548,9.6562637);way[natural=water](45.5815015,9.6192581,45.6198548,9.6562637);node[shop](45.5815015,9.6192581,45.6198548,9.6562637);way[shop](45.5815015,9.6192581,45.6198548,9.6562637);node[amenity](45.5815015,9.6192581,45.6198548,9.6562637);way[amenity](45.5815015,9.6192581,45.6198548,9.6562637);node[office](45.5815015,9.6192581,45.6198548,9.6562637);way[office](45.5815015,9.6192581,45.6198548,9.6562637);node[craft](45.5815015,9.6192581,45.6198548,9.6562637);way[craft](45.5815015,9.6192581,45.6198548,9.6562637);node[industrial](45.5815015,9.6192581,45.6198548,9.6562637);way[industrial](45.5815015,9.6192581,45.6198548,9.6562637);node[man_made=works](45.5815015,9.6192581,45.6198548,9.6562637);way[man_made=works](45.5815015,9.6192581,45.6198548,9.6562637);node[healthcare](45.5815015,9.6192581,45.6198548,9.6562637);way[healthcare](45.5815015,9.6192581,45.6198548,9.6562637);node[tourism](45.5815015,9.6192581,45.6198548,9.6562637);way[tourism](45.5815015,9.6192581,45.6198548,9.6562637);node[club](45.5815015,9.6192581,45.6198548,9.6562637);way[club](45.5815015,9.6192581,45.6198548,9.6562637);node[leisure](45.5815015,9.6192581,45.6198548,9.6562637);node[emergency](45.5815015,9.6192581,45.6198548,9.6562637);way[emergency](45.5815015,9.6192581,45.6198548,9.6562637););out center geom;';
const bounds=L.latLngBounds([[B.s,B.w],[B.n,B.e]]);
const centerOf=g=>{let lat=0,lon=0;for(const p of g){lat+=p.lat;lon+=p.lon}return [lat/g.length,lon/g.length]};
const inPoly=(p,poly)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))inside=!inside}return inside};
const featureCenter=e=>e.type==="node"?[e.lat,e.lon]:e.center?[e.center.lat,e.center.lon]:e.geometry?.length?centerOf(e.geometry):null;
const poiKind=t=>{if(t.shop)return "negozio";if(["cafe","bar","pub","restaurant","fast_food","ice_cream"].includes(t.amenity))return "bar";if(["school","kindergarten","college","university"].includes(t.amenity))return "scuola";if(["townhall","police","fire_station","clinic","doctors","dentist","pharmacy","bank","post_office","library","hospital","social_facility"].includes(t.amenity)||t.healthcare||t.emergency)return "servizio";if(t.office)return "ufficio";if(t.craft||t.industrial||t.man_made==="works")return "fabbrica";if(t.tourism||t.club||(t.leisure&&!["park","garden","nature_reserve","playground","pitch"].includes(t.leisure)))return "servizio";if(t.amenity)return "servizio";return null};
export class CityRenderer{
 constructor(el,world,onSelect,onWorldUpdated=()=>{}){
  this.w=world;this.onSelect=onSelect;this.onWorldUpdated=onWorldUpdated;this.people=new Map();this.roadFeatures=[];this.realBuildings=[];this.realGreens=[];this.realPlaces=[];this.industrialZones=[];this.roadSegments=[];this.osmReady=false;this.loading=true;
  this.map=L.map(el,{zoomControl:false,preferCanvas:true,minZoom:13,maxZoom:20,zoomSnap:.5}).setView([45.605345,9.628872],16);
  const baseLayer=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',crossOrigin:true});baseLayer.on("tileerror",()=>this.showMapStatus("Cartografia temporaneamente non disponibile · riprovo automaticamente"));baseLayer.addTo(this.map);
  L.control.zoom({position:"topright"}).addTo(this.map);L.control.scale({position:"bottomleft",metric:true,imperial:false}).addTo(this.map);
  this.geoLayer=L.featureGroup().addTo(this.map);this.greenLayer=L.featureGroup().addTo(this.map);this.roadLayer=L.featureGroup().addTo(this.map);this.buildingLayer=L.featureGroup().addTo(this.map);this.placeLayer=L.featureGroup().addTo(this.map);this.agentLayer=L.featureGroup().addTo(this.map);
  this.map.setMaxBounds(bounds.pad(.08));this.map.on("click",()=>this.onSelect(null));this.map.on("zoomend",()=>this.updateMapDetail());
  setTimeout(()=>{this.map.invalidateSize();this.map.fitBounds(bounds,{paddingTopLeft:[10,95],paddingBottomRight:[10,105]})},300);this.draw();this.loadOSM();
 }
 geo(x,y){return [B.s+y/111000,B.w+x/70000]}
 fallbackGeo(x,y){return [B.s+(y/900)*(B.n-B.s),B.w+(x/1200)*(B.e-B.w)]}
 async loadOSM(){
  const cacheKey="./verdello-osm-v1.json";let cached=false;
  try{
   if("caches" in globalThis){
    const cache=await caches.open("novaria-verdello-osm-v1"),response=await cache.match(cacheKey);
    if(response){const data=await response.json();this.renderOSM(data.elements||[]);this.osmReady=true;this.loading=false;cached=true;this.draw();this.showMapStatus("Cartografia locale di Verdello · aggiornamento in corso",5000)}
   }
  }catch(e){this.cacheError=String(e)}
  for(const endpoint of OVERPASS){
   let timer;
   try{
    const controller=new AbortController();timer=setTimeout(()=>controller.abort(),45000);
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(q),signal:controller.signal});
    if(!response.ok)throw Error("Overpass "+response.status);
    const data=await response.json();if(!data.elements?.length)throw Error("Risposta OSM vuota");
    this.renderOSM(data.elements);this.osmReady=true;this.loading=false;this.draw();
    try{if("caches" in globalThis){const cache=await caches.open("novaria-verdello-osm-v1");await cache.put(cacheKey,new Response(JSON.stringify(data),{headers:{"Content-Type":"application/json"}}))}}catch(e){this.cacheError=String(e)}
    this.showMapStatus("VERDELLO · cartografia aggiornata e salvata sul dispositivo");
    return;
   }catch(e){this.lastError=String(e)}finally{clearTimeout(timer)}
  }
  this.loading=false;this.draw();
  if(cached)this.showMapStatus("Cartografia locale di Verdello disponibile · aggiornamento online non riuscito",0);
  else this.showMapStatus("Dati geografici non disponibili: cittadini nascosti per evitare posizioni inventate",0);
 }
 renderOSM(elements){
  const previousBusinesses=new Map((this.w.businesses||[]).map(b=>[b.id,b]));
  const roads=[],footprints=[],greens=[],industrial=[];this.realPlaces=[];this.industrialZones=[];
  const placeEls=[];
  for(const el of elements){
   const t=el.tags||{},line=el.geometry?.map(p=>[p.lat,p.lon])||[];
   if(t.highway&&line.length>1)roads.push({line,kind:t.highway,tags:t});
   if(t.building&&line.length>2)footprints.push({line,tags:t,osmId:el.id});
   if((t.leisure||t.landuse||t.natural==="water")&&line.length>2){const item={line,tags:t,osmId:el.id};greens.push(item);if(t.landuse==="industrial"||t.landuse==="commercial")industrial.push(item)}
   if(poiKind(t)){const center=featureCenter(el);if(center)placeEls.push({id:el.id,osmType:el.type,center,tags:t,geometry:line})}
  }
  if(!roads.length||!footprints.length)throw Error("OSM: rete stradale o impronte edilizie mancanti");
  this.geoLayer.clearLayers();this.greenLayer.clearLayers();this.roadLayer.clearLayers();this.buildingLayer.clearLayers();this.placeLayer.clearLayers();this.roadSegments=[];this.roadFeatures=[];
  const roadStyle=kind=>({color:["motorway","trunk","primary","secondary"].includes(kind)?"#e8c994":"#fff",weight:["motorway","trunk","primary","secondary"].includes(kind)?5:3.1,opacity:.98,lineCap:"round",lineJoin:"round"});
  for(const road of roads){
   for(let i=1;i<road.line.length;i++)this.roadSegments.push([road.line[i-1],road.line[i]]);
   const major=["motorway","trunk","primary","secondary"].includes(road.kind),middle=["tertiary","unclassified","residential","living_street"].includes(road.kind),service=["service","pedestrian","footway","cycleway","path"].includes(road.kind);
   const casing=L.polyline(road.line,{color:"#fff",weight:major?5.4:middle?3.7:2.5,opacity:.94,lineCap:"round",lineJoin:"round",interactive:false}).addTo(this.roadLayer);
   const stroke=L.polyline(road.line,{color:major?"#d9b77d":middle?"#d4d0c4":service?"#c3c0b5":"#e6e2d8",weight:major?3.2:middle?1.9:service?1.1:1.35,opacity:major?.95:middle?.92:.82,lineCap:"round",lineJoin:"round",dashArray:service?"3 4":null,interactive:false}).addTo(this.roadLayer);
   this.roadFeatures.push({casing,stroke,major,middle,service});
  }
  this.realGreens=greens.map((g,i)=>({id:"osm-green-"+g.osmId,center:centerOf(g.line),line:g.line,tags:g.tags,layer:L.polygon(g.line,{color:g.tags.natural==="water"?"#8eafbd":"#87a77e",weight:.8,fillColor:g.tags.natural==="water"?"#b8d5df":"#b6d0a6",fillOpacity:.38,interactive:false}).addTo(this.greenLayer)}));
  this.industrialZones=industrial.map((g,i)=>({id:"osm-zone-"+g.osmId,center:centerOf(g.line),line:g.line,tags:g.tags,layer:L.polygon(g.line,{color:"#b77a48",weight:1.2,fillColor:"#d49a62",fillOpacity:.13,interactive:false}).addTo(this.greenLayer)}));
  const nodeMap=new Map(),nodes=[],edges=[];
  const nodeFor=ll=>{const key=ll[0].toFixed(7)+","+ll[1].toFixed(7);if(nodeMap.has(key))return nodeMap.get(key);const id=nodes.length;nodes.push({x:(ll[1]-B.w)*70000,y:(ll[0]-B.s)*111000});edges.push([]);nodeMap.set(key,id);return id};
  for(const r of roads){const ids=r.line.map(nodeFor);for(let i=1;i<ids.length;i++){const a=ids[i-1],b=ids[i];if(a===b)continue;const A=nodes[a],C=nodes[b],cost=Math.hypot(A.x-C.x,A.y-C.y);if(cost>0){edges[a].push({to:b,cost});edges[b].push({to:a,cost})}}}
  if(nodes.length)this.w.roadGraph={nodes,edges};
  const classify=t=>{
   const b=String(t.building||"").toLowerCase();
   if(["house","residential","detached","semidetached_house","terrace","apartments","dormitory"].includes(b))return "casa";
   if(["industrial","warehouse","manufacture","hangar"].includes(b)||t.landuse==="industrial")return "fabbrica";
   if(["retail","commercial"].includes(b))return "negozio";
   if(b==="office")return "ufficio";
   if(b==="school"||t.amenity==="school")return "scuola";
   if(t.amenity==="townhall")return "municipio";
   return "edificio";
  };
  const buildings=footprints.map((f,i)=>{
   const center=centerOf(f.line),x=(center[1]-B.w)*70000,y=(center[0]-B.s)*111000,type=classify(f.tags);
   return {id:"osm-way-"+f.osmId,osmId:f.osmId,type,name:f.tags.name||({casa:"Edificio residenziale",fabbrica:"Edificio industriale",negozio:"Edificio commerciale",ufficio:"Edificio per uffici",scuola:"Edificio scolastico",municipio:"Edificio pubblico"}[type]||"Edificio senza nome"),x,y,lat:center[0],lon:center[1],w:30,h:30,capacity:type==="casa"?(f.tags.building==="apartments"?12:5):20,workers:[],owner:null,stock:100,open:true,visitors:0,osmTags:f.tags,osmWayId:f.osmId,footprint:true,osmUnmatched:false,line:f.line};
  });
  for(const b of buildings){if(b.type==="edificio"&&industrial.some(z=>inPoly([b.lat,b.lon],z.line))){b.type="fabbrica";b.zone="industriale";b.name=b.osmTags.name||"Edificio industriale";}}
  const pointFor=(p)=>[ (p.center[1]-B.w)*70000,(p.center[0]-B.s)*111000 ];
  const businesses=[];
  for(const p of placeEls){
   const kind=poiKind(p.tags),name=String(p.tags.name||"").trim(),[x,y]=pointFor(p);
   let parent=null,best=Infinity;
   for(const b of buildings){if(b.line&&inPoly([p.center[0],p.center[1]],b.line)){parent=b;break}const d=Math.hypot(b.x-x,b.y-y);if(d<best){best=d;if(d<24)parent=b}}
   if(!parent){parent={id:"osm-poi-"+p.osmType+"-"+p.id,type:kind,name:name||"Attività "+kind+" non denominata",x,y,lat:p.center[0],lon:p.center[1],w:12,h:12,capacity:12,workers:[],owner:null,stock:100,open:true,visitors:0,osmTags:p.tags,osmId:p.id,footprint:false,realWorld:true,osmUnmatched:false};buildings.push(parent)}
   if(!parent.businessNames)parent.businessNames=[];if(!parent.businessKinds)parent.businessKinds=[];if(name&&!parent.businessNames.includes(name))parent.businessNames.push(name);if(!parent.businessKinds.includes(kind))parent.businessKinds.push(kind);if(name&&!parent.osmTags?.name&&parent.type==="edificio"&&!parent._namedFromPoi){parent.name=name;parent._namedFromPoi=true}if((kind==="negozio"||kind==="bar"||kind==="fabbrica"||kind==="ufficio"||kind==="scuola"||kind==="servizio")&&parent.type==="edificio")parent.type=kind;
   const companyId="osm-business-"+p.osmType+"-"+p.id,old=previousBusinesses.get(companyId);const company={id:companyId,name:name||("Attività "+kind+" non denominata"),buildingId:parent.id,sector:kind,osmId:p.id,osmType:p.osmType,osmTags:p.tags,address:[p.tags["addr:street"],p.tags["addr:housenumber"]].filter(Boolean).join(" "),x,y,lat:p.center[0],lon:p.center[1],employees:[],balance:old?.balance??15000,revenue:old?.revenue??0,costs:old?.costs??0,stock:old?.stock??100,active:old?.active??true,realWorld:true,brand:p.tags.brand||"",operator:p.tags.operator||"",openingHours:p.tags.opening_hours||"",website:p.tags.website||p.tags["contact:website"]||"",phone:p.tags.phone||p.tags["contact:phone"]||"",email:p.tags.email||p.tags["contact:email"]||"",category:p.tags.shop||p.tags.amenity||p.tags.healthcare||p.tags.tourism||p.tags.club||p.tags.leisure||p.tags.emergency||p.tags.office||p.tags.craft||p.tags.industrial||kind,publicService:["school","kindergarten","college","university","townhall","police","fire_station","library"].includes(p.tags.amenity),openingStatus:p.tags.opening_hours?"Dato OSM":"Orario simulato"};
   parent.open=company.active;businesses.push(company);
   this.realPlaces.push({id:company.id,name:company.name,kind,center:p.center,tags:p.tags,buildingId:parent.id});
   if(!parent.businessId)parent.businessId=company.id;
   const marker=L.circleMarker(p.center,{radius:4,color:"#fff",weight:1,fillColor:kind==="fabbrica"?"#a65f37":kind==="negozio"?"#a4773e":kind==="bar"?"#b36e4d":"#557c8b",fillOpacity:.95}).bindTooltip(name||("Attività "+kind+" non denominata"),{direction:"top",offset:[0,-4]});
   marker.on("click",e=>{e.originalEvent?.stopPropagation?.();this.onSelect({kind:"building",id:parent.id})});marker.addTo(this.placeLayer);
  }
  // Named industrial buildings without a separate POI are still real sites, but not fabricated firms.
  for(const b of buildings){if(b.type==="fabbrica"&&b.osmTags?.name&&!businesses.some(x=>x.buildingId===b.id)){const companyId="osm-site-"+b.osmId,old=previousBusinesses.get(companyId),company={id:companyId,name:b.osmTags.name,buildingId:b.id,sector:"fabbrica",osmId:b.osmId,osmTags:b.osmTags,x:b.x,y:b.y,lat:b.lat,lon:b.lon,employees:[],balance:old?.balance??15000,revenue:old?.revenue??0,costs:old?.costs??0,stock:old?.stock??100,active:old?.active??true,realWorld:true};b.open=company.active;businesses.push(company);b.businessId=company.id}}
  for(const b of buildings){
   const color=b.type==="casa"?"#e8e1d3":b.type==="fabbrica"?"#d5b69a":b.type==="negozio"||b.type==="bar"?"#e5d1a9":b.type==="ufficio"?"#c9d8d8":b.type==="scuola"||b.type==="municipio"?"#d7d4be":"#e9e6de";
   const layer=b.footprint?L.polygon(b.line,{color:b.type==="fabbrica"?"#9b6948":"#99958a",weight:.55,color:"#a9a69c",fillColor:color,fillOpacity:.72}).addTo(this.buildingLayer):L.circleMarker([b.lat,b.lon],{radius:3,color:"#fff",weight:1,fillColor:"#b27b4c",fillOpacity:.8}).addTo(this.buildingLayer);
   layer.on("click",e=>{e.originalEvent?.stopPropagation?.();this.onSelect({kind:"building",id:b.id})})
  }
  // Rebuild the simulated settlement on actual residential footprints only.
  const homes=buildings.filter(b=>b.type==="casa");
  for(const b of buildings)b.workers=[];
  const homeRemaining=new Map(homes.map(b=>[b.id,b.capacity]));
  this.w.buildings=buildings;this.w.businesses=businesses;
  for(const company of businesses){const old=previousBusinesses.get(company.id);if(old){for(const key of ["financeInitialized","monthlyFixed","capacity","unitPrice","grossMargin","stockTarget","inventoryValue","rawMaterials","finishedGoods","debt","creditLimit","taxAccrual","productivity","dailyRevenue","dailyCosts","dailyCustomers","dailyUnits","dailyWages","monthlyRevenue","monthlyCosts","monthlyCustomers","monthlyUnits","monthlyProduction","dailyProduction","productionCarry","orders","history","transactions","costBreakdown","lastSimDay","lastSimMonth","financialDistress","closureReason","ownerId","ownerShare","ownerIds","ownership","legalForm","competitorIds","competitorCount","averageCompetitorPrice","marketShare","lastNegotiatedRaise","profit","netWorth","margin","cashFlow","presentEmployees","utilization"])if(old[key]!==undefined)company[key]=old[key]}company.brand=company.brand||old?.brand||"";company.operator=company.operator||old?.operator||"";company.openingHours=company.openingHours||old?.openingHours||"";company.website=company.website||old?.website||"";company.phone=company.phone||old?.phone||"";company.email=company.email||old?.email||"";company.category=company.category||old?.category||company.sector;company.address=company.address||old?.address||"";company.financeInitialized=old?.financeInitialized||false;company.employees=company.employees||[];company.orders=old?.orders||[];company.history=old?.history||[];company.transactions=old?.transactions||[];company.costBreakdown=old?.costBreakdown||null;company.dailyRevenue=old?.dailyRevenue||0;company.dailyCosts=old?.dailyCosts||0;company.dailyCustomers=old?.dailyCustomers||0;company.dailyUnits=old?.dailyUnits||0;company.monthlyRevenue=old?.monthlyRevenue||0;company.monthlyCosts=old?.monthlyCosts||0;company.monthlyCustomers=old?.monthlyCustomers||0;company.monthlyUnits=old?.monthlyUnits||0;company.debt=old?.debt||0;company.reputation=old?.reputation||undefined;company.quality=old?.quality||undefined;company.active=old?.active!==false;}
  for(const company of businesses){const b=buildings.find(x=>x.id===company.buildingId);if(b&&!b.businessId)b.businessId=company.id}
  for(const hh of this.w.households||[]){
   const members=(hh.members||[]).map(id=>this.w.citizens.find(c=>c.id===id)).filter(Boolean);
   const home=homes.find(b=>(homeRemaining.get(b.id)||0)>=members.length)||null;if(home)homeRemaining.set(home.id,homeRemaining.get(home.id)-members.length);hh.homeId=home?.id||null;
   for(const c of members){c.homeId=home?.id||null;c.osmUnplaced=!home;if(home){c.x=home.x;c.y=home.y;c.tx=home.x;c.ty=home.y;c.activity="A casa";c.destination=home.name;c.route=[];c.routeIndex=0}}
  }
  const workPool=businesses.filter(x=>x.active&&x.sector!=="servizio"&&x.sector!=="scuola");
  for(const company of businesses)company.employees=[];
  const workSlots=workPool.flatMap(company=>Array(company.sector==="fabbrica"?24:company.sector==="ufficio"?12:6).fill(company));
  for(const c of this.w.citizens){
   if(c.nextServiceDay===undefined){const idNum=Number(c.id.replace(/[^0-9]/g,""))||1;c.nextServiceDay=(idNum%18)+2}
   if(c.osmUnplaced){c.workId=null;c.workplaceBusinessId=null;continue}
   const eligible=c.age>=18&&c.age<67&&!["Pensionato","Disoccupato","Studente"].includes(c.job);
   if(eligible){
    let company=businesses.find(x=>x.id===c.workplaceBusinessId&&x.active&&x.sector!=="servizio"&&x.sector!=="scuola");
    if(company){const slot=workSlots.indexOf(company);if(slot>=0)workSlots.splice(slot,1)}
    else if(workSlots.length){const idNum=Number(c.id.replace(/\D/g,""))||0,index=(Math.imul(idNum,2654435761)>>>0)%workSlots.length;company=workSlots.splice(index,1)[0]}
    const b=company?buildings.find(x=>x.id===company.buildingId):null;
    c.workId=b?.id||null;c.workplaceBusinessId=b?company.id:null;
    if(b){b.workers.push(c.id);company.employees.push(c.id)}
    else{c.job="Disoccupato";c.income=0;c.workplaceBusinessId=null}
   }else{c.workId=null;c.workplaceBusinessId=null}
  }
  this.realBuildings=buildings.filter(b=>b.footprint);
  this.osmReady=true;
  this.map.fitBounds(bounds,{paddingTopLeft:[10,95],paddingBottomRight:[10,105]});
  this.updateMapDetail();this.showMapStatus("VERDELLO · strade, isolati, edifici e spazi verdi reali · avvicinati per i dettagli");
  this.onWorldUpdated();
 }
 showMapStatus(message,duration=7000){let el=document.getElementById("map-status");if(!el){el=document.createElement("div");el.id="map-status";el.className="map-status";this.map.getContainer().appendChild(el)}el.textContent=message;clearTimeout(this.statusTimer);if(duration>0)this.statusTimer=setTimeout(()=>{if(el.parentNode)el.remove()},duration)}
 updateMapDetail(){
  const z=this.map.getZoom(),showBuildings=z>=15.5,showPlaces=z>=16.0;
  if(showBuildings&&!this.map.hasLayer(this.buildingLayer))this.buildingLayer.addTo(this.map);
  if(!showBuildings&&this.map.hasLayer(this.buildingLayer))this.map.removeLayer(this.buildingLayer);
  if(showPlaces&&!this.map.hasLayer(this.placeLayer))this.placeLayer.addTo(this.map);
  if(!showPlaces&&this.map.hasLayer(this.placeLayer))this.map.removeLayer(this.placeLayer);
  if(!this.map.hasLayer(this.greenLayer))this.greenLayer.addTo(this.map);
  if(!this.map.hasLayer(this.roadLayer))this.roadLayer.addTo(this.map);
  const local=z>=17?1.25:z>=15.5?1:0.72;
  for(const item of this.roadFeatures){item.casing.setStyle({weight:(item.major?5.4:item.middle?3.7:2.5)*local,opacity:z>=15.5?.94:.55});item.stroke.setStyle({weight:(item.major?3.2:item.middle?1.9:item.service?1.1:1.35)*local,opacity:z>=15.5?(item.major?.95:.88):.48})}
  this.draw();
 }
 draw(){
  if(!this.osmReady){this.agentLayer.clearLayers();this.people.clear();return}
  const zoom=this.map.getZoom();
  if(zoom<17.5){this.agentLayer.clearLayers();this.people.clear();return}
  const baseSize=zoom<18.5?8:11,visible=this.map.getBounds().pad(.08);
  const living=this.w.citizens.filter(c=>{
   const home=this.w.buildings.find(b=>b.id===c.homeId);
   if(!home||c.osmUnplaced)return false;
   return visible.contains(this.geo(c.x,c.y))||this.w.selectedId===c.id;
  });
  const activeIds=new Set(living.map(c=>c.id));
  for(const [id,marker] of this.people){if(!activeIds.has(id)){this.agentLayer.removeLayer(marker);this.people.delete(id)}}
  for(const c of living){
   const ll=this.geo(c.x,c.y),kind=c.activity==="Al lavoro"||c.activity==="A scuola"?"work":c.activity==="A fare acquisti"||c.activity==="In giro"?"out":"home";
   const initial=(c.name||"?").split(" ").map(p=>p[0]).slice(0,2).join("").toUpperCase(),selected=this.w.selectedId===c.id,size=selected?baseSize+8:baseSize,label=zoom>=18.5?initial:"";
   const html='<span class="person-dot '+kind+(selected?" selected":"")+'">'+label+'</span>';
   const icon=L.divIcon({className:"novaria-person-icon",html,iconSize:[size,size],iconAnchor:[size/2,size/2]});
   let marker=this.people.get(c.id);
   if(!marker){marker=L.marker(ll,{icon,keyboard:true,title:c.name,alt:"Abitante simulato: "+c.name});marker._novariaIconKey=kind+"-"+selected+"-"+size+"-"+label;marker.on("click",e=>{e.originalEvent?.stopPropagation?.();this.onSelect({kind:"citizen",id:c.id})});marker.addTo(this.agentLayer);this.people.set(c.id,marker)}
   else{marker.setLatLng(ll);const key=kind+"-"+selected+"-"+size+"-"+label;if(marker._novariaIconKey!==key){marker.setIcon(icon);marker._novariaIconKey=key}}
  }
 } follow(c){if(c.osmUnplaced)return;const ll=this.geo(c.x,c.y);this.map.setView(ll,Math.max(this.map.getZoom(),18),{animate:true})}
}