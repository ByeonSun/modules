import {buildBatch} from './batch.js';

const defaults = {yaw:0, pitch:0, distance:12, playing:true, speed:1, maxDpr:2};
function configure(previous, patch) {
  const state = {...previous};
  for (const key of Object.keys(defaults)) {
    if (!(key in patch)) continue;
    const value = patch[key];
    if (key === 'playing' ? typeof value !== 'boolean' : !Number.isFinite(value))
      throw new TypeError('Invalid option: '+key);
    state[key] = value;
  }
  if (state.distance <= 0 || state.maxDpr <= 0) throw new RangeError('Expected positive distance and maxDpr');
  return state;
}

export function mount(container, options = {}) {
  const doc = container.ownerDocument, win = doc.defaultView;
  const canvas = doc.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  canvas.setAttribute('aria-label',options.label ?? '3D scene');
  const gl = canvas.getContext('webgl2',{alpha:true, antialias:true});
  if (!gl) throw new Error('WEBGL2_UNAVAILABLE');
  let state = {...defaults}, batches = [], frame = null, last = null, time = 0;
  let dead = false, visible = true, drag = null, resize, intersection;
  const events = new AbortController();
  const limit = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  function invalidate() {
    if (!dead && visible && !doc.hidden && frame === null) frame = win.requestAnimationFrame(render);
  }
  function render(now) {
    frame = null;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) { last = null; return; }
    const dpr = Math.min(win.devicePixelRatio || 1,state.maxDpr,limit[0]/w,limit[1]/h);
    const width=Math.max(1,Math.round(w*dpr)), height=Math.max(1,Math.round(h*dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width=width; canvas.height=height;
    }
    gl.viewport(0,0,width,height);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (state.playing && last !== null) time += Math.min((now-last)/1000,.1)*state.speed;
    last = state.playing ? now : null;
    for (const batch of batches) batch.draw(state,width/height,time,dpr);
    if (state.playing) invalidate();
  }
  function update(patch = {}) {
    if (dead) throw new Error('RENDERER_DESTROYED');
    const next = configure(state,patch);
    if ('batches' in patch) {
      const pending = [];
      try { for (const spec of patch.batches) pending.push(buildBatch(gl,spec)); }
      catch(e) { pending.forEach(b=>b.dispose()); throw e; }
      batches.forEach(b=>b.dispose()); batches=pending;
    }
    if (next.playing !== state.playing) last=null;
    state=next;
    invalidate();
  }
  function visibility() {
    if (!visible || doc.hidden) {
      if (frame !== null) win.cancelAnimationFrame(frame);
      frame=null; last=null;
    } else invalidate();
  }
  function destroy() {
    if (dead) return;
    dead=true;
    if (frame !== null) win.cancelAnimationFrame(frame);
    events.abort(); resize?.disconnect(); intersection?.disconnect();
    gl.bindVertexArray(null); gl.useProgram(null);
    batches.forEach(b=>b.dispose()); batches=[];
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  }
  const listen = (target,type,fn,opts={}) => target.addEventListener(type,fn,{...opts,signal:events.signal});
  try {
    update(options);
    container.append(canvas);
    resize = new win.ResizeObserver(invalidate);
    resize.observe(canvas);
    if (win.IntersectionObserver) {
      intersection = new win.IntersectionObserver(([entry]) => { visible=entry.isIntersecting; visibility(); });
      intersection.observe(canvas);
    }
    listen(doc,'visibilitychange',visibility);
    listen(win,'resize',invalidate);
    listen(canvas,'webglcontextlost',() => { destroy(); options.onError?.(new Error('WEBGL_CONTEXT_LOST')); });
    if (options.controls !== false) {
      listen(canvas,'pointerdown',e=>{
        if (drag || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      });
      listen(canvas,'pointermove',e=>{
        if (e.pointerId !== drag?.id) return;
        update({yaw:state.yaw+(e.clientX-drag.x)*.01,pitch:Math.max(-1.5,Math.min(1.5,state.pitch+(e.clientY-drag.y)*.01))});
        drag.x=e.clientX; drag.y=e.clientY;
      });
      listen(canvas,'lostpointercapture',()=>{drag=null;});
      listen(canvas,'wheel',e=>{
        e.preventDefault(); update({distance:Math.max(.2,Math.min(900,state.distance*Math.exp(Math.sign(e.deltaY)*.08)))});
      },{passive:false});
    } else canvas.style.touchAction='auto';
    return {update,destroy};
  } catch(e) { destroy(); throw e; }
}

