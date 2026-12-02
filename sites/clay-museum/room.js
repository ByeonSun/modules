// World coordinates in metres. The floor spans x=-7..7, z=-8..8.
const vertex=`#version 300 es
layout(location=0) in vec3 position;
uniform vec4 camera;
out vec3 p;
void main(){
 p=position;
 vec3 v=p-vec3(camera.y,1.65,camera.z-12.);
 float a=camera.x, x=cos(a)*v.x+sin(a)*v.z, depth=sin(a)*v.x-cos(a)*v.z;
 gl_Position=vec4(1.45*x/camera.w,1.45*v.y,1.002*depth-.10,depth);
}`;
function shader(material){return `#version 300 es
precision highp float;
in vec3 p; uniform vec3 color; out vec4 pixel;
void main(){
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 float lamp=.75+.20*cos(p.x*.8)*cos(p.z*.55);
 vec3 c=color*(.64+.36*abs(dot(n,normalize(vec3(-.35,.8,.55)))))*lamp;
 ${material}
 pixel=vec4(c,1.);
}`;}
const floor=`vec2 grid=abs(fract(p.xz/1.6+.5)-.5)/max(fwidth(p.xz/1.6),vec2(.001));
 c*=mix(.85,1.,clamp(min(grid.x,grid.y),0.,1.));
 c*=1.-.30*exp(-.45*dot(p.xz,p.xz));
 c+=vec3(.12,.09,.055)*smoothstep(.7,.88,sin(.84*p.x+.51*p.z))*smoothstep(-3.,5.,p.z);`;
function box(cx,cy,cz,w,h,d){
 const out=[], corners=[];
 for(let i=0;i<8;i++) corners.push([cx+((i&1)?w:-w)/2,cy+((i&2)?h:-h)/2,cz+((i&4)?d:-d)/2]);
 for(const [a,b,c,e] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])
 for(const i of [a,b,c,a,c,e])out.push(...corners[i]);return out;
}
function sculpture(){
 const out=[];
 function point(t,u){const a=t*Math.PI*2,b=u*Math.PI*2;
 const r=.76+.19*Math.cos(3*a),z=.39*Math.sin(3*a);
 return [(r+.13*Math.cos(b))*Math.cos(2*a),2.12+(r+.13*Math.cos(b))*Math.sin(2*a),z+.13*Math.sin(b)];}
 for(let i=0;i<160;i++)for(let j=0;j<14;j++){
 const a=point(i/160,j/14),b=point((i+1)/160,j/14),c=point((i+1)/160,(j+1)/14),d=point(i/160,(j+1)/14);out.push(...a,...b,...c,...a,...c,...d);}
 return out;
}
export function gallery(){
 const batches=[];
 function add(vertices,color,material=''){batches.push({positions:new Float32Array(vertices),instances:new Float32Array([0,0,0,1]),vertex,fragment:shader(material),color});}
 add(box(0,-.1,0,14,.2,16),[.78,.70,.60],floor);
 add([...box(0,2.8,-8,14,5.6,.18),...box(0,2.8,8,14,5.6,.18),...box(-7,2.8,0,.18,5.6,16),...box(7,2.8,0,.18,5.6,16)],[.94,.89,.79]);
 add(box(0,5.62,0,14,.15,16),[.83,.81,.74]);
 const beams=[],lights=[];
 for(let z=-7;z<8;z+=2){beams.push(...box(0,5.44,z,14,.20,.12));lights.push(...box(0,5.50,z+.65,8,.08,.62));}
 add(beams,[.36,.30,.23]);add(lights,[1,1,1],'c=vec3(1.,.96,.84);');
 add(box(0,.56,0,1.72,1.12,1.63),[.76,.71,.60]);
 add(sculpture(),[.79,.46,.20],'c+=vec3(.24,.17,.09)*pow(abs(dot(n,normalize(vec3(.4,.3,.8)))),9.);');
 add([...box(3.6,.46,3.2,2.8,.17,.8),...box(2.6,.2,3.2,.17,.4,.7),...box(4.6,.2,3.2,.17,.4,.7)],[.36,.21,.12]);
 // Triptych on the north wall with independent compositions.
 for(let i=-1;i<=1;i++){
 const x=i*3.75;add(box(x,2.39,-7.76,3.22,2.72,.16),[.28,.20,.13]);
 add(box(x,2.39,-7.64,3.08,2.58,.055),[1,1,1],`vec2 uv=vec2((p.x-${x.toFixed(2)})/3.08+.5,(p.y-1.10)/2.58);
 float k=${(i+1).toFixed(1)}; c=vec3(.86,.76,.57);
 if(length((uv-vec2(.3+.16*k,.66))*vec2(1.,.85))<.22)c=vec3(.67,.27,.15);
 if(uv.y<.38+.16*sin(6.*uv.x+k))c=vec3(.30,.39,.32);
 if(uv.y<.17+.12*cos(5.*uv.x+k))c=vec3(.15,.23,.22);
 c+=.016*sin(uv.y*680.);` .replace('--','+'));}
 for(const side of [-1,1]){
 add(box(side*6.83,2.1,-1,.20,2.4,4.4),[.31,.23,.15]);
 add(box(side*6.69,2.1,-1,.08,2.25,4.23),[1,1,1],side<0?
 'vec2 uv=vec2(p.z+1.,p.y-2.1); c=mix(vec3(.12,.25,.29),vec3(.76,.56,.36),smoothstep(.04,.12,abs(sin(5.*length(uv+vec2(.8,.3))))));':
 'float v=sin(p.z*3.+sin(p.y*3.));c=mix(vec3(.58,.22,.12),vec3(.91,.75,.54),smoothstep(-.05,.05,v));');}
 return batches;
}
