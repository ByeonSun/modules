import {mount} from '../../packages/3d-render-core/src/core.js';
import {gallery} from './room.js';
const stops=[
 ['청동의 매듭','한 가닥의 청동이 세 번 굽으며 만나는 조각입니다. 받침대 주위를 걸으면 고리 사이의 빈 공간이 달라집니다.',0,2.7,0,0,0],
 ['산의 세 장면','북쪽 벽의 세 패널입니다. 흙빛 원과 두 겹의 능선이 각 화면에서 조금씩 이동합니다.',0,-4.7,0,0,-7.7],
 ['나이테','서쪽 벽의 동심원이 여러 층의 시간처럼 퍼져 나갑니다.',-4.2,-1,-Math.PI/2,-6.7,-1],
 ['적색 파동','동쪽 벽의 적갈색 띠가 높이에 따라 휘어집니다. 반대편 작품의 닫힌 곡선과 비교해 보세요.',4.2,-1,Math.PI/2,6.7,-1]
];
const $=id=>document.getElementById(id),room=$('room'),view=$('view'),keys=new Set();
let x=-2.8,z=6.1,yaw=.33,core=null,frame=null,last=0,selected;
function info(i){
 if(selected===i)return;selected=i;
 const h=document.createElement('h2'),p=document.createElement('p');
 h.textContent=i<0?'제1전시실':stops[i][0];p.textContent=i<0?'중앙의 청동 조각을 지나 세 벽면의 회화를 자유롭게 관람하세요.':stops[i][1];
 $('label').replaceChildren(h,p);
 [...$('stops').children].forEach((b,j)=>b.setAttribute('aria-current',String(j===i)));
}
function draw(){
 core?.update({yaw,pitch:x,distance:z+12});
 const near=stops.findIndex(s=>Math.hypot(x-s[5],z-s[6])<3.4);info(near);
}
stops.forEach(([name,,px,pz,a],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{x=px;z=pz;yaw=a;draw();info(i);room.focus({preventScroll:true});};$('stops').append(b);});
function fail(){core=null;$('hint').textContent='WebGL 2를 사용할 수 없습니다. 작품 목록에서 해설을 읽어 보세요.';}
try{core=mount(view,{controls:false,playing:false,batches:gallery(),onError:fail,label:'걸어서 관람하는 토림 미술관 전시실'});}catch{fail();}
draw();
function allowed(a,b){return Math.abs(a)<6.4 && Math.abs(b)<7.3 &&
 !(Math.abs(a)<1.15&&Math.abs(b)<1.13) && !(Math.abs(a-3.6)<1.65&&Math.abs(b-3.2)<.67);}
function step(now){
 frame=null;if(!keys.size)return;
 const speed=Math.min((now-last)/1000,.05)*3;last=now;
 const forward=Number(keys.has('w'))-Number(keys.has('s')),side=Number(keys.has('d'))-Number(keys.has('a'));
 const len=Math.max(1,Math.hypot(forward,side));
 const nx=x+speed*(forward*Math.sin(yaw)+side*Math.cos(yaw))/len;
 const nz=z+speed*(-forward*Math.cos(yaw)+side*Math.sin(yaw))/len;
 if(allowed(nx,z))x=nx;if(allowed(x,nz))z=nz;draw();frame=requestAnimationFrame(step);
}
function start(k){keys.add(k);if(frame===null){last=performance.now();frame=requestAnimationFrame(step);}}
const map={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',w:'w',s:'s',a:'a',d:'d'};
window.addEventListener('keydown',e=>{const k=map[e.key.toLowerCase()];if(k&&!document.querySelector('dialog').open&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();start(k);}});
window.addEventListener('keyup',e=>keys.delete(map[e.key.toLowerCase()]));
window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);start(b.dataset.key);};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
let drag=null;view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag=e.clientX;};
view.onpointermove=e=>{if(drag!==null){yaw-=(e.clientX-drag)*.005;drag=e.clientX;draw();}};
view.onlostpointercapture=()=>drag=null;
const guide=document.querySelector('dialog');$('guide').onclick=()=>{keys.clear();guide.showModal();};guide.querySelector('button').onclick=()=>guide.close();
window.addEventListener('pagehide',e=>{keys.clear();if(!e.persisted){if(frame!==null)cancelAnimationFrame(frame);core?.destroy();}});

