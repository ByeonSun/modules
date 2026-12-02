export const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 instance;
uniform vec4 camera; // yaw, pitch, distance, aspect
uniform float time, pointSize;
out float shade;
void main() {
  vec3 p = position * instance.w + instance.xyz;
  float a = camera.x, b = camera.y;
  vec3 q = vec3(cos(a)*p.x+sin(a)*p.z,p.y,-sin(a)*p.x+cos(a)*p.z);
  float d = camera.z - (sin(b)*q.y+cos(b)*q.z);
  gl_Position = vec4(1.8*q.x/camera.w,1.8*(cos(b)*q.y-sin(b)*q.z),
                     1.0002*d-0.20002,d);
  gl_PointSize = pointSize;
  shade = .7+.3*sin(instance.x+position.y+time);
}`;
export const fragment = `#version 300 es
precision mediump float;
uniform vec3 color;
in float shade;
out vec4 pixel;
void main(){pixel=vec4(color*shade,1.);}
`;

export function buildBatch(gl, spec) {
  const {positions, instances, mode = 'triangles', color = [0.3,0.8,1], pointSize = 2} = spec;
  for (const [data,stride] of [[positions,3],[instances,4]]) {
    if (!(data instanceof Float32Array) || data.length % stride || !data.every(Number.isFinite))
      throw new TypeError('Invalid packed vertex or instance data');
  }
  if (!['points','triangles'].includes(mode) || color.length !== 3 ||
      !Array.from(color).every(Number.isFinite) || !Number.isFinite(pointSize) || pointSize <= 0)
    throw new TypeError('Invalid batch style');
  const buffers = [], shaders = [];
  const program = gl.createProgram(), vao = gl.createVertexArray();
  const dispose = () => {
    buffers.forEach(b => gl.deleteBuffer(b));
    gl.deleteVertexArray(vao);
    gl.deleteProgram(program);
  };
  try {
    if (!program || !vao) throw new Error('GPU allocation failed');
    for (const [kind,src] of [[gl.VERTEX_SHADER,spec.vertex ?? vertex],[gl.FRAGMENT_SHADER,spec.fragment ?? fragment]]) {
      const shader = gl.createShader(kind);
      if (!shader) throw new Error('Shader allocation failed');
      shaders.push(shader);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.bindVertexArray(vao);
    for (const [i,data,size] of [[0,positions,3],[1,instances,4]]) {
      const buf = gl.createBuffer();
      if (!buf) throw new Error('Buffer allocation failed');
      buffers.push(buf);
      gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,0,0);
      gl.vertexAttribDivisor(i,i);
    }
    const error = gl.getError();
    if (error !== gl.NO_ERROR) throw new Error('WebGL upload failed: '+error);
    const loc = name => gl.getUniformLocation(program,name);
    const cameraLoc=loc('camera'), timeLoc=loc('time'), colorLoc=loc('color'), sizeLoc=loc('pointSize');
    const primitive = mode === 'points' ? gl.POINTS : gl.TRIANGLES;
    const vertices=positions.length/3, count=instances.length/4;
    return {dispose,draw(state,aspect,time,dpr) {
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform4f(cameraLoc,state.yaw,state.pitch,state.distance,aspect);
      gl.uniform1f(timeLoc,time);
      gl.uniform1f(sizeLoc,pointSize*dpr);
      gl.uniform3fv(colorLoc,color);
      gl.drawArraysInstanced(primitive,0,vertices,count);
    }};
  } catch(e) { dispose(); throw e; }
  finally {
    shaders.forEach(s => {  gl.deleteShader(s); });
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
  }
}

