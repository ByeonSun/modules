import {mount} from '../src/core.js';
const view=document.querySelector('#view'), play=document.querySelector('#play');
const reset=document.querySelector('#reset'), status=document.querySelector('#status');
function ring(count,radius,spread,scale) {
  const data=new Float32Array(count*4);
  for(let i=0;i<count;i++) {
    const angle=i*2.399963, wave=i*1.871;
    const r=radius+spread*Math.cos(wave);
    data.set([r*Math.cos(angle),spread*Math.sin(wave)+.6*Math.sin(3*angle),r*Math.sin(angle),scale],4*i);
  }
  return data;
}
const tetra=new Float32Array([1,1,1,-1,-1,1,-1,1,-1, 1,1,1,1,-1,-1,-1,-1,1,
  1,1,1,-1,1,-1,1,-1,-1, -1,-1,1,1,-1,-1,-1,1,-1]);
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function fail(e){status.textContent='렌더링 중단 · '+e.message; play.disabled=reset.disabled=true;}
try {
  const camera={pitch:.65,distance:12,yaw:0};
  const core=mount(view,{...camera,playing,onError:fail,batches:[
    {positions:tetra,instances:ring(4096,3.3,.75,.045),color:[.32,.90,.78]},
    {positions:new Float32Array(3),instances:ring(8192,4.2,1.4,1),mode:'points',color:[1,.69,.37]}
  ]});
  const label=()=>{play.textContent=playing?'일시 정지':'재생';};
  label(); status.textContent='2 draw calls / frame';
  play.onclick=()=>{playing=!playing;core.update({playing});label();};
  reset.onclick=()=>core.update(camera);
} catch(e){fail(e);}

