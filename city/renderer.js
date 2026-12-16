import {selectAt} from "./engine.js";
const CENTER=[45.605345,9.628872];
// Bounds di lavoro: inquadratura del territorio urbano di Verdello, non confine catastale.
const BOUNDS={south:45.5940,north:45.6170,west:9.6120,east:9.6460};
export class CityRenderer{
 constructor(container,world,onSelect){
  if(!window.L)throw new Error("Leaflet non è stato caricato");
  this.w=world;this.onSelect=onSelect;this.people=new Map();this.places=new Map();
  this.map=L.map(container,{zoomControl:false,preferCanvas:true, minZoom:13,maxZoom:19,zoomSnap:.25}).setView(CENTER,15);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(this.map);
  L.control.zoom({position:"bottomright"}).addTo(this.map);
  this.layer=L.layerGroup().addTo(this.map);
  this.map.on("click",()=>this.onSelect(null));
  this.map.whenReady(()=>{this.map.invalidateSize();this.draw()});
  setTimeout(()=>this.map.invalidateSize(),250);
 }
 geo(x,y){return [BOUNDS.north-(y/900)*(BOUNDS.north-BOUNDS.south),BOUNDS.west+(x/1200)*(BOUNDS.east-BOUNDS.west)]}
 draw(){
  if(!this.map)return;
  for(const b of this.w.buildings){
   let m=this.places.get(b.id),ll=this.geo(b.x,b.y);
   const colors={casa:"#c17b4c",negozio:"#d66b32",ufficio:"#426b9b",fabbrica:"#59615d",servizio:"#8066a3",scuola:"#c39c2e",municipio:"#a34e49",bar:"#9c6845",parco:"#39834d"};
   if(!m){m=L.circleMarker(ll,{radius:b.type==="municipio"?8:5,color:"#fff",weight:1.2,fillColor:colors[b.type]||"#888",fillOpacity:.95}).addTo(this.layer);m.on("click",e=>{L.DomEvent.stopPropagation(e);this.onSelect({kind:"building",id:b.id})});m.bindTooltip(b.name,{direction:"top",offset:[0,-5]});this.places.set(b.id,m)}else m.setLatLng(ll);
  }
  for(const p of this.w.citizens){
   let m=this.people.get(p.id),ll=this.geo(p.x,p.y),color=p.activity==="Al lavoro"?"#2563a6":p.activity==="A fare acquisti"?"#d46a31":p.activity==="In giro"?"#18816b":"#29352d";
   if(!m){m=L.circleMarker(ll,{radius:4,color:"#fff",weight:1,fillColor:color,fillOpacity:1}).addTo(this.layer);m.on("click",e=>{L.DomEvent.stopPropagation(e);this.onSelect({kind:"citizen",id:p.id})});this.people.set(p.id,m)}else m.setLatLng(ll).setStyle({fillColor:color});
   m.setRadius(this.w.selectedId===p.id?7:4);
  }
 }
 follow(c){this.map.setView(this.geo(c.x,c.y),Math.max(this.map.getZoom(),17),{animate:true})}
}