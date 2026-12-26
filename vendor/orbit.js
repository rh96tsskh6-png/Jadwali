import * as T from './three.js';
import coast from './coast.js';
const rad=Math.PI/180;
function point(lon,lat,r=1){
 return new T.Vector3(Math.sin(lon*rad)*Math.cos(lat*rad),Math.sin(lat*rad),Math.cos(lon*rad)*Math.cos(lat*rad)).multiplyScalar(r)
}
export function globe(host,lat,lon,decl,hour){
 const canvas=document.createElement('canvas');const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});if(!gl)return;
 const r=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
 r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(380,380,false);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.1,12),g=new T.Group();
 cam.position.z=3.35;scene.add(g);
 const ocean=new T.Mesh(new T.SphereGeometry(1,64,48),new T.MeshPhongMaterial({color:0x1b526d,specular:0x456f99,shininess:35}));g.add(ocean);
 const lines=[];
 for(const path of coast)for(let j=1;j<path.length;j++)lines.push(point(...path[j-1],1.005),point(...path[j],1.005));
 g.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),new T.LineBasicMaterial({color:0x97ddbf})));
 const sun=new T.DirectionalLight(0xffe3bc,3.2);sun.position.copy(point((12-hour)*15,decl,4));g.add(sun,new T.AmbientLight(0x9eb7ff,.55));
 const marker=new T.Mesh(new T.SphereGeometry(.028,16,12),new T.MeshBasicMaterial({color:0xffc346}));marker.position.copy(point(lon,lat,1.02));g.add(marker);
 g.rotation.order='XYZ';g.rotation.y=-lon*rad;g.rotation.x=lat*rad;
 const draw=()=>r.render(scene,cam);draw();
 canvas.style.cssText='display:block;width:100%;max-width:400px;aspect-ratio:1;margin:auto;touch-action:none;cursor:grab';canvas.tabIndex=0;canvas.setAttribute('aria-label','الأرض · اسحب أو استخدم مفاتيح الاتجاه');
 function move(x,y){g.rotation.y+=x;g.rotation.x=Math.max(-1.5,Math.min(1.5,g.rotation.x+y));draw()}
 let last;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e};
 canvas.onpointermove=e=>{if(!last||!canvas.hasPointerCapture(e.pointerId))return;move((e.clientX-last.clientX)*.01,(e.clientY-last.clientY)*.01);last=e};
 canvas.onlostpointercapture=()=>last=null;
 canvas.onkeydown=e=>{const v={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];if(v){e.preventDefault();move(...v)}};
 host.replaceChildren(canvas);host.className='planet';host.nextSibling.textContent='اسحب لتدوير الأرض. النقطة الذهبية لموقع الرصد. الإضاءة تقريبية حسب الساعة المحددة. السواحل من Natural Earth.';
 return ()=>{scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});r.dispose();r.forceContextLoss()}
}
