/**
 * WebGL-Renderer für den Sucher (Hero der Startseite).
 *
 * Zeichnet ein Foto bildschirmfüllend und simuliert dabei ein Objektiv:
 * - Unschärfe mit echtem Bokeh (helle Lichter werden zu Scheiben)
 * - geringe Schärfentiefe rund um den Fokuspunkt
 * - Fokus-Peaking (Kanten im Schärfebereich leuchten auf, wie im Kamerasucher)
 * - Belichtung (Dunkelphase beim Auslösen), Filmkorn, Vignette
 *
 * Bewusst ohne Three.js: ein einziges Rechteck mit einem Shader.
 */

export type LensState = {
  /** Fokuspunkt in Bildschirmanteilen, 0..1 (y nach unten) */
  focusX: number;
  focusY: number;
  /** Allgemeine Unschärfe 0..1 (Fokus sucht) */
  defocus: number;
  /** Stärke der geringen Schärfentiefe um den Fokuspunkt 0..1 */
  dof: number;
  /** Fokus-Peaking 0..1 */
  peaking: number;
  /** Belichtung: 0 = schwarz, 1 = normal */
  exposure: number;
  /** Leichtes Verwackeln aus der Hand, in Bildschirmanteilen */
  driftX: number;
  driftY: number;
};

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const frag = (taps: number) => `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uImg;
uniform vec2 uFocus;
uniform vec2 uDrift;
uniform float uDefocus;
uniform float uDof;
uniform float uPeak;
uniform float uExposure;
uniform float uTime;
uniform float uMaxBlur;

const int TAPS = ${taps};
const float ZOOM = 0.94; // etwas Reserve für das Verwackeln

vec2 coverScale() {
  float rs = uRes.x / uRes.y;
  float ri = uImg.x / uImg.y;
  return (rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0)) * ZOOM;
}

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
// Rauschen ohne sin() – stabil auch bei großen Koordinaten
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
// Pro Pixel verdrehte Abtastspirale: aus Mustern wird feines Rauschen
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

vec3 bokeh(vec2 uv, vec2 sc, float rPx, float rot) {
  if (rPx < 0.6) return texture2D(uTex, uv).rgb;
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < TAPS; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / float(TAPS)) * rPx;
    float a = fi * 2.39996323 + rot;
    vec2 off = vec2(cos(a), sin(a)) * r / uRes * sc;
    vec3 c = texture2D(uTex, uv + off).rgb;
    // Lichter stärker gewichten: so entstehen die typischen Bokeh-Scheiben
    float w = 1.0 + 6.0 * pow(max(max(c.r, c.g), c.b), 5.0);
    acc += c * w;
    wsum += w;
  }
  return acc / wsum;
}

void main() {
  vec2 p = vUv;
  vec2 sc = coverScale();
  vec2 uv = (p - 0.5) * sc + 0.5 + uDrift * sc;
  uv.y = 1.0 - uv.y;

  // Abstand zum Fokuspunkt (in Bildschirmhöhen)
  float aspect = uRes.x / uRes.y;
  vec2 f = vec2(uFocus.x, 1.0 - uFocus.y);
  float d = length((p - f) * vec2(aspect, 1.0));
  float zone = smoothstep(0.1, 0.75, d);
  float amount = clamp(uDefocus + zone * uDof, 0.0, 1.0);
  float rPx = uMaxBlur * amount;

  vec3 col = bokeh(uv, sc, rPx, ign(gl_FragCoord.xy) * 6.2831853);
  vec2 dir = (p - 0.5);

  // Fokus-Peaking: Kanten dort, wo es scharf ist
  if (uPeak > 0.01) {
    vec2 px = 1.6 / uRes * sc;
    float gx = luma(texture2D(uTex, uv + vec2(px.x, 0.0)).rgb) - luma(texture2D(uTex, uv - vec2(px.x, 0.0)).rgb);
    float gy = luma(texture2D(uTex, uv + vec2(0.0, px.y)).rgb) - luma(texture2D(uTex, uv - vec2(0.0, px.y)).rgb);
    float edge = smoothstep(0.045, 0.16, length(vec2(gx, gy)));
    // Peaking zeigt sich im Bereich um den Fokuspunkt
    float near = 1.0 - smoothstep(0.08, 0.42, d);
    col = mix(col, vec3(1.0, 0.16, 0.12), edge * near * uPeak);
  }

  // Vignette, Korn, Belichtung
  float vig = smoothstep(1.15, 0.35, length(dir * vec2(aspect * 0.75, 1.0)));
  col *= mix(0.55, 1.0, vig);
  float grain = hash(gl_FragCoord.xy + floor(uTime * 24.0) * 37.0) - 0.5;
  col += grain * 0.035;
  col *= uExposure;

  gl_FragColor = vec4(col, 1.0);
}`;

export class LensRenderer {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private tex: WebGLTexture;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private imgSize: [number, number] = [1, 1];
  private dpr: number;
  readonly canvas: HTMLCanvasElement;

  static create(canvas: HTMLCanvasElement, opts: { mobile: boolean }): LensRenderer | null {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    try {
      return new LensRenderer(canvas, gl, opts.mobile);
    } catch {
      return null;
    }
  }

  private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, mobile: boolean) {
    this.canvas = canvas;
    this.gl = gl;
    this.dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.5);

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, frag(mobile ? 24 : 40)));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link');
    this.program = program;
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    for (const name of ['uTex', 'uRes', 'uImg', 'uFocus', 'uDrift', 'uDefocus', 'uDof', 'uPeak', 'uExposure', 'uTime', 'uMaxBlur']) {
      this.u[name] = gl.getUniformLocation(program, name);
    }

    this.tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(this.u.uTex, 0);
  }

  setImage(img: HTMLImageElement | ImageBitmap) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    this.imgSize = [img.width, img.height];
  }

  resize() {
    const { canvas } = this;
    const w = Math.round(canvas.clientWidth * this.dpr);
    const h = Math.round(canvas.clientHeight * this.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  render(s: LensState, time: number) {
    const { gl, u } = this;
    this.resize();
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.uImg, this.imgSize[0], this.imgSize[1]);
    gl.uniform2f(u.uFocus, s.focusX, s.focusY);
    gl.uniform2f(u.uDrift, s.driftX, s.driftY);
    gl.uniform1f(u.uDefocus, s.defocus);
    gl.uniform1f(u.uDof, s.dof);
    gl.uniform1f(u.uPeak, s.peaking);
    gl.uniform1f(u.uExposure, s.exposure);
    gl.uniform1f(u.uTime, time);
    // Größte Unschärfe: ca. 3,6 % der Bildhöhe
    gl.uniform1f(u.uMaxBlur, this.canvas.height * 0.036);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
