// Renderer WebGL2 propio con pipeline HDR: sombreado físico (GGX) con corrección gamma,
// sombras PCF ajustadas a la cámara, luz de contorno, césped procedural, personajes con
// skinning, público instanciado, MSAA, bloom y tone mapping ACES.
import { Mat4, Vec3, lookAt, mat4, multiply, ortho, perspective } from './math';
import type { Geometry, SkinnedGeometry } from './geometry';

export const MAX_BONES = 13;

const VS_STATIC = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
uniform mat4 uModel;
uniform mat4 uViewProj;
uniform mat4 uLightVP;
out vec3 vNormal;
out vec3 vWorld;
out vec2 vUV;
out vec4 vLightPos;
flat out float vRegion;
void main(){
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vNormal = mat3(uModel) * aNormal;
  vUV = aUV;
  vRegion = -1.0;
  vLightPos = uLightVP * w;
  gl_Position = uViewProj * w;
}`;

const VS_SKIN = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
layout(location=5) in vec4 aJoints;
layout(location=6) in vec4 aWeights;
layout(location=7) in float aRegion;
uniform mat4 uBones[${MAX_BONES}];
uniform mat4 uViewProj;
uniform mat4 uLightVP;
out vec3 vNormal;
out vec3 vWorld;
out vec2 vUV;
out vec4 vLightPos;
flat out float vRegion;
void main(){
  mat4 s = uBones[int(aJoints.x)] * aWeights.x + uBones[int(aJoints.y)] * aWeights.y
         + uBones[int(aJoints.z)] * aWeights.z + uBones[int(aJoints.w)] * aWeights.w;
  vec4 w = s * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vNormal = mat3(s) * aNormal;
  vUV = aUV;
  vRegion = aRegion;
  vLightPos = uLightVP * w;
  gl_Position = uViewProj * w;
}`;

const COMMON = `
vec3 toLin(vec3 c){ return pow(max(c, vec3(0.0)), vec3(2.2)); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
`;

const LIT_FS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vNormal;
in vec3 vWorld;
in vec2 vUV;
in vec4 vLightPos;
flat in float vRegion;
out vec4 outColor;
uniform vec3 uColor;
uniform float uAlpha;
uniform sampler2D uTex;
uniform vec4 uUVRect;
uniform vec2 uUVOffset;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uSky;
uniform vec3 uGround;
uniform vec3 uEmissive;
uniform sampler2DShadow uShadow;
uniform int uUseShadow;
uniform float uShadowTexel;
uniform vec3 uFogColor;
uniform vec2 uFog;
uniform vec3 uCamPos;
uniform float uSpec;
uniform float uRough;
uniform float uRim;
uniform float uUnlit;
uniform int uMode;
uniform int uDirect;
uniform float uExposure;
uniform vec3 uRegion[7];
${COMMON}
const vec2 POISSON[8] = vec2[](vec2(-0.94, -0.40), vec2(0.94, -0.77), vec2(-0.09, -0.93), vec2(0.34, 0.29),
                               vec2(-0.91, 0.46), vec2(-0.82, 0.15), vec2(0.21, 0.92), vec2(0.68, 0.62));
float shadowAt(vec3 n){
  if (uUseShadow == 0) return 1.0;
  vec3 p = vLightPos.xyz / vLightPos.w * 0.5 + 0.5;
  if (p.x <= 0.0 || p.x >= 1.0 || p.y <= 0.0 || p.y >= 1.0 || p.z >= 1.0) return 1.0;
  float bias = 0.0006 + 0.0012 * (1.0 - max(dot(n, uLightDir), 0.0));
  float s = 0.0;
  for (int i = 0; i < 8; i++) s += texture(uShadow, vec3(p.xy + POISSON[i] * uShadowTexel * 1.7, p.z - bias));
  return s / 8.0;
}
void main(){
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec2 uv = uUVRect.xy + fract(vUV + uUVOffset) * uUVRect.zw;
  vec3 base;
  float a = uAlpha;
  int reg = int(vRegion + 0.5);
  if (vRegion < -0.5) {
    vec4 t = texture(uTex, uv);
    base = toLin(uColor) * toLin(t.rgb);
    a *= t.a;
  } else if (reg == 1) {
    base = toLin(texture(uTex, uv).rgb);
  } else {
    base = toLin(uRegion[reg]);
  }
  if (a < 0.03) discard;
  vec3 v = normalize(uCamPos - vWorld);
  float rough = uRough;
  float specK = uSpec;
  if (uMode == 1) {
    // césped: variación a gran escala, grano de las hojas y brillo del corte según la vista
    vec2 wp = vWorld.xz;
    float big = vnoise(wp * 0.18) * 0.6 + vnoise(wp * 0.7) * 0.4;
    float grain = vnoise(wp * 9.0) * 0.5 + vnoise(wp * 31.0) * 0.5;
    base *= 0.82 + 0.3 * big;
    base *= 0.86 + 0.22 * grain;
    float stripe = mod(floor((wp.x + 52.5) / 5.25), 2.0) * 2.0 - 1.0;
    base *= 1.0 + 0.13 * stripe * clamp(v.x * 1.4, -1.0, 1.0);
    // zonas gastadas (área pequeña y punto de penalti)
    float wear = 0.0;
    for (int s = -1; s <= 1; s += 2) {
      vec2 g = vec2(float(s) * 49.0, 0.0);
      vec2 d = (wp - g) / vec2(4.0, 7.0);
      wear += exp(-dot(d, d)) * 0.55;
      vec2 ps = (wp - vec2(float(s) * 41.5, 0.0)) / vec2(1.6, 1.6);
      wear += exp(-dot(ps, ps)) * 0.35;
    }
    wear *= 0.6 + 0.6 * grain;
    base = mix(base, vec3(0.16, 0.12, 0.05) * (0.7 + 0.5 * grain), clamp(wear, 0.0, 0.75));
    n = normalize(vec3((vnoise(wp * 5.0) - 0.5) * 0.25, 1.0, (vnoise(wp * 5.0 + 17.0) - 0.5) * 0.25));
    rough = 0.85;
    specK = 0.35;
  }
  float sh = shadowAt(n);
  float ndl = max(dot(n, uLightDir), 0.0);
  vec3 hemi = mix(uGround, uSky, n.y * 0.5 + 0.5);
  vec3 h = normalize(uLightDir + v);
  float nh = max(dot(n, h), 0.0);
  float nv = max(dot(n, v), 0.001);
  float r4 = rough * rough * rough * rough;
  float dd = nh * nh * (r4 - 1.0) + 1.0;
  float D = r4 / (3.14159 * dd * dd);
  float F = 0.04 + 0.96 * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float G = (ndl / (ndl * (1.0 - k) + k)) * (nv / (nv * (1.0 - k) + k));
  float spec = D * F * G / (4.0 * nv * max(ndl, 0.001) + 0.0001);
  vec3 col = base * (hemi + uLightColor * ndl * sh) + uLightColor * spec * ndl * sh * specK;
  col += uRim * pow(1.0 - nv, 3.0) * (hemi * 0.7 + uLightColor * 0.35) * (0.35 + 0.65 * sh);
  col = mix(col, base, uUnlit) + uEmissive;
  float dist = length(uCamPos - vWorld);
  float f = clamp((dist - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
  col = mix(col, uFogColor, f * f);
  if (uDirect == 1) col = pow(aces(col * uExposure), vec3(1.0 / 2.2));
  outColor = vec4(col, a);
}`;

const SHADOW_VS = `#version 300 es
layout(location=0) in vec3 aPos;
uniform mat4 uModel;
uniform mat4 uLightVP;
void main(){ gl_Position = uLightVP * uModel * vec4(aPos, 1.0); }`;
const SHADOW_SKIN_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=5) in vec4 aJoints;
layout(location=6) in vec4 aWeights;
uniform mat4 uBones[${MAX_BONES}];
uniform mat4 uLightVP;
void main(){
  mat4 s = uBones[int(aJoints.x)] * aWeights.x + uBones[int(aJoints.y)] * aWeights.y
         + uBones[int(aJoints.z)] * aWeights.z + uBones[int(aJoints.w)] * aWeights.w;
  gl_Position = uLightVP * s * vec4(aPos, 1.0);
}`;
const SHADOW_FS = `#version 300 es
precision mediump float;
out vec4 o;
void main(){ o = vec4(1.0); }`;

const FULL_VS = `#version 300 es
out vec2 vUV;
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUV = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const SKY_VS = `#version 300 es
out vec2 vP;
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vP = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.9999, 1.0);
}`;
const SKY_FS = `#version 300 es
precision highp float;
in vec2 vP;
out vec4 o;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform float uStars;
uniform int uDirect;
uniform float uExposure;
${COMMON}
void main(){
  float t = clamp(vP.y, 0.0, 1.0);
  vec3 c = mix(uHorizon, uTop, pow(t, 0.6));
  vec2 g = floor(gl_FragCoord.xy / 2.0);
  float s = step(0.9975, hash12(g)) * uStars * t * 1.5;
  c += s;
  if (uDirect == 1) c = pow(aces(c * uExposure), vec3(1.0 / 2.2));
  o = vec4(c, 1.0);
}`;

const CROWD_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=2) in vec2 aUV;
layout(location=3) in vec4 aOffset;
layout(location=4) in vec3 aColor;
uniform mat4 uViewProj;
uniform float uTime;
uniform float uExcite;
uniform vec3 uCamRight;
out vec2 vUV;
out vec3 vColor;
out vec3 vWorld;
flat out float vSkin;
void main(){
  float ph = aOffset.w;
  float sc = 0.92 + fract(ph * 3.7) * 0.22;
  float wave = sin(uTime * (4.0 + fract(ph * 7.0) * 3.0) + ph * 6.28);
  float up = step(0.35, fract(ph * 13.0)) * smoothstep(0.25, 0.6, uExcite);
  float jump = max(0.0, wave) * (0.02 + uExcite * 0.32) * (0.4 + up);
  vec3 p = aOffset.xyz + uCamRight * aPos.x * 0.66 * sc + vec3(0.0, aPos.y * 1.12 * sc + jump, 0.0);
  float variant = floor(fract(ph * 5.31) * 4.0);
  float frame = up > 0.5 ? 1.0 : 0.0;
  vUV = (aUV + vec2(variant, frame)) / vec2(4.0, 2.0);
  vColor = aColor;
  vSkin = floor(fract(ph * 2.17) * 4.0);
  vWorld = p;
  gl_Position = uViewProj * vec4(p, 1.0);
}`;
const CROWD_FS = `#version 300 es
precision mediump float;
in vec2 vUV;
in vec3 vColor;
in vec3 vWorld;
flat in float vSkin;
out vec4 o;
uniform sampler2D uTex;
uniform vec3 uLightColor;
uniform vec3 uSky;
uniform vec3 uFogColor;
uniform vec2 uFog;
uniform vec3 uCamPos;
uniform int uDirect;
uniform float uExposure;
${COMMON}
void main(){
  vec4 t = texture(uTex, vUV);
  if (t.a < 0.5) discard;
  vec3 skin = vSkin < 1.0 ? vec3(0.62, 0.42, 0.3) : vSkin < 2.0 ? vec3(0.35, 0.22, 0.14) : vSkin < 3.0 ? vec3(0.78, 0.58, 0.44) : vec3(0.2, 0.12, 0.08);
  vec3 c = mix(toLin(skin), toLin(vColor), t.r) * t.g;
  c *= uSky * 0.9 + uLightColor * 0.45;
  float d = length(uCamPos - vWorld);
  float f = clamp((d - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
  c = mix(c, uFogColor, f * f);
  if (uDirect == 1) c = pow(aces(c * uExposure), vec3(1.0 / 2.2));
  o = vec4(c, 1.0);
}`;

const BRIGHT_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uThreshold;
void main(){
  vec3 c = (texture(uSrc, vUV + uTexel * vec2(-0.5, -0.5)).rgb + texture(uSrc, vUV + uTexel * vec2(0.5, -0.5)).rgb
          + texture(uSrc, vUV + uTexel * vec2(-0.5, 0.5)).rgb + texture(uSrc, vUV + uTexel * vec2(0.5, 0.5)).rgb) * 0.25;
  float br = max(c.r, max(c.g, c.b));
  float k = max(br - uThreshold, 0.0) / max(br, 1e-4);
  o = vec4(min(c * k, vec3(40.0)), 1.0);
}`;
const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uDir;
void main(){
  vec3 c = texture(uSrc, vUV).rgb * 0.227027;
  c += (texture(uSrc, vUV + uDir * 1.3846).rgb + texture(uSrc, vUV - uDir * 1.3846).rgb) * 0.316216;
  c += (texture(uSrc, vUV + uDir * 3.2308).rgb + texture(uSrc, vUV - uDir * 3.2308).rgb) * 0.070270;
  o = vec4(c, 1.0);
}`;
const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 o;
uniform sampler2D uScene;
uniform sampler2D uBloomA;
uniform sampler2D uBloomB;
uniform float uExposure;
uniform float uBloom;
uniform float uSaturation;
${COMMON}
void main(){
  vec3 c = texture(uScene, vUV).rgb;
  vec3 b = texture(uBloomA, vUV).rgb * 0.6 + texture(uBloomB, vUV).rgb * 0.9;
  c += b * uBloom;
  c = aces(c * uExposure);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSaturation);
  vec2 q = vUV - 0.5;
  c *= 1.0 - dot(q, q) * 0.55;
  c = pow(c, vec3(1.0 / 2.2));
  // ligero grano para evitar bandas
  c += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  o = vec4(c, 1.0);
}`;

export interface Mesh {
  vao: WebGLVertexArrayObject;
  count: number;
  indexType: number;
  skinned?: boolean;
}

export interface DrawOpts {
  tex?: WebGLTexture | null;
  uvRect?: [number, number, number, number];
  uvOffset?: [number, number];
  emissive?: Vec3;
  alpha?: number;
  spec?: number;
  rough?: number;
  rim?: number;
  unlit?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  transparent?: boolean;
  noCull?: boolean;
  mode?: number; // 1 = césped
  bones?: Float32Array; // para mallas con skinning
  regions?: Float32Array; // 7 colores (21 valores)
}

interface DrawItem {
  mesh: Mesh;
  model: Float32Array;
  color: Vec3;
  o: DrawOpts;
  bones: Float32Array;
  regions: Float32Array;
}

export interface Lighting {
  lightDir: Vec3; // hacia la luz
  lightColor: Vec3; // lineal
  sky: Vec3;
  ground: Vec3;
  fogColor: Vec3;
  fog: [number, number];
  skyTop: Vec3;
  skyHorizon: Vec3;
  stars: number;
  exposure?: number;
  bloom?: number;
}

interface CrowdBatch {
  vao: WebGLVertexArrayObject;
  count: number;
  tex: WebGLTexture;
}

interface Target {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
}

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Programa: ' + gl.getProgramInfoLog(p));
  return p;
}

type Uniforms = Record<string, WebGLUniformLocation | null>;
function uniforms(gl: WebGL2RenderingContext, p: WebGLProgram, names: string[]): Uniforms {
  const u: Uniforms = {};
  for (const n of names) u[n] = gl.getUniformLocation(p, n);
  return u;
}
const LIT_UNIFORMS = ['uModel', 'uViewProj', 'uLightVP', 'uBones', 'uColor', 'uAlpha', 'uTex', 'uUVRect', 'uUVOffset', 'uLightDir', 'uLightColor', 'uSky', 'uGround', 'uEmissive', 'uShadow', 'uUseShadow', 'uShadowTexel', 'uFogColor', 'uFog', 'uCamPos', 'uSpec', 'uRough', 'uRim', 'uUnlit', 'uMode', 'uDirect', 'uExposure', 'uRegion'];

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private lit: WebGLProgram;
  private litU: Uniforms;
  private skin: WebGLProgram;
  private skinU: Uniforms;
  private shadowP: WebGLProgram;
  private shadowU: Uniforms;
  private shadowSkinP: WebGLProgram;
  private shadowSkinU: Uniforms;
  private skyP: WebGLProgram;
  private skyU: Uniforms;
  private crowdP: WebGLProgram;
  private crowdU: Uniforms;
  private brightP: WebGLProgram;
  private brightU: Uniforms;
  private blurP: WebGLProgram;
  private blurU: Uniforms;
  private compP: WebGLProgram;
  private compU: Uniforms;
  private white: WebGLTexture;
  private dummyDepth: WebGLTexture;
  private shadowTex: WebGLTexture | null = null;
  private shadowFbo: WebGLFramebuffer | null = null;
  private shadowSize = 0;
  private items: DrawItem[] = [];
  private itemCount = 0;
  private crowd: CrowdBatch[] = [];
  readonly hdr: boolean;
  private msaa: { fbo: WebGLFramebuffer; color: WebGLRenderbuffer; depth: WebGLRenderbuffer; w: number; h: number } | null = null;
  private scene: Target | null = null;
  private half: Target | null = null;
  private halfB: Target | null = null;
  private quarter: Target | null = null;
  private quarterB: Target | null = null;
  private samples: number;
  readonly view = mat4();
  readonly proj = mat4();
  readonly viewProj = mat4();
  readonly lightVP = mat4();
  private tmp = mat4();
  private tmp2 = mat4();
  camPos: Vec3 = [0, 30, 40];
  camTarget: Vec3 = [0, 0, 0];
  fov = 0.6;
  lighting!: Lighting;
  time = 0;
  excite = 0;
  pixelRatio = 1;
  shadowQuality = 2; // 0 sin sombras, 1 media, 2 alta
  /** posprocesado HDR (MSAA, bloom, ACES); en calidad baja se dibuja directo */
  postFx = true;
  anisotropy: number;
  private anisoExt: EXT_texture_filter_anisotropic | null;
  drawCalls = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('Tu navegador no soporta WebGL2');
    this.gl = gl;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float');
    this.samples = this.hdr ? Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number) : 0;
    this.lit = compile(gl, VS_STATIC, LIT_FS);
    this.litU = uniforms(gl, this.lit, LIT_UNIFORMS);
    this.skin = compile(gl, VS_SKIN, LIT_FS);
    this.skinU = uniforms(gl, this.skin, LIT_UNIFORMS);
    this.shadowP = compile(gl, SHADOW_VS, SHADOW_FS);
    this.shadowU = uniforms(gl, this.shadowP, ['uModel', 'uLightVP']);
    this.shadowSkinP = compile(gl, SHADOW_SKIN_VS, SHADOW_FS);
    this.shadowSkinU = uniforms(gl, this.shadowSkinP, ['uBones', 'uLightVP']);
    this.skyP = compile(gl, SKY_VS, SKY_FS);
    this.skyU = uniforms(gl, this.skyP, ['uTop', 'uHorizon', 'uStars', 'uDirect', 'uExposure']);
    this.crowdP = compile(gl, CROWD_VS, CROWD_FS);
    this.crowdU = uniforms(gl, this.crowdP, ['uViewProj', 'uTime', 'uExcite', 'uCamRight', 'uTex', 'uLightColor', 'uSky', 'uFogColor', 'uFog', 'uCamPos', 'uDirect', 'uExposure']);
    this.brightP = compile(gl, FULL_VS, BRIGHT_FS);
    this.brightU = uniforms(gl, this.brightP, ['uSrc', 'uTexel', 'uThreshold']);
    this.blurP = compile(gl, FULL_VS, BLUR_FS);
    this.blurU = uniforms(gl, this.blurP, ['uSrc', 'uDir']);
    this.compP = compile(gl, FULL_VS, COMPOSITE_FS);
    this.compU = uniforms(gl, this.compP, ['uScene', 'uBloomA', 'uBloomB', 'uExposure', 'uBloom', 'uSaturation']);
    this.white = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.white);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    this.dummyDepth = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.dummyDepth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.anisoExt = gl.getExtension('EXT_texture_filter_anisotropic');
    this.anisotropy = this.anisoExt ? Math.min(16, gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
  }

  // ---------- Recursos ----------
  private buffer(data: Float32Array, loc: number, size: number) {
    const gl = this.gl;
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  createMesh(g: Geometry): Mesh {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    this.buffer(g.positions, 0, 3);
    this.buffer(g.normals, 1, 3);
    this.buffer(g.uvs, 2, 2);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const big = g.positions.length / 3 > 65535;
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(g.indices) : new Uint16Array(g.indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: g.indices.length, indexType: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }

  createSkinnedMesh(g: SkinnedGeometry): Mesh {
    const gl = this.gl;
    const m = this.createMesh(g);
    gl.bindVertexArray(m.vao);
    this.buffer(g.joints, 5, 4);
    this.buffer(g.weights, 6, 4);
    this.buffer(g.regions, 7, 1);
    gl.bindVertexArray(null);
    m.skinned = true;
    return m;
  }

  /** Público: billboards instanciados con un atlas de siluetas (4 variantes x 2 poses). */
  createCrowd(offsets: Float32Array, colors: Float32Array, count: number, atlas: TexImageSource) {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    this.buffer(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 0, 3);
    this.buffer(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2, 2);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    this.buffer(offsets, 3, 4);
    gl.vertexAttribDivisor(3, 1);
    this.buffer(colors, 4, 3);
    gl.vertexAttribDivisor(4, 1);
    gl.bindVertexArray(null);
    this.crowd.push({ vao, count, tex: this.createTexture(atlas) });
  }

  createTexture(src: TexImageSource, opts: { repeat?: boolean; mipmap?: boolean; nearest?: boolean } = {}): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const wrap = opts.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (opts.mipmap !== false) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (this.anisoExt) gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.anisotropy);
    } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opts.nearest ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, opts.nearest ? gl.NEAREST : gl.LINEAR);
    return t;
  }

  updateTexture(t: WebGLTexture, src: TexImageSource) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  private ensureShadow() {
    const gl = this.gl;
    const size = this.shadowQuality === 2 ? 4096 : this.shadowQuality === 1 ? 2048 : 0;
    if (size === this.shadowSize) return;
    if (this.shadowTex) gl.deleteTexture(this.shadowTex);
    if (this.shadowFbo) gl.deleteFramebuffer(this.shadowFbo);
    this.shadowTex = null;
    this.shadowFbo = null;
    this.shadowSize = size;
    if (!size) return;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.shadowTex = t;
    this.shadowFbo = f;
  }

  private makeTarget(w: number, h: number): Target {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, w, h };
  }
  private freeTarget(t: Target | null) {
    if (!t) return;
    this.gl.deleteTexture(t.tex);
    this.gl.deleteFramebuffer(t.fbo);
  }

  private ensureTargets() {
    if (!this.hdr || !this.postFx) return;
    const gl = this.gl;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (this.msaa && this.msaa.w === w && this.msaa.h === h) return;
    if (this.msaa) {
      gl.deleteFramebuffer(this.msaa.fbo);
      gl.deleteRenderbuffer(this.msaa.color);
      gl.deleteRenderbuffer(this.msaa.depth);
    }
    for (const t of [this.scene, this.half, this.halfB, this.quarter, this.quarterB]) this.freeTarget(t);
    const color = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA16F, w, h);
    const depth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.msaa = { fbo, color, depth, w, h };
    this.scene = this.makeTarget(w, h);
    const hw = Math.max(1, w >> 1);
    const hh = Math.max(1, h >> 1);
    this.half = this.makeTarget(hw, hh);
    this.halfB = this.makeTarget(hw, hh);
    this.quarter = this.makeTarget(Math.max(1, w >> 2), Math.max(1, h >> 2));
    this.quarterB = this.makeTarget(Math.max(1, w >> 2), Math.max(1, h >> 2));
  }

  // ---------- Fotograma ----------
  resize(): boolean {
    const c = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.pixelRatio;
    const w = Math.max(1, Math.round(c.clientWidth * dpr));
    const h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
      return true;
    }
    return false;
  }

  begin() {
    this.itemCount = 0;
  }

  draw(mesh: Mesh, model: Float32Array, color: Vec3, o: DrawOpts = {}) {
    let it = this.items[this.itemCount];
    if (!it) {
      it = { mesh, model: new Float32Array(16), color: [1, 1, 1], o, bones: new Float32Array(MAX_BONES * 16), regions: new Float32Array(21) };
      this.items.push(it);
    }
    it.mesh = mesh;
    it.model.set(model);
    it.color = color;
    it.o = o;
    if (o.bones) it.bones.set(o.bones);
    if (o.regions) it.regions.set(o.regions);
    this.itemCount++;
  }

  private setLitCommon(u: Uniforms, L: Lighting, direct: number) {
    const gl = this.gl;
    gl.uniformMatrix4fv(u.uViewProj, false, this.viewProj);
    gl.uniformMatrix4fv(u.uLightVP, false, this.lightVP);
    gl.uniform3fv(u.uLightDir, L.lightDir);
    gl.uniform3fv(u.uLightColor, L.lightColor);
    gl.uniform3fv(u.uSky, L.sky);
    gl.uniform3fv(u.uGround, L.ground);
    gl.uniform3fv(u.uFogColor, L.fogColor);
    gl.uniform2fv(u.uFog, L.fog);
    gl.uniform3fv(u.uCamPos, this.camPos);
    gl.uniform1i(u.uTex, 0);
    gl.uniform1i(u.uShadow, 1);
    gl.uniform1f(u.uShadowTexel, this.shadowSize ? 1 / this.shadowSize : 0);
    gl.uniform1i(u.uDirect, direct);
    gl.uniform1f(u.uExposure, L.exposure ?? 1);
  }

  private drawItem(u: Uniforms, it: DrawItem) {
    const gl = this.gl;
    const o = it.o;
    if (it.mesh.skinned) {
      gl.uniformMatrix4fv(u.uBones, false, it.bones);
      gl.uniform3fv(u.uRegion, it.regions);
    } else gl.uniformMatrix4fv(u.uModel, false, it.model);
    gl.uniform3fv(u.uColor, it.color);
    gl.uniform1f(u.uAlpha, o.alpha ?? 1);
    gl.bindTexture(gl.TEXTURE_2D, o.tex ?? this.white);
    const r = o.uvRect;
    gl.uniform4f(u.uUVRect, r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 1, r ? r[3] : 1);
    const uo = o.uvOffset;
    gl.uniform2f(u.uUVOffset, uo ? uo[0] : 0, uo ? uo[1] : 0);
    const e = o.emissive;
    gl.uniform3f(u.uEmissive, e ? e[0] : 0, e ? e[1] : 0, e ? e[2] : 0);
    gl.uniform1f(u.uSpec, o.spec ?? 0.5);
    gl.uniform1f(u.uRough, o.rough ?? 0.6);
    gl.uniform1f(u.uRim, o.rim ?? 0);
    gl.uniform1f(u.uUnlit, o.unlit ?? 0);
    gl.uniform1i(u.uMode, o.mode ?? 0);
    gl.uniform1i(u.uUseShadow, o.receiveShadow && this.shadowSize ? 1 : 0);
    if (o.noCull) gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(it.mesh.vao);
    gl.drawElements(gl.TRIANGLES, it.mesh.count, it.mesh.indexType, 0);
    if (o.noCull) gl.enable(gl.CULL_FACE);
    this.drawCalls++;
  }

  render() {
    const gl = this.gl;
    const L = this.lighting;
    this.drawCalls = 0;
    const aspect = this.canvas.width / this.canvas.height;
    perspective(this.proj, this.fov, aspect, 0.5, 900);
    lookAt(this.view, this.camPos, this.camTarget, [0, 1, 0]);
    multiply(this.viewProj, this.proj, this.view);
    this.ensureShadow();
    this.ensureTargets();
    // sombras: proyección ortográfica centrada en la zona que ve la cámara (más nitidez)
    const ld = L.lightDir;
    const ext = 46;
    const snap = (v: number) => Math.round(v / 2) * 2;
    const center: Vec3 = [snap(this.camTarget[0]), 0, snap(this.camTarget[2] * 0.6)];
    const eye: Vec3 = [center[0] + ld[0] * 150, center[1] + ld[1] * 150, center[2] + ld[2] * 150];
    lookAt(this.tmp, eye, center, Math.abs(ld[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]);
    ortho(this.tmp2, -ext, ext, -ext, ext, 20, 320);
    multiply(this.lightVP, this.tmp2, this.tmp);

    if (this.shadowFbo && this.shadowSize) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
      gl.viewport(0, 0, this.shadowSize, this.shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this.shadowP);
      gl.uniformMatrix4fv(this.shadowU.uLightVP, false, this.lightVP);
      for (let i = 0; i < this.itemCount; i++) {
        const it = this.items[i];
        if (!it.o.castShadow || it.mesh.skinned) continue;
        gl.uniformMatrix4fv(this.shadowU.uModel, false, it.model);
        gl.bindVertexArray(it.mesh.vao);
        gl.drawElements(gl.TRIANGLES, it.mesh.count, it.mesh.indexType, 0);
        this.drawCalls++;
      }
      gl.useProgram(this.shadowSkinP);
      gl.uniformMatrix4fv(this.shadowSkinU.uLightVP, false, this.lightVP);
      for (let i = 0; i < this.itemCount; i++) {
        const it = this.items[i];
        if (!it.o.castShadow || !it.mesh.skinned) continue;
        gl.uniformMatrix4fv(this.shadowSkinU.uBones, false, it.bones);
        gl.bindVertexArray(it.mesh.vao);
        gl.drawElements(gl.TRIANGLES, it.mesh.count, it.mesh.indexType, 0);
        this.drawCalls++;
      }
      gl.enable(gl.CULL_FACE);
    }

    const direct = this.hdr && this.msaa && this.postFx ? 0 : 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, direct ? null : this.msaa!.fbo);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // cielo
    gl.depthMask(false);
    gl.useProgram(this.skyP);
    gl.uniform3fv(this.skyU.uTop, L.skyTop);
    gl.uniform3fv(this.skyU.uHorizon, L.skyHorizon);
    gl.uniform1f(this.skyU.uStars, L.stars);
    gl.uniform1i(this.skyU.uDirect, direct);
    gl.uniform1f(this.skyU.uExposure, L.exposure ?? 1);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex ?? this.dummyDepth);
    gl.activeTexture(gl.TEXTURE0);
    // opacos estáticos
    gl.useProgram(this.lit);
    this.setLitCommon(this.litU, L, direct);
    for (let i = 0; i < this.itemCount; i++) {
      const it = this.items[i];
      if (!it.o.transparent && !it.mesh.skinned) this.drawItem(this.litU, it);
    }
    // personajes con skinning
    gl.useProgram(this.skin);
    this.setLitCommon(this.skinU, L, direct);
    for (let i = 0; i < this.itemCount; i++) {
      const it = this.items[i];
      if (it.mesh.skinned) this.drawItem(this.skinU, it);
    }
    // público
    if (this.crowd.length) {
      gl.useProgram(this.crowdP);
      const cu = this.crowdU;
      const v = this.view;
      gl.uniformMatrix4fv(cu.uViewProj, false, this.viewProj);
      gl.uniform1f(cu.uTime, this.time);
      gl.uniform1f(cu.uExcite, this.excite);
      gl.uniform3f(cu.uCamRight, v[0], v[4], v[8]);
      gl.uniform3fv(cu.uLightColor, L.lightColor);
      gl.uniform3fv(cu.uSky, L.sky);
      gl.uniform3fv(cu.uFogColor, L.fogColor);
      gl.uniform2fv(cu.uFog, L.fog);
      gl.uniform3fv(cu.uCamPos, this.camPos);
      gl.uniform1i(cu.uDirect, direct);
      gl.uniform1f(cu.uExposure, L.exposure ?? 1);
      gl.uniform1i(cu.uTex, 0);
      gl.disable(gl.CULL_FACE);
      for (const c of this.crowd) {
        gl.bindTexture(gl.TEXTURE_2D, c.tex);
        gl.bindVertexArray(c.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, c.count);
        this.drawCalls++;
      }
      gl.enable(gl.CULL_FACE);
    }
    // transparentes
    gl.useProgram(this.lit);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (let i = 0; i < this.itemCount; i++) {
      const it = this.items[i];
      if (it.o.transparent && !it.mesh.skinned) this.drawItem(this.litU, it);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    if (!direct) this.post(L);
  }

  /** Resolución MSAA, bloom y tone mapping. */
  private post(L: Lighting) {
    const gl = this.gl;
    const m = this.msaa!;
    const scene = this.scene!;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, m.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fbo);
    gl.blitFramebuffer(0, 0, m.w, m.h, 0, 0, m.w, m.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
    const pass = (prog: WebGLProgram, target: Target | null, setup: () => void) => {
      gl.useProgram(prog);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
      gl.viewport(0, 0, target ? target.w : this.canvas.width, target ? target.h : this.canvas.height);
      setup();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.drawCalls++;
    };
    const half = this.half!;
    const halfB = this.halfB!;
    const q = this.quarter!;
    const qB = this.quarterB!;
    gl.activeTexture(gl.TEXTURE0);
    pass(this.brightP, half, () => {
      gl.bindTexture(gl.TEXTURE_2D, scene.tex);
      gl.uniform1i(this.brightU.uSrc, 0);
      gl.uniform2f(this.brightU.uTexel, 1 / scene.w, 1 / scene.h);
      gl.uniform1f(this.brightU.uThreshold, 1.0);
    });
    const blur = (src: Target, tmp: Target, dst: Target, dx: number, dy: number) => {
      pass(this.blurP, tmp, () => {
        gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform1i(this.blurU.uSrc, 0);
        gl.uniform2f(this.blurU.uDir, dx / src.w, 0);
      });
      pass(this.blurP, dst, () => {
        gl.bindTexture(gl.TEXTURE_2D, tmp.tex);
        gl.uniform1i(this.blurU.uSrc, 0);
        gl.uniform2f(this.blurU.uDir, 0, dy / tmp.h);
      });
    };
    blur(half, halfB, half, 1, 1);
    pass(this.blurP, q, () => {
      gl.bindTexture(gl.TEXTURE_2D, half.tex);
      gl.uniform1i(this.blurU.uSrc, 0);
      gl.uniform2f(this.blurU.uDir, 0.5 / half.w, 0.5 / half.h);
    });
    blur(q, qB, q, 1.5, 1.5);
    blur(q, qB, q, 2.5, 2.5);
    pass(this.compP, null, () => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, half.tex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, q.tex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(this.compU.uScene, 0);
      gl.uniform1i(this.compU.uBloomA, 1);
      gl.uniform1i(this.compU.uBloomB, 2);
      gl.uniform1f(this.compU.uExposure, L.exposure ?? 1);
      gl.uniform1f(this.compU.uBloom, L.bloom ?? 0.5);
      gl.uniform1f(this.compU.uSaturation, 1.0);
    });
    gl.enable(gl.DEPTH_TEST);
  }

  /** Proyecta un punto del mundo a coordenadas de pantalla (CSS px). */
  project(x: number, y: number, z: number): [number, number, boolean] {
    const m = this.viewProj;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    return [((cx / cw) * 0.5 + 0.5) * w, (1 - ((cy / cw) * 0.5 + 0.5)) * h, cw > 0];
  }

  getMatrices(): { view: Mat4; proj: Mat4 } {
    return { view: this.view, proj: this.proj };
  }
}
