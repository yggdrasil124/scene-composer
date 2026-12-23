import * as THREE from 'three';

export type Asset = { id:string; name:string; filename:string; object:THREE.Object3D };
export type LightState = { color:string; intensity:number; azimuth:number; elevation:number; ambient:number; exposure:number; ground:boolean };
export type StrokeData = { points:number[][]; color:string; width:number; opacity:number; pressure?:number[]; layerId?:string; frame?:number; engine?:'standard'|'ink'|'pencil'|'marker'|'airbrush'; fill?:boolean; planeRotation?:number[] };
export type Snapshot = { id:string; name:string; filename:string; position:number[]; rotation:number[]; scale:number[]; visible:boolean; stroke?:StrokeData };
export type PaintLayer = { id:string; name:string; visible:boolean; opacity:number; locked:boolean; blend:'normal'|'multiply'|'screen' };
export type SceneDoc = { version:1; assets:Snapshot[]; paintLayers?:PaintLayer[]; light:LightState; camera:{position:number[];target:number[]}; timeline?:{frames:number;fps:number} };
type Command = { undo:()=>void; redo:()=>void };
export class SceneState {
  readonly scene=new THREE.Scene(); readonly assets:Asset[]=[]; selected:Asset|null=null;
  readonly paintLayers:{settings:PaintLayer;group:THREE.Group}[]=[]; activePaintLayer='';
  readonly light=new THREE.DirectionalLight('#fff',3); readonly ambient=new THREE.AmbientLight('#fff',.7);
  settings:LightState={color:'#fff8ea',intensity:3,azimuth:35,elevation:48,ambient:.7,exposure:1,ground:true};
  readonly ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.22}));
  private history:Command[]=[]; private cursor=0; onChange:()=>void=()=>{};
  constructor(){this.scene.background=new THREE.Color('#d8dad5');this.scene.add(this.light,this.ambient);this.light.castShadow=true;this.light.shadow.mapSize.set(1024,1024);this.light.shadow.camera.left=-20;this.light.shadow.camera.right=20;this.light.shadow.camera.top=20;this.light.shadow.camera.bottom=-20;this.ground.rotation.x=-Math.PI/2;this.ground.position.y=-.015;this.ground.receiveShadow=true;this.scene.add(this.ground);this.updateLight();this.addPaintLayer('Sketch 1');}
  addPaintLayer(name=`Sketch ${this.paintLayers.length+1}`,id:string=crypto.randomUUID()){const settings:PaintLayer={id,name,visible:true,opacity:1,locked:false,blend:'normal'},group=new THREE.Group();group.name=name;group.userData.paintLayer=settings.id;this.scene.add(group);this.paintLayers.push({settings,group});this.activePaintLayer=settings.id;this.onChange();return settings;}
  layer(id=this.activePaintLayer){return this.paintLayers.find(l=>l.settings.id===id)}
  applyPaintLayer(layer=this.layer()){if(!layer)return;layer.group.visible=layer.settings.visible;layer.group.traverse(o=>{const m=(o as THREE.Mesh).material;if(!m)return;for(const mat of Array.isArray(m)?m:[m]){const base=Number(mat.userData.baseOpacity??mat.opacity);mat.userData.baseOpacity=base;mat.opacity=base*layer.settings.opacity;mat.transparent=mat.opacity<1||base<1;mat.blending=layer.settings.blend==='multiply'?THREE.MultiplyBlending:layer.settings.blend==='screen'?THREE.AdditiveBlending:THREE.NormalBlending;mat.needsUpdate=true}});}
  private record(c:Command){this.history.splice(this.cursor);this.history.push(c);this.cursor++;}
  add(a:Asset){this.addMany([a]);}
  addMany(items:Asset[]){if(!items.length)return;const index=this.assets.length;const attach=(a:Asset)=>{const layer=a.object.userData.layerId?this.layer(a.object.userData.layerId):null;(layer?.group??this.scene).add(a.object);if(layer)this.applyPaintLayer(layer)};items.forEach(a=>{this.assets.push(a);attach(a)});this.select(items[items.length-1]);this.record({undo:()=>{items.forEach(a=>{a.object.parent?.remove(a.object);const i=this.assets.indexOf(a);if(i>=0)this.assets.splice(i,1)});this.select(null)},redo:()=>{this.assets.splice(Math.min(index,this.assets.length),0,...items);items.forEach(attach);this.select(items[items.length-1])}});this.onChange();}
  remove(a=this.selected){if(!a)return;const i=this.assets.indexOf(a);if(i<0)return;const parent=a.object.parent;parent?.remove(a.object);this.assets.splice(i,1);this.select(null);this.record({undo:()=>{this.assets.splice(i,0,a);(parent??this.scene).add(a.object);this.select(a)},redo:()=>{a.object.parent?.remove(a.object);this.assets.splice(this.assets.indexOf(a),1);this.select(null)}});this.onChange();}
  select(a:Asset|null){this.selected=a;this.onChange();}
  rename(a:Asset,name:string){const old=a.name;if(!name.trim()||old===name)return;a.name=name.trim();this.record({undo:()=>{a.name=old;this.onChange()},redo:()=>{a.name=name.trim();this.onChange()}});this.onChange();}
  commitTransform(a:Asset,before:THREE.Object3D){const prev={p:before.position.clone(),r:before.rotation.clone(),s:before.scale.clone()},next={p:a.object.position.clone(),r:a.object.rotation.clone(),s:a.object.scale.clone()};this.record({undo:()=>{a.object.position.copy(prev.p);a.object.rotation.copy(prev.r);a.object.scale.copy(prev.s);this.onChange()},redo:()=>{a.object.position.copy(next.p);a.object.rotation.copy(next.r);a.object.scale.copy(next.s);this.onChange()}});this.onChange();}
  undo(){if(!this.cursor)return;this.history[--this.cursor].undo();this.onChange()}
  redo(){if(this.cursor>=this.history.length)return;this.history[this.cursor++].redo();this.onChange()}
  updateLight(){const az=THREE.MathUtils.degToRad(this.settings.azimuth),el=THREE.MathUtils.degToRad(this.settings.elevation);this.light.position.set(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)).multiplyScalar(14);this.light.intensity=this.settings.intensity;this.light.color.set(this.settings.color);this.ambient.intensity=this.settings.ambient;this.ground.visible=this.settings.ground;}
  serialize(camera:THREE.PerspectiveCamera,target:THREE.Vector3):SceneDoc{return{version:1,assets:this.assets.map(a=>({id:a.id,name:a.name,filename:a.filename,position:[a.object.position.x,a.object.position.y,a.object.position.z],rotation:[a.object.rotation.x,a.object.rotation.y,a.object.rotation.z],scale:[a.object.scale.x,a.object.scale.y,a.object.scale.z],visible:a.object.visible,...(a.object.userData.stroke?{stroke:a.object.userData.stroke}: {})})),paintLayers:this.paintLayers.map(l=>({...l.settings})),light:{...this.settings},camera:{position:camera.position.toArray(),target:target.toArray()}}}
}
