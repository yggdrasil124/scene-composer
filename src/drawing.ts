import * as THREE from 'three';
import type { StrokeData } from './state';

/** Build editable, exportable 3D stroke geometry from the saved stroke samples. */
export function createStrokeObject(data:StrokeData):THREE.Object3D {
  const points=data.points.map(p=>new THREE.Vector3(p[0],p[1],p[2]));
  if(points.length===1)points.push(points[0].clone().add(new THREE.Vector3(.001,0,0)));
  const curve=new THREE.CatmullRomCurve3(points),segments=Math.min(1800,Math.max(8,points.length*2)),radial=6,frames=curve.computeFrenetFrames(segments,false),positions:number[]=[],indices:number[]=[];
  for(let i=0;i<=segments;i++){
    const t=i/segments,c=curve.getPointAt(t),nSamples=data.pressure?.length??1,idx=Math.max(0,Math.min(nSamples-1,Math.round(t*Math.max(0,nSamples-1)))),pressure=data.pressure?.[idx]??.7,r=data.width/2*(.25+.75*pressure);
    for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,n=frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a));positions.push(c.x+n.x*r,c.y+n.y*r,c.z+n.z*r);if(i<segments&&j<radial){const p=i*(radial+1)+j,q=p+radial+1;indices.push(p,q,p+1,q,q+1,p+1)}}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const tube=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:data.color,roughness:.8,transparent:data.opacity<1,opacity:data.opacity,depthWrite:data.opacity>=1}));tube.castShadow=false;tube.receiveShadow=false;
  if(!data.fill||!data.planeRotation){tube.userData.stroke=data;tube.userData.layerId=data.layerId;return tube}
  const rotation=new THREE.Quaternion().fromArray(data.planeRotation as [number,number,number,number]),origin=points[0],shape=new THREE.Shape();
  const u=new THREE.Vector3(1,0,0).applyQuaternion(rotation),v=new THREE.Vector3(0,1,0).applyQuaternion(rotation);
  points.forEach((p,i)=>{const d=p.clone().sub(origin),x=d.dot(u),y=d.dot(v);i===0?shape.moveTo(x,y):shape.lineTo(x,y)});shape.closePath();
  const fill=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshStandardMaterial({color:data.color,side:THREE.DoubleSide,transparent:true,opacity:data.opacity*.18,depthWrite:false,roughness:1}));fill.position.copy(origin);fill.quaternion.copy(rotation);fill.castShadow=false;fill.receiveShadow=false;
  const group=new THREE.Group();group.add(tube,fill);group.userData.stroke=data;group.userData.layerId=data.layerId;return group;
}

export function smoothStrokePoint(point:THREE.Vector3,previous:THREE.Vector3|undefined,amount:number){return previous?point.lerp(previous,THREE.MathUtils.clamp(amount,0,.85)):point}
