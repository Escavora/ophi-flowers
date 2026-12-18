/** WebGL2 renderer: shaders and the draw call. The z-buffer, lighting and assembly animation all run on the GPU. */
import { state } from './state.js';
import { LIGHT, PERSP, SPACING } from './config.js';
import { clamp, smooth } from './math.js';
import { INTRO_END } from './butterfly.js';

// Shared by both programs: world -> camera -> clip space.
const PROJECT = `
uniform mat3 uR; uniform vec3 uTarget; uniform float uS; uniform vec2 uHalf; uniform float uPersp;
vec4 project(vec3 pos, out vec3 pc) {
  pc = uR * (pos - uTarget);
  float f = uPersp / (uPersp - pc.z);
  return vec4(uS * pc.x * f / uHalf.x, uS * pc.y * f / uHalf.y, -pc.z / 14.0, 1.0);
}`;

const VS_BOUQUET = `#version 300 es
precision highp float;
layout(location=0) in vec3 aFinal;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec3 aCol;
layout(location=3) in vec2 aMat;      // gloss, glitter phase
layout(location=4) in vec3 aStart;
layout(location=5) in vec3 aBulge;
layout(location=6) in vec2 aLife;     // birth time, flight time
uniform float uTime; uniform float uClock; uniform float uPoint; uniform vec3 uLight;
${PROJECT}
out vec3 vCol;
void main() {
  if (uTime <= aLife.x) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vCol = vec3(0.0); return; }
  float p = clamp((uTime - aLife.x) / aLife.y, 0.0, 1.0);
  float e = 1.0 - pow(1.0 - p, 3.0);
  vec3 pos = aFinal + (aStart - aFinal) * (1.0 - e) + aBulge * (4.0 * e * (1.0 - e));
  vec3 pc;
  gl_Position = project(pos, pc);
  gl_PointSize = uPoint;
  vec3 n = uR * aNrm;
  if (n.z < 0.0) n = -n;                                   // two-sided lighting
  float h = 0.5 + 0.5 * dot(n, uLight);
  vec3 col = aCol * (0.34 + 1.10 * h * h);
  vec3 H = normalize(uLight + vec3(0.0, 0.0, 1.0));
  col += pow(clamp(dot(n, H), 0.0, 1.0), 28.0) * aMat.x * 0.7;
  if (aMat.y >= 0.0 && sin(7.0 * uClock + aMat.y * 97.0) > 0.93) col = col * 0.25 + 0.75;   // glitter
  col = mix(col, vec3(1.0), pow(max(1.0 - e, 0.0), 0.7) * 0.85);                                // dust is white
  vCol = col;
}`;

const VS_BUTTERFLY = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aCol;
uniform float uPoint; uniform float uBias;   // uBias pulls the butterfly in front of the dust it emits
${PROJECT}
out vec3 vCol;
void main() { vec3 pc; gl_Position = project(aPos, pc); gl_Position.z = -(pc.z + uBias) / 14.0; gl_PointSize = uPoint; vCol = aCol; }`;

const FS = `#version 300 es
precision mediump float;
in vec3 vCol; out vec4 o;
void main() { o = vec4(vCol, 1.0); }`;

/** Returns null when WebGL2 is unavailable. Throws if a shader fails to compile. */
export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  function makeProgram(vs, fs) {
    const compile = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  const progB = makeProgram(VS_BOUQUET, FS), progF = makeProgram(VS_BUTTERFLY, FS);
  const maxPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
  let vaoB = null, bufB = null, vaoF, bufF;

  return {
    /** Allocate the (per-frame) butterfly buffer. Call once. */
    init(butterfly) {
      vaoF = gl.createVertexArray(); gl.bindVertexArray(vaoF);
      bufF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufF);
      gl.bufferData(gl.ARRAY_BUFFER, butterfly.data.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.bindVertexArray(null);
    },

    /** Send a bouquet's points to the GPU, freeing the previous bouquet's buffers. */
    setScene(scene) {
      if (vaoB) { gl.deleteVertexArray(vaoB); gl.deleteBuffer(bufB); }
      vaoB = gl.createVertexArray(); gl.bindVertexArray(vaoB);
      bufB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufB);
      gl.bufferData(gl.ARRAY_BUFFER, scene.buf, gl.STATIC_DRAW);
      const stride = scene.STRIDE * 4;                  // [location, floats, offset in floats]
      for (const [loc, n, off] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9], [4, 3, 11], [5, 3, 14], [6, 2, 17]]) {
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off * 4);
      }
      gl.bindVertexArray(null);
    },

    draw({ R, S, target, tAsm, now }) {
      const { W, H, scene, butterfly } = state;
      const point = clamp(Math.ceil(SPACING * S * 1.15), 1, Math.min(8, maxPoint));     // point size in cells
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
      const Rflat = new Float32Array([R[0][0], R[0][1], R[0][2], R[1][0], R[1][1], R[1][2], R[2][0], R[2][1], R[2][2]]);
      const common = u => {
        gl.uniformMatrix3fv(u.uR, true, Rflat); gl.uniform3fv(u.uTarget, target); gl.uniform1f(u.uS, S);
        gl.uniform2f(u.uHalf, W / 2, H / 2); gl.uniform1f(u.uPersp, PERSP); gl.uniform1f(u.uPoint, point);
      };

      gl.useProgram(progB.p); common(progB.u);
      gl.uniform1f(progB.u.uTime, tAsm); gl.uniform1f(progB.u.uClock, now); gl.uniform3fv(progB.u.uLight, LIGHT);
      gl.bindVertexArray(vaoB); gl.drawArrays(gl.POINTS, 0, scene.N);

      gl.useProgram(progF.p); common(progF.u);
      gl.uniform1f(progF.u.uBias, 1.6 * (1 - smooth(INTRO_END, INTRO_END + 1.2, tAsm)));
      gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, bufF);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, butterfly.fill(R)); gl.drawArrays(gl.POINTS, 0, butterfly.count);
    },
  };
}
