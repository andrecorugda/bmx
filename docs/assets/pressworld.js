// not-burxt: gap — the landing page's 3D story, run in the reader's browser over WebGL. Burxt reaches a browser through wasm, so like code.js this could be Burxt and is not yet
// The press world behind the landing page's story: one three.js scene in the family's hand (toon
// bands, ink outlines, sparkle stars, a glow pass, paper grain), with the camera moving between beats
// as the reader scrolls. It is decoration over a page that is already complete: every word, every
// document and every error message is in the HTML, and the CSS pictures it replaces are what a reader
// sees without JavaScript, without WebGL, with motion reduced, with Save-Data, or on a small screen
// without WebGL2. The loader at the bottom of docs/index.md decides that, and only then imports this.
//
// The engine is burxt-lang.org's (docs/assets/storyspace.js there), cut down to what this page draws.
//
// What is drawn, and the beat each part belongs to (the `data-world` names on the page):
//   stream   an agent, a warm star far off, sends a stream of documents to the planet of pages; each
//            one crosses the press ring and comes out the other side as a lit web page
//   press    one document up close, sliding through the ring: above the line it is the document,
//            below it the page, with a seam of light where the press is
//   torn     a document cut off mid-slot reaches the ring and is stopped there: a red flash, a mark,
//            and it is pushed back out, never half-printed
//   script   a document carrying a <script> tag goes through and comes out with the tag as words
//   agree    a second press beside the first, built by other hands; both print the same page, and
//            the two pages lie exactly on top of each other
//
// Performance: the pixel ratio is capped, the glow is worked out at a quarter of the size, and the
// frame loop stops whenever the story is off screen or the tab is hidden.

import * as T from './vendor/three-subset-0.171.0.min.js';

T.ColorManagement.enabled = false;

// the family's palette (docs/assets/bmx.css and burxt-lang.org's site.css)
const INK = new T.Color('#1d1d1f');
const CHALK = new T.Color('#fff4ec');
const NIGHT = new T.Color('#120a18');
const EMBER = { body: '#e85029', rim: '#ffd149', eye: '#ffffff', pupil: '#232320' };

export function start() {
  const sections = [...document.querySelectorAll('.pw-story [data-world]')];
  if (!sections.length) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'pw-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  } catch (e) { canvas.remove(); return; }
  renderer.setClearColor(NIGHT, 0);
  renderer.outputColorSpace = T.LinearSRGBColorSpace;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 900);
  camera.position.set(4, 7, 24);
  const time = { value: 0 };

  // ---- shared pieces --------------------------------------------------------------------------
  // flat bands lit from the viewer's upper left; alpha is the glow mask, so painted things do not glow
  const toonFrag = `
    uniform vec3 uBase; uniform vec3 uShade; uniform vec3 uLight; varying vec3 vV;
    void main() {
      float d = dot(normalize(vV), normalize(vec3(-0.4, 0.55, 0.73)));
      vec3 c = d > 0.55 ? uLight : (d > -0.05 ? uBase : uShade);
      gl_FragColor = vec4(c, 0.0);
      #include <colorspace_fragment>
    }`;
  const viewVert = `varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vV = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
  function toon(base, shade, light) {
    return new T.ShaderMaterial({ vertexShader: viewVert, fragmentShader: toonFrag,
      uniforms: { uBase: { value: new T.Color(base) }, uShade: { value: new T.Color(shade) }, uLight: { value: new T.Color(light) } } });
  }
  // the ink outline: the same shape pushed out along its normals, drawn inside-out in ink
  function inflate(color, grow) {
    return new T.ShaderMaterial({
      side: T.BackSide, uniforms: { uColor: { value: new T.Color(color) }, uGrow: { value: grow } },
      vertexShader: `uniform float uGrow; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uGrow, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 0.0);
        #include <colorspace_fragment>
      }`,
    });
  }
  const paint = (color, side = T.FrontSide) => new T.MeshBasicMaterial({ color, side, opacity: 0 });
  const inkMat = paint(INK, T.BackSide);
  function inked(geom, mat, thickness = 1.05) {
    const g = new T.Group();
    g.add(new T.Mesh(geom, mat));
    const o = new T.Mesh(geom, inkMat); o.scale.setScalar(thickness); g.add(o);
    return g;
  }
  function inkedBy(geom, mat, grow = 0.04) {
    const g = new T.Group();
    g.add(new T.Mesh(geom, mat), new T.Mesh(geom, inflate('#1d1d1f', grow)));
    return g;
  }
  // light: added, never painted over, so it glows
  const glow = (opts) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, ...opts });
  const planeVert = `varying vec2 vP; varying vec2 vUv; void main(){ vP = position.xy; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
  const discMat = (c) => glow({ uniforms: { uA: { value: 0 }, uC: { value: new T.Color(c) } }, vertexShader: planeVert,
    fragmentShader: `uniform float uA; uniform vec3 uC; varying vec2 vP; void main(){ float r = length(vP) * 2.0;
      gl_FragColor = vec4(uC * (exp(-r * 5.0) * 1.2 + exp(-r * 2.0) * 0.3) * (1.0 - smoothstep(0.8, 1.0, r)) * uA, 1.0); }` });
  const ringFlashMat = (c) => glow({ uniforms: { uA: { value: 0 }, uC: { value: new T.Color(c) } }, vertexShader: planeVert,
    fragmentShader: `uniform float uA; uniform vec3 uC; varying vec2 vUv; void main(){ float r = length(vUv * 2.0 - 1.0);
      gl_FragColor = vec4(uC * exp(-pow((r - 0.72) / 0.09, 2.0)) * uA, 1.0); }` });
  const starMatB = () => glow({ uniforms: { uA: { value: 0 }, uTime: time }, vertexShader: planeVert,
    fragmentShader: `uniform float uA, uTime; varying vec2 vP; void main(){
      vec2 p = vP * 2.0; float r = length(p); vec2 q = abs(p);
      float spikes = exp(-q.y * 40.0) * exp(-q.x * 2.4) + exp(-q.x * 40.0) * exp(-q.y * 2.4);
      vec2 d = abs(vec2(p.x + p.y, p.x - p.y)) * 0.7071;
      spikes += 0.45 * (exp(-d.y * 50.0) * exp(-d.x * 5.0) + exp(-d.x * 50.0) * exp(-d.y * 5.0));
      float core = exp(-r * 14.0) * 2.0 + exp(-r * 4.0) * 0.5;
      vec3 c = vec3(1.0, 0.95, 0.88) * core + vec3(1.0, 0.85, 0.65) * spikes * (0.85 + 0.15 * sin(uTime * 3.0));
      gl_FragColor = vec4(c * uA, 1.0); }` });
  const plane = (w, h, mat) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.frustumCulled = false; return m; };
  function paint2d(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
  // flat paper: opaque, does not glow
  const flatMat = (map) => new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { uMap: { value: map }, uFade: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uFade; varying vec2 vUv;
      void main(){ vec4 t = texture2D(uMap, vUv);
        float h = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
        if (t.a < 0.5 || h > uFade) discard;
        gl_FragColor = vec4(t.rgb, 0.0);
        #include <colorspace_fragment>
      }`,
  });

  // ---- the night ------------------------------------------------------------------------------
  scene.add(new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { uNight: { value: NIGHT }, uNight2: { value: new T.Color('#1a0f1f') }, uDusk: { value: new T.Color('#2a1220') }, uGold: { value: new T.Color('#e8512a') } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uNight, uNight2, uDusk, uGold; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
      void main(){
        float w = fbm(vD * 2.2 + 3.0), v = fbm(vD * 4.0 - 7.0);
        float b1 = smoothstep(0.50, 0.57, w), b2 = smoothstep(0.61, 0.68, w), b3 = smoothstep(0.58, 0.64, v) * (1.0 - b2);
        vec3 c = mix(uNight, uNight2, 0.35 + 0.35 * vD.y);
        c = mix(c, uNight2, b1 * 0.8); c = mix(c, uDusk, b2 * 0.75); c = mix(c, uGold, b3 * 0.12);
        c = mix(c, uGold, smoothstep(-0.15, -0.85, vD.y) * 0.32);
        float mw = exp(-pow(dot(vD, normalize(vec3(-0.35, 0.8, -0.45))) / 0.2, 2.0));
        c += vec3(0.1, 0.085, 0.12) * mw * (0.35 + 0.9 * fbm(vD * 9.0));
        gl_FragColor = vec4(c, 0.0);
        #include <colorspace_fragment>
      }`,
  })));

  // ---- stars: dots, four-point sparkles and little doodled rings ------------------------------
  function starField(count, rMin, rMax, sizeMin, sizeMax) {
    const pos = new Float32Array(count * 3), size = new Float32Array(count), kind = new Float32Array(count), phase = new Float32Array(count), tint = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = rMin + Math.random() * (rMax - rMin), s = Math.sqrt(1 - u * u);
      pos.set([r * s * Math.cos(th), r * u * 0.8, r * s * Math.sin(th)], i * 3);
      const k = Math.random();
      kind[i] = k < 0.62 ? 0 : (k < 0.93 ? 1 : 2);
      size[i] = sizeMin + Math.pow(Math.random(), 3) * (sizeMax - sizeMin) * (kind[i] > 0 ? 1.8 : 1);
      phase[i] = Math.random() * 6.28; tint[i] = Math.random();
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new T.BufferAttribute(size, 1));
    g.setAttribute('aKind', new T.BufferAttribute(kind, 1));
    g.setAttribute('aPhase', new T.BufferAttribute(phase, 1));
    g.setAttribute('aTint', new T.BufferAttribute(tint, 1));
    return g;
  }
  const starMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: time, uPx: { value: 1 } },
    vertexShader: `
      attribute float aSize, aKind, aPhase, aTint; uniform float uTime, uPx; varying float vKind, vTint, vTw;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vKind = aKind; vTint = aTint; vTw = 0.75 + 0.25 * sin(uTime * 1.7 + aPhase);
        gl_PointSize = aSize * uPx * (aKind > 0.5 ? vTw : 1.0) * (220.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vKind, vTint, vTw;
      void main(){
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        vec3 c = vTint < 0.6 ? vec3(1.0) : (vTint < 0.85 ? vec3(1.0, 0.847, 0.722) : vec3(1.0, 0.698, 0.478));
        float a;
        if (vKind < 0.5) a = 1.0 - smoothstep(0.35, 0.55, length(p));
        else if (vKind < 1.5) { vec2 q = abs(p); a = 1.0 - smoothstep(0.78, 0.92, pow(q.x, 0.5) + pow(q.y, 0.5)); }
        else { float r = length(p); a = (1.0 - smoothstep(0.62, 0.72, r)) * smoothstep(0.38, 0.48, r); }
        if (a < 0.02) discard;
        gl_FragColor = vec4(c, a * vTw);
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new T.Points(starField(2000, 160, 420, 1.2, 5.5), starMat), new T.Points(starField(420, 40, 150, 0.8, 3.0), starMat));

  // glittering dust: a bright core with a small cross, added to what is behind it
  const dustMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uTime: time, uPx: { value: 1 }, uA: { value: 1 } },
    vertexShader: `attribute float aSize, aPhase; uniform float uTime, uPx, uA; varying float vA; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.55 + 0.45 * sin(uTime * 2.3 + aPhase * 6.28);
        vA = tw * uA; vC = aPhase < 0.45 ? vec3(1.0, 0.847, 0.722) : (aPhase < 0.8 ? vec3(1.0, 0.62, 0.36) : vec3(1.0));
        gl_PointSize = aSize * uPx * (90.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main(){
      vec2 p = gl_PointCoord * 2.0 - 1.0; vec2 q = abs(p);
      float core = 1.0 - smoothstep(0.0, 0.45, length(p));
      float cross = max(0.0, 1.0 - q.x * 7.0) * max(0.0, 1.0 - q.y) + max(0.0, 1.0 - q.y * 7.0) * max(0.0, 1.0 - q.x);
      float a = (core + cross * 0.7) * vA; if (a < 0.01) discard;
      gl_FragColor = vec4(vC * a, a); }`,
  });
  function dustRing(count, r0, r1, thick) {
    const pos = new Float32Array(count * 3), size = new Float32Array(count), ph = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = r0 + Math.pow(Math.random(), 1.6) * (r1 - r0);
      pos.set([Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.5) * thick], i * 3);
      size[i] = 1.2 + Math.pow(Math.random(), 4) * 7; ph[i] = Math.random();
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new T.BufferAttribute(size, 1));
    g.setAttribute('aPhase', new T.BufferAttribute(ph, 1));
    const p = new T.Points(g, dustMat); p.frustumCulled = false; return p;
  }

  // ---- paper: documents, pages and the press's seam --------------------------------------------
  // A document is drawn as a sheet of warm paper in monospace; a page as a lit white window with a
  // bar of three dots, rendered type and nothing of the markup left. The words are the documents on
  // the page above, cut to fit a sheet.
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const EMBER_INK = '#b4380f';
  function sheet(x, w, h, fill) {
    x.fillStyle = fill; x.strokeStyle = '#1d1d1f'; x.lineWidth = Math.max(4, w / 64);
    x.beginPath(); x.roundRect ? x.roundRect(4, 4, w - 8, h - 8, w / 28) : x.rect(4, 4, w - 8, h - 8); x.fill(); x.stroke();
  }
  // a line of monospace where {{ … }}, ** and # are drawn in the ember's ink, as an editor would
  function monoLine(x, s, px, py, size, hot) {
    x.font = `600 ${size}px ${MONO}`; x.textBaseline = 'alphabetic';
    const parts = s.split(/(\{\{|\}\}|\*\*|^#)/);
    let cx = px;
    for (const part of parts) {
      if (!part) continue;
      x.fillStyle = hot || /^(\{\{|\}\}|\*\*|#)$/.test(part) ? EMBER_INK : '#2a2a2e';
      x.fillText(part, cx, py); cx += x.measureText(part).width;
    }
  }
  function docTex(w, h, lines, opts = {}) {
    return paint2d(w, h, (x) => {
      const k = w / 256;
      if (opts.torn) {
        // the sheet with its right side torn away from the slot's line down
        const cut = opts.torn * k;
        x.beginPath(); x.moveTo(4, 4); x.lineTo(w - 4, 4); x.lineTo(w - 4, cut);
        for (let i = 0; i <= 10; i++) x.lineTo(w * (0.92 - 0.24 * (i / 10)) + (i % 2 ? -10 : 8) * k, cut + i * (h - cut - 6) / 10);
        x.lineTo(4, h - 4); x.closePath();
        x.fillStyle = '#fff8f0'; x.fill(); x.lineWidth = Math.max(4, w / 64); x.strokeStyle = '#1d1d1f'; x.lineJoin = 'round'; x.stroke();
      } else sheet(x, w, h, '#fff8f0');
      // the margin rule of a draft
      x.fillStyle = 'rgba(232,81,42,.18)'; x.fillRect(22 * k, 10 * k, 2 * k, h - 20 * k);
      lines.forEach((l, i) => {
        const y = (34 + i * 27) * k;
        if (l.mark) { x.fillStyle = 'rgba(200,16,46,.16)'; x.fillRect(28 * k, y - 18 * k, l.mark * k, 25 * k); }
        if (l.chip) {
          // a tag riding on the document: red, with spikes, and white letters
          x.font = `700 ${17 * k}px ${MONO}`; const tw = x.measureText(l.t).width + 16 * k;
          x.fillStyle = '#c8102e'; x.beginPath();
          const x0 = 30 * k, y0 = y - 19 * k, hh = 26 * k;
          for (let s = 0; s <= 8; s++) { const sx = x0 + s * tw / 8; x.lineTo(sx, y0 + (s % 2 ? -6 * k : 0)); }
          x.lineTo(x0 + tw, y0 + hh); for (let s = 8; s >= 0; s--) { const sx = x0 + s * tw / 8; x.lineTo(sx, y0 + hh + (s % 2 ? 6 * k : 0)); }
          x.closePath(); x.fill(); x.strokeStyle = '#1d1d1f'; x.lineWidth = 3 * k; x.stroke();
          x.fillStyle = '#fff'; x.fillText(l.t, x0 + 8 * k, y); return;
        }
        monoLine(x, l.t, 30 * k, y, (l.s || 17) * k, l.hot);
      });
    });
  }
  function pageTex(w, h, title, body, opts = {}) {
    return paint2d(w, h, (x) => {
      const k = w / 256;
      sheet(x, w, h, '#ffffff');
      // the window's bar
      x.fillStyle = '#f4ede8'; x.fillRect(6 * k, 6 * k, w - 12 * k, 24 * k);
      x.fillStyle = '#1d1d1f'; x.fillRect(6 * k, 30 * k, w - 12 * k, 2.5 * k);
      ['#ef6a5e', '#f3bf4f', '#5fc454'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc((20 + i * 16) * k, 18 * k, 5 * k, 0, 7); x.fill(); });
      x.fillStyle = '#1d1d1f'; x.font = `800 ${(opts.ts || 30) * k}px ${SANS}`; x.textBaseline = 'alphabetic';
      x.fillText(title, 18 * k, 74 * k);
      x.fillStyle = EMBER_INK; x.fillRect(18 * k, 84 * k, 46 * k, 4 * k);
      // the body: words wrapped to the sheet, a bold run where it was asked for
      let y = 118 * k; const lh = (opts.lh || 26) * k, size = (opts.bs || 19) * k;
      for (const line of body) {
        let cx = 18 * k;
        for (const run of line) {
          x.font = `${run.b ? 800 : 500} ${size}px ${run.m ? MONO : SANS}`; x.fillStyle = run.c || '#2a2a2e';
          x.fillText(run.t, cx, y); cx += x.measureText(run.t).width;
        }
        y += lh;
      }
      if (opts.bars) for (let i = 0; i < opts.bars; i++) { x.fillStyle = 'rgba(29,29,31,.16)'; x.fillRect(18 * k, y + i * 20 * k - 10 * k, (i % 3 === 2 ? 120 : 200) * k, 9 * k); }
    });
  }
  const HW = 512, HH = 664;
  const receiptSrc = docTex(HW, HH, [{ t: '# Receipt' }, { t: '{{ order.reference }}' }, { t: '' }, { t: 'Thank you,' }, { t: '**{{ customer.name }}**.' }, { t: 'Your total is' }, { t: '{{ order.total }}.' }]);
  const receiptOut = pageTex(HW, HH, 'Receipt #1042', [[{ t: 'Thank you, ' }, { t: 'Ada', b: 1 }, { t: '.' }], [{ t: 'Your total is £52.75.' }]]);
  const tornSrc = docTex(HW, HH, [{ t: '# Reminder' }, { t: '' }, { t: 'Dear' }, { t: '{{ customer.name,', hot: 1, mark: 196 }, { t: '' }, { t: 'Your invoice' }, { t: 'is due.' }], { torn: 128 });
  const scriptSrc = docTex(HW, HH, [{ t: '# Note' }, { t: '' }, { t: 'Please run' }, { t: '<script>', chip: 1 }, { t: 'alert(1)' }, { t: '</script> now.' }]);
  const scriptOut = pageTex(HW, HH, 'Note', [[{ t: 'Please run' }], [{ t: '<script>alert(1)', m: 1, c: '#55555c' }], [{ t: '</script> now.', m: 1, c: '#55555c' }]], { bs: 18 });

  // the stream's sheets share one atlas: four documents on the top row, the four pages they become
  // on the bottom, so one instanced mesh can draw them all
  const atlas = paint2d(1024, 664, (x) => {
    const cell = (i, row, tex) => x.drawImage(tex.image, i * 256, row * 332, 256, 332);
    const d = [
      [docTex(256, 332, [{ t: '# Menu' }, { t: '' }, { t: '- Soup' }, { t: '- Bread' }, { t: '- {{ today }}' }]), pageTex(256, 332, 'Menu', [[{ t: '• Soup' }], [{ t: '• Bread' }], [{ t: '• Lentils' }]])],
      [docTex(256, 332, [{ t: '# Order' }, { t: '' }, { t: ':for: line' }, { t: '- {{ line.sku }}' }, { t: ':!for:' }]), pageTex(256, 332, 'Order', [[{ t: '• A-17 × 2' }], [{ t: '• C-04 × 1' }]], { bars: 2 })],
      [docTex(256, 332, [{ t: '# Welcome' }, { t: '' }, { t: 'Hello,' }, { t: '**{{ name }}**!' }]), pageTex(256, 332, 'Welcome', [[{ t: 'Hello, ' }, { t: 'Ada', b: 1 }, { t: '!' }]], { bars: 3 })],
      [receiptSrc, receiptOut],
    ];
    d.forEach(([s, o], i) => { cell(i, 0, s); cell(i, 1, o); });
  });

  // One material for every sheet that crosses a press. The ring's plane is (uN, uD): on its far side
  // a sheet shows the document, on the near side the page, and a seam of light runs where it crosses.
  // uMode 1 shows the page whatever side it is on (a page that has already been printed).
  const seamFrag = `
    uniform sampler2D uSrc, uOut; uniform vec3 uN; uniform float uD, uMode, uFade, uSeam, uLit, uDim;
    varying vec2 vUv; varying vec3 vW; varying float vDoc;
    void main(){
      float s = uMode > 0.5 ? -1.0 : dot(vW, uN) - uD;
      vec2 uv = vUv;
      #ifdef ATLAS
        uv = vec2((vUv.x + vDoc) * 0.25, (vUv.y + (s > 0.0 ? 1.0 : 0.0)) * 0.5);
        vec4 t = texture2D(uSrc, uv);
      #else
        vec4 t = s > 0.0 ? texture2D(uSrc, uv) : texture2D(uOut, uv);
      #endif
      float h = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
      if (t.a < 0.5 || h > uFade) discard;
      vec3 c = t.rgb * uDim;
      float seam = exp(-pow(s / 0.06, 2.0)) * uSeam;
      c += vec3(1.0, 0.72, 0.42) * seam * 1.6;
      gl_FragColor = vec4(c, max(seam, s > 0.0 ? 0.0 : uLit));
      #include <colorspace_fragment>
    }`;
  function seamMat(src, out, atlasMode) {
    return new T.ShaderMaterial({
      side: T.DoubleSide,
      defines: atlasMode ? { ATLAS: 1 } : {},
      uniforms: { uSrc: { value: src }, uOut: { value: out || src }, uN: { value: new T.Vector3(0, 1, 0) }, uD: { value: 0 }, uMode: { value: 0 }, uFade: { value: 1 }, uSeam: { value: 1 }, uLit: { value: 0.45 }, uDim: { value: 1 } },
      vertexShader: atlasMode
        ? `attribute float aDoc; varying vec2 vUv; varying vec3 vW; varying float vDoc;
           void main(){ vUv = uv; vDoc = aDoc; vec4 w = modelMatrix * instanceMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
        : `varying vec2 vUv; varying vec3 vW; varying float vDoc;
           void main(){ vUv = uv; vDoc = 0.0; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: seamFrag,
    });
  }

  // ---- a press: a planet of pages inside a ring ---------------------------------------------------
  // The planet is tiled with pages; the ring is the press. Its plane is a curtain of faint light,
  // and a document crosses it between the planet and the ring.
  function surfTex(base, tile) {
    const t = paint2d(512, 256, (x, w, h) => {
      x.fillStyle = base; x.fillRect(0, 0, w, h);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 16; c++) {
        const px = c * 32 + (r % 2) * 16 + 3, py = r * 43 + 4;
        x.fillStyle = tile; x.fillRect(px, py, 26, 35);
        x.fillStyle = 'rgba(29,29,31,.35)'; for (let k = 0; k < 4; k++) x.fillRect(px + 4, py + 7 + k * 7, k === 0 ? 12 : 18, 2);
      }
    });
    t.wrapS = 1000;
    return t;
  }
  const surfMat = (map) => new T.ShaderMaterial({
    uniforms: { uMap: { value: map } }, vertexShader: viewVert,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vV; void main(){
      vec3 t = texture2D(uMap, vUv * vec2(2.0, 1.0)).rgb; float d = dot(normalize(vV), normalize(vec3(-0.4, 0.55, 0.73)));
      vec3 c = d > 0.55 ? mix(t, vec3(1.0), 0.15) : (d > -0.05 ? t * 0.9 : t * vec3(0.42, 0.3, 0.36));
      gl_FragColor = vec4(c, 0.0);
      #include <colorspace_fragment>
    }`,
  });
  const PLANET_R = 1.8, RING_R = 4.1, CROSS_R = 2.95;
  function makePress({ at, tilt, planetBase, planetTile, ring, ringShade, ringLight }) {
    const g = new T.Group(); g.position.copy(at); scene.add(g);
    const planetObj = inkedBy(new T.SphereGeometry(PLANET_R, 48, 32), surfMat(surfTex(planetBase, planetTile)), 0.05);
    g.add(planetObj);
    const ringG = new T.Group(); ringG.rotation.copy(tilt); g.add(ringG);
    ringG.add(inkedBy(new T.TorusGeometry(RING_R, 0.17, 14, 120), toon(ring, ringShade, ringLight), 0.035));
    ringG.add(new T.Mesh(new T.TorusGeometry(RING_R, 0.045, 6, 120), glow({ vertexShader: `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`, fragmentShader: `void main(){ gl_FragColor = vec4(1.0, 0.85, 0.7, 1.0); }` })));
    // the curtain: faint everywhere in the ring, bright where a sheet crosses, red when it refuses
    const curtain = new T.Mesh(new T.RingGeometry(PLANET_R + 0.15, RING_R - 0.1, 96, 1), glow({
      side: T.DoubleSide,
      uniforms: { uA: { value: 0.18 }, uHot: { value: new T.Vector2(0, -CROSS_R) }, uHotA: { value: 0 }, uRed: { value: 0 }, uTime: time },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uA, uHotA, uRed, uTime; uniform vec2 uHot; varying vec2 vP; void main(){
        float r = length(vP);
        float band = 0.55 + 0.45 * sin(r * 9.0 - uTime * 1.6);
        float edge = smoothstep(${(PLANET_R + 0.15).toFixed(2)}, ${(PLANET_R + 0.6).toFixed(2)}, r) * (1.0 - smoothstep(${(RING_R - 0.8).toFixed(2)}, ${(RING_R - 0.1).toFixed(2)}, r));
        float hot = exp(-pow(length(vP - uHot) / 0.9, 2.0)) * uHotA;
        vec3 warm = vec3(1.0, 0.62, 0.36), red = vec3(1.0, 0.16, 0.12);
        vec3 c = mix(warm, red, uRed) * (uA * band * edge + hot * 1.4) + red * uRed * edge * 0.35;
        gl_FragColor = vec4(c, 1.0); }`,
    }));
    ringG.add(curtain);
    const dust = dustRing(650, RING_R + 0.15, RING_R + 1.5, 0.35); ringG.add(dust);
    g.updateMatrixWorld(true);
    const q = new T.Quaternion(); ringG.getWorldQuaternion(q);
    const N = new T.Vector3(0, 0, 1).applyQuaternion(q).normalize();
    const point = (r, th, out = new T.Vector3()) => out.set(Math.cos(th) * r, Math.sin(th) * r, 0).applyQuaternion(q).add(g.position);
    return { g, planetObj, ringG, curtain, dust, N, D: N.dot(g.position), q, point };
  }
  const A = makePress({ at: new T.Vector3(0, 0, 0), tilt: new T.Euler(-Math.PI / 2 + 0.2, 0, 0.1),
    planetBase: '#ffb27a', planetTile: '#fff4ec', ring: '#e8512a', ringShade: '#b4380f', ringLight: '#ff8a4c' });
  const B = makePress({ at: new T.Vector3(-6.5, 4.8, -6.5), tilt: new T.Euler(-Math.PI / 2 + 0.26, 0, -0.14),
    planetBase: '#d9b8e6', planetTile: '#fff4ec', ring: '#ffb27a', ringShade: '#c9743f', ringLight: '#ffe0c2' });
  B.g.scale.setScalar(0.001); let bK = 0;

  // where a document crosses a press, and the directions that frame it there
  function crossing(P, th) {
    const C = P.point(CROSS_R, th);
    const R = C.clone().sub(P.g.position); R.sub(P.N.clone().multiplyScalar(R.dot(P.N))).normalize();   // outwards, in the plane
    const Tn = P.N.clone().cross(R).normalize();                                                         // along the ring
    return { C, R, T: Tn, N: P.N, th, M: new T.Matrix4().makeBasis(Tn, P.N, R) };
  }
  const XA = crossing(A, -Math.PI / 2 + 0.18), XB = crossing(B, -Math.PI / 2 + 0.3);
  const setHot = (P, X, a, red) => {
    const u = P.curtain.material.uniforms;
    u.uHot.value.set(Math.cos(X.th) * CROSS_R, Math.sin(X.th) * CROSS_R); u.uHotA.value = a; u.uRed.value = red;
  };

  // ---- the hero documents: one sliding through each press ----------------------------------------
  const DOC_W = 1.75, DOC_H = 2.27, YAW = -0.38;
  function heroDoc(src, out, P) {
    const m = plane(DOC_W, DOC_H, seamMat(src, out, false)); scene.add(m);
    m.material.uniforms.uN.value.copy(P.N); m.material.uniforms.uD.value = P.D;
    return m;
  }
  const hero = {
    press: heroDoc(receiptSrc, receiptOut, A),
    torn: heroDoc(tornSrc, tornSrc, A),
    script: heroDoc(scriptSrc, scriptOut, A),
    agreeA: heroDoc(receiptSrc, receiptOut, A),
    agreeB: heroDoc(receiptSrc, receiptOut, B),
  };
  Object.values(hero).forEach((m) => { m.visible = false; });
  const heroFade = { press: 0, torn: 0, script: 0, agree: 0 };
  // place a hero sheet `h` above (positive) or below the press's line, turned `roll` about the ring
  const tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), rollQ = new T.Quaternion(), tmpV = new T.Vector3();
  const yawQ = new T.Quaternion();
  function placeOnLine(m, X, h, roll = 0, scale = 1, slide = 0, yaw = YAW) {
    m.position.copy(X.C).addScaledVector(X.N, h).addScaledVector(X.T, slide);
    tmpQ.setFromRotationMatrix(X.M);
    yawQ.setFromAxisAngle(tmpV.set(0, 1, 0), yaw);
    rollQ.setFromAxisAngle(tmpV.set(1, 0, 0), roll);
    m.quaternion.copy(tmpQ).multiply(yawQ).multiply(rollQ);
    m.scale.setScalar(scale);
  }

  // flashes and marks
  const flashWarm = plane(2.6, 2.6, ringFlashMat('#ffd0a8')); scene.add(flashWarm);
  const flashRed = plane(2.8, 2.8, ringFlashMat('#ff4a2a')); scene.add(flashRed);
  const stopTex = paint2d(128, 128, (x) => {
    x.fillStyle = '#c8102e'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.strokeStyle = '#1d1d1f'; x.lineWidth = 9; x.stroke();
    x.strokeStyle = '#fff4ec'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 44, 0, 7); x.stroke();
    x.strokeStyle = '#ffffff'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(44, 44); x.lineTo(84, 84); x.moveTo(84, 44); x.lineTo(44, 84); x.stroke();
  });
  const stopMark = plane(0.62, 0.62, flatMat(stopTex)); scene.add(stopMark);
  const okTex = paint2d(128, 128, (x) => {
    x.fillStyle = '#ff8a4c'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.strokeStyle = '#1d1d1f'; x.lineWidth = 9; x.stroke();
    x.strokeStyle = '#ffffff'; x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(40, 66); x.lineTo(57, 83); x.lineTo(90, 47); x.stroke();
  });
  const okMark = plane(0.62, 0.62, flatMat(okTex)); scene.add(okMark);
  const meetStar = plane(3.4, 3.4, starMatB()); scene.add(meetStar);
  // sparks thrown along the press's line where a sheet crosses it
  const SPARKS = 48;
  const sparkPos = new Float32Array(SPARKS * 3), sparkSize = new Float32Array(SPARKS), sparkPh = new Float32Array(SPARKS);
  const sparkDir = Array.from({ length: SPARKS }, (_, i) => ({ a: (i / SPARKS) * Math.PI * 2 + Math.random() * 0.3, v: 0.6 + Math.random() * 1.4, up: (Math.random() - 0.3) * 0.6 }));
  for (let i = 0; i < SPARKS; i++) { sparkSize[i] = 2 + Math.random() * 5; sparkPh[i] = Math.random(); }
  const sparkGeom = new T.BufferGeometry();
  sparkGeom.setAttribute('position', new T.BufferAttribute(sparkPos, 3));
  sparkGeom.setAttribute('aSize', new T.BufferAttribute(sparkSize, 1));
  sparkGeom.setAttribute('aPhase', new T.BufferAttribute(sparkPh, 1));
  const sparkMat = dustMat.clone(); sparkMat.uniforms = { uTime: time, uPx: dustMat.uniforms.uPx, uA: { value: 0 } };
  const sparks = new T.Points(sparkGeom, sparkMat); sparks.frustumCulled = false; scene.add(sparks);
  // a burst (age >= 0: every spark the same age, for a refusal) or a steady spray while a sheet is in
  // the line (age < 0: each spark on its own short loop)
  function throwSparks(X, age, strength, red) {
    sparkMat.uniforms.uA.value = age >= 0 ? strength * Math.max(0, 1 - age / 0.9) : strength;
    for (let i = 0; i < SPARKS; i++) {
      const a = age >= 0 ? age : (time.value * 1.4 + sparkPh[i]) % 1;
      const d = sparkDir[i], r = 0.3 + d.v * a * 1.6;
      tmpV.copy(X.C).addScaledVector(X.T, Math.cos(d.a) * r).addScaledVector(X.R, Math.sin(d.a) * r * 0.6).addScaledVector(X.N, d.up * a * (red ? 2.5 : 1));
      sparkPos.set([tmpV.x, tmpV.y, tmpV.z], i * 3);
    }
    sparkGeom.attributes.position.needsUpdate = true;
  }

  // ---- the agent, and the stream it sends ---------------------------------------------------------
  // The agent is a warm star far off: a bright core with spikes in a soft halo. It stands for any
  // writer of documents; it has no face and no name.
  const SRC = new T.Vector3(-17, 13, -22);
  const srcHalo = plane(14, 14, discMat('#ffb06e')); srcHalo.position.copy(SRC); srcHalo.material.uniforms.uA.value = 1.0; scene.add(srcHalo);
  const srcStar = plane(9, 9, starMatB()); srcStar.position.copy(SRC); srcStar.material.uniforms.uA.value = 1.1; scene.add(srcStar);
  const srcCore = inked(new T.SphereGeometry(0.9, 32, 20), toon('#fff4ec', '#ffd0a8', '#ffffff'), 1.06); srcCore.position.copy(SRC); scene.add(srcCore);

  const STREAM = 30;
  const streamGeom = new T.PlaneGeometry(0.72, 0.93);
  const docKind = new Float32Array(STREAM); for (let i = 0; i < STREAM; i++) docKind[i] = i % 4;
  streamGeom.setAttribute('aDoc', new T.InstancedBufferAttribute(docKind, 1));
  const streamMat = seamMat(atlas, null, true);
  streamMat.uniforms.uN.value.copy(A.N); streamMat.uniforms.uD.value = A.D; streamMat.uniforms.uSeam.value = 1.3;
  const stream = new T.InstancedMesh(streamGeom, streamMat, STREAM);
  stream.frustumCulled = false; scene.add(stream);
  const streamSeeds = Array.from({ length: STREAM }, (_, i) => ({
    th: -Math.PI / 2 + (Math.random() - 0.5) * 2.6, off: i / STREAM + Math.random() * 0.02, lift: 3 + Math.random() * 4, side: (Math.random() - 0.5) * 6, spin: Math.random() * 6.28,
  }));
  // the planet's own pages: everything printed, going round it outside the ring
  const ORBIT = 26;
  const orbitGeom = new T.PlaneGeometry(0.5, 0.65);
  const orbitKind = new Float32Array(ORBIT); for (let i = 0; i < ORBIT; i++) orbitKind[i] = i % 4;
  orbitGeom.setAttribute('aDoc', new T.InstancedBufferAttribute(orbitKind, 1));
  const orbitMat = seamMat(atlas, null, true); orbitMat.uniforms.uMode.value = 1; orbitMat.uniforms.uSeam.value = 0; orbitMat.uniforms.uLit.value = 0.3;
  const orbitPages = new T.InstancedMesh(orbitGeom, orbitMat, ORBIT);
  orbitPages.frustumCulled = false; scene.add(orbitPages);
  const orbitQ = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2 + 0.55, 0.2, -0.25));
  const orbitSeeds = Array.from({ length: ORBIT }, (_, i) => ({ a: i / ORBIT * Math.PI * 2 + Math.random() * 0.15, r: 5.4 + Math.random() * 1.1, z: (Math.random() - 0.5) * 0.6, spin: Math.random() * 6.28 }));

  // ---- Ember, at the press ---------------------------------------------------------------------
  // burxt-lang.org's Ember: a teardrop flame with a gold rim, two white eyes, a smile, two feet. It
  // stands on the ring beside the line and watches every document go through.
  const flicker = `
    uniform float uTime; uniform float uGrow; uniform float uSeed;
    vec3 flick(vec3 p, vec3 n) {
      float k = smoothstep(0.15, 1.2, p.y);
      p.x += k * k * (0.07 * sin(uTime * 7.0 + p.y * 4.0 + uSeed) + 0.035 * sin(uTime * 13.0 + uSeed * 2.0));
      p.z += k * k * 0.03 * sin(uTime * 9.0 + uSeed);
      return p + n * uGrow;
    }`;
  const EMBER_R = 0.62, EMBER_BASE = -1.0, EMBER_TIP = 1.2, EMBER_FLAT = 0.74;
  const prof = [], baseTop = EMBER_BASE + EMBER_R;
  for (let i = 0; i <= 10; i++) { const th = i / 10 * Math.PI / 2; prof.push(new T.Vector2(Math.max(0.001, EMBER_R * Math.sin(th)), EMBER_BASE + EMBER_R * (1 - Math.cos(th)))); }
  for (let i = 1; i <= 24; i++) { const v = i / 24; prof.push(new T.Vector2(Math.max(0.001, EMBER_R * Math.pow(Math.cos(v * Math.PI / 2), 1.15)), baseTop + v * (EMBER_TIP - baseTop))); }
  const emberR = (y) => y < baseTop ? Math.sqrt(Math.max(0, EMBER_R * EMBER_R - (baseTop - y) ** 2)) : EMBER_R * Math.pow(Math.cos((y - baseTop) / (EMBER_TIP - baseTop) * Math.PI / 2), 1.15);
  const bodyGeom = new T.LatheGeometry(prof, 40); bodyGeom.scale(1, 1, EMBER_FLAT); bodyGeom.computeVertexNormals();
  const emberBodyMat = new T.ShaderMaterial({
    uniforms: { uTime: time, uGrow: { value: 0 }, uSeed: { value: 0.4 } },
    vertexShader: flicker + `varying vec3 vN; varying vec3 vL;
      void main() { vL = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(flick(position, normal), 1.0); }`,
    fragmentShader: `varying vec3 vN; varying vec3 vL;
      float drop(vec2 p, float b, float t, float w) {
        float v = (p.y - b) / (t - b); if (v < 0.0 || v > 1.0) return 0.0;
        return step(abs(p.x), w * sqrt(min(1.0, v * 3.2)) * pow(1.0 - v, 0.75));
      }
      void main() {
        float d = dot(normalize(vN), normalize(vec3(-0.35, 0.55, 0.76)));
        vec3 c = d > 0.62 ? vec3(0.95, 0.42, 0.24) : (d > -0.1 ? vec3(0.91, 0.314, 0.161) : vec3(0.74, 0.24, 0.12));
        if (vL.z > 0.12) {
          if (drop(vL.xy, -0.95, 0.45, 0.47) > 0.5) c = d > -0.1 ? vec3(0.957, 0.439, 0.118) : vec3(0.8, 0.36, 0.1);
          if (drop(vL.xy, -0.8, 0.05, 0.31) > 0.5) c = vec3(0.996, 0.765, 0.298);
        }
        gl_FragColor = vec4(c, 0.0);
        #include <colorspace_fragment>
      }`,
  });
  const shellMat = (color, grow) => new T.ShaderMaterial({
    side: T.BackSide, uniforms: { uTime: time, uGrow: { value: grow }, uSeed: { value: 0.4 }, uColor: { value: new T.Color(color) } },
    vertexShader: flicker + `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(flick(position, normal), 1.0); }`,
    fragmentShader: `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 0.0);
      #include <colorspace_fragment>
    }`,
  });
  const ember = new T.Group();
  ember.add(new T.Mesh(bodyGeom, emberBodyMat), new T.Mesh(bodyGeom, shellMat(EMBER.rim, 0.07)), new T.Mesh(bodyGeom, shellMat('#1d1d1f', 0.1)));
  const eyes = [], pupils = [];
  {
    const eyeGeom = new T.SphereGeometry(0.2, 20, 14), pupilGeom = new T.SphereGeometry(0.085, 14, 10), glintGeom = new T.SphereGeometry(0.03, 8, 6);
    const whiteMat = paint(EMBER.eye), pupilMat = paint(EMBER.pupil), inkBack = paint(INK, T.BackSide);
    const eyeY = -0.26, front = (x) => Math.sqrt(Math.max(0, emberR(eyeY) ** 2 - x * x)) * EMBER_FLAT;
    for (const sx of [-1, 1]) {
      const e = new T.Group(); const x = sx * 0.21;
      e.position.set(x, eyeY, front(x) - 0.04);
      const white = new T.Mesh(eyeGeom, whiteMat); white.scale.set(1.05, 0.95, 0.6);
      const line = new T.Mesh(eyeGeom, inkBack); line.scale.set(1.17, 1.07, 0.66);
      const pupil = new T.Mesh(pupilGeom, pupilMat); pupil.position.set(0.07, -0.01, 0.1);
      const glint = new T.Mesh(glintGeom, whiteMat); glint.position.set(0.1, 0.03, 0.17);
      e.add(white, line, pupil, glint); ember.add(e); eyes.push(e); pupils.push(pupil, glint);
    }
    const smile = new T.Mesh(new T.TorusGeometry(0.2, 0.028, 8, 24, Math.PI * 0.7), pupilMat);
    smile.rotation.z = Math.PI + Math.PI * 0.15; smile.position.set(0, -0.5, front(0) - 0.02); ember.add(smile);
    const footGeom = new T.SphereGeometry(1, 16, 10), footMat = paint(EMBER.body), footRim = paint(EMBER.rim, T.BackSide);
    for (const sx of [-1, 1]) {
      const f = new T.Mesh(footGeom, footMat); f.scale.set(0.17, 0.1, 0.15); f.position.set(sx * 0.2, -1.03, 0.04);
      const fr = new T.Mesh(footGeom, footRim); fr.scale.set(0.21, 0.135, 0.19); fr.position.copy(f.position);
      ember.add(f, fr);
    }
  }
  scene.add(ember);
  const look = (x, y) => { for (let i = 0; i < pupils.length; i++) { pupils[i].position.x = x * 0.08 + (i % 2 ? 0.03 : 0); pupils[i].position.y = y * 0.06 + (i % 2 ? 0.04 : -0.01); } };
  let nextBlink = 2, blinkT = -1;
  const EMBER_TH = XA.th - 0.55, EMBER_S = 0.42;
  const emberFoot = A.point(RING_R, EMBER_TH).addScaledVector(A.N, 0.19);

  // ---- the last passes: glow, grain and a boiling line ------------------------------------------
  const rt = new T.WebGLRenderTarget(2, 2, { samples: 0, type: renderer.capabilities.isWebGL2 ? T.HalfFloatType : T.UnsignedByteType });
  const rtA = new T.WebGLRenderTarget(2, 2), rtB = new T.WebGLRenderTarget(2, 2);
  const quadVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const pass = (frag, uniforms) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: quadVert, fragmentShader: frag });
  const brightMat = pass(`uniform sampler2D tIn; varying vec2 vUv; void main(){
      vec4 s = texture2D(tIn, vUv); float l = dot(s.rgb, vec3(0.3, 0.55, 0.15));
      gl_FragColor = vec4(min(s.rgb, vec3(1.2)) * clamp(s.a, 0.0, 1.0) * smoothstep(0.45, 1.0, l), 1.0); }`, { tIn: { value: null } });
  const blurMat = pass(`uniform sampler2D tIn; uniform vec2 uDir; varying vec2 vUv; void main(){
      vec3 s = texture2D(tIn, vUv).rgb * 0.227;
      s += (texture2D(tIn, vUv + uDir * 1.38).rgb + texture2D(tIn, vUv - uDir * 1.38).rgb) * 0.316;
      s += (texture2D(tIn, vUv + uDir * 3.23).rgb + texture2D(tIn, vUv - uDir * 3.23).rgb) * 0.070;
      gl_FragColor = vec4(s, 1.0); }`, { tIn: { value: null }, uDir: { value: new T.Vector2() } });
  const postMat = pass(`
      uniform sampler2D tScene, tBloom; uniform float uTime, uBloom; uniform vec2 uRes; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 uv = vUv;
        float step8 = floor(uTime * 8.0);
        uv += (vec2(n(uv * 9.0 + step8), n(uv * 9.0 - step8 + 4.0)) - 0.5) * (1.2 / uRes);
        vec3 c = texture2D(tScene, uv).rgb;
        c += min(texture2D(tBloom, uv).rgb, vec3(0.9)) * uBloom;
        float m = max(c.r, max(c.g, c.b));
        if (m > 0.84) c *= (0.84 + 0.16 * (1.0 - exp(-(m - 0.84) / 0.16))) / m;
        // paper grain, lighter on what is already light, so a lit page stays white
        float g = h(floor(vUv * uRes / 1.5)), lum = dot(c, vec3(0.3, 0.55, 0.15));
        c *= 1.0 - (0.07 - 0.07 * g) * (1.0 - 0.75 * smoothstep(0.5, 0.9, lum));
        vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.45;
        gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
      }`, { tScene: { value: rt.texture }, tBloom: { value: rtA.texture }, uTime: time, uRes: { value: new T.Vector2(1, 1) }, uBloom: { value: 0.8 } });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), postMat);
  const postScene = new T.Scene(); postScene.add(quad);
  const postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function run(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(postScene, postCam); }

  // ---- sizing ---------------------------------------------------------------------------------
  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    let dpr = Math.min(devicePixelRatio || 1, 2);
    if (W * H * dpr * dpr > 3.2e6) dpr = Math.max(1, Math.sqrt(3.2e6 / (W * H)));
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    rt.setSize(Math.round(W * dpr), Math.round(H * dpr));
    rtA.setSize(Math.max(2, Math.round(W * dpr / 4)), Math.max(2, Math.round(H * dpr / 4)));
    rtB.setSize(rtA.width, rtA.height);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    postMat.uniforms.uRes.value.set(W * dpr, H * dpr);
    starMat.uniforms.uPx.value = dpr; dustMat.uniforms.uPx.value = dpr;
  }
  resize(); addEventListener('resize', resize);
  const narrow = () => W < 720;

  // ---- the camera: one pose per beat, eased as the reader scrolls -----------------------------
  // On a wide screen the words are in the right-hand column, so the subject is framed left of
  // centre; on a phone the words sit under the picture, so it is framed high.
  const wantPos = new T.Vector3(), wantLook = new T.Vector3(), curLook = new T.Vector3();
  const UP = new T.Vector3(0, 1, 0), camRight = new T.Vector3(), fwd = new T.Vector3();
  function frame(target, from, side, p) {
    wantPos.copy(from);
    if (narrow()) wantPos.sub(target).multiplyScalar(1.9).add(target);
    fwd.copy(target).sub(wantPos); const dist = fwd.length(); fwd.normalize();
    camRight.copy(fwd).cross(UP).normalize();
    wantLook.copy(target);
    if (narrow()) wantLook.addScaledVector(UP, -dist * 0.13);
    else wantLook.addScaledVector(camRight, side * dist * 0.27);
  }
  const lineView = (X, out, up, along) => X.C.clone().addScaledVector(X.R, out).addScaledVector(X.N, up).addScaledVector(X.T, along);
  const pose = {
    stream(p) { frame(new T.Vector3(-5, 2.6, -6), new T.Vector3(8, 7 + p * 1.5, 24 - p * 2), 1, p); },
    press(p) { frame(XA.C.clone().addScaledVector(XA.N, 0.2), lineView(XA, 8.6 - p * 0.8, 1.5, -4.6), 1, p); },
    torn(p) { frame(XA.C.clone().addScaledVector(XA.N, 0.9), lineView(XA, 8.2, 2.3 - p * 0.4, -4.0 + p * 0.5), 1, p); },
    script(p) { frame(XA.C.clone().addScaledVector(XA.N, 0.1), lineView(XA, 8.4, 1.0, -5.0 + p * 0.6), 1, p); },
    agree(p) { const m = A.g.position.clone().lerp(B.g.position, 0.5).add(new T.Vector3(0, -0.4, 0)); frame(m, m.clone().add(new T.Vector3(7, 3 - p, 28 - p * 2)), 1.2, p); },
  };
  function activeScene() {
    let best = null, bestD = 1e9; const mid = H / 2;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) continue;
      const d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < bestD) { bestD = d; best = { el: s, r }; }
    }
    if (!best) return null;
    return { name: best.el.getAttribute('data-world'), p: Math.min(1, Math.max(0, (mid - best.r.top) / Math.max(1, best.r.height))) };
  }

  // ---- motion ---------------------------------------------------------------------------------
  const ease = (x) => x * x * (3 - 2 * x), cl = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, x) => a + (b - a) * x;
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), P = new T.Vector3(), E = new T.Euler();
  const p0 = new T.Vector3(), p1 = new T.Vector3(), p2 = new T.Vector3(), eIn = new T.Vector3(), eOut = new T.Vector3();
  let streamK = 1, orbitK = 1;
  function animateStream(t, dt, act) {
    const want = act === 'stream' ? 1 : act === 'agree' ? 0.2 : 0.1;
    streamK += (want - streamK) * (1 - Math.exp(-dt * 2.5));
    const shown = Math.round(STREAM * streamK);
    for (let i = 0; i < STREAM; i++) {
      const s = streamSeeds[i];
      if (i >= shown) { M4.makeScale(0, 0, 0); stream.setMatrixAt(i, M4); continue; }
      const u = (t * 0.06 + s.off) % 1;
      const X = A.point(CROSS_R + (i % 3 - 1) * 0.35, s.th, eIn);
      eOut.copy(X).addScaledVector(A.N, -1.9);
      X.addScaledVector(A.N, 2.0);
      let sc = 1;
      if (u < 0.74) {
        const q = ease(u / 0.74);
        p0.copy(SRC); p2.copy(X);
        p1.copy(SRC).lerp(X, 0.55).add(P.set(s.side, s.lift, 0));
        P.copy(p0).multiplyScalar((1 - q) * (1 - q)).addScaledVector(p1, 2 * (1 - q) * q).addScaledVector(p2, q * q);
        sc = 0.25 + 0.75 * cl(q / 0.4);
      } else if (u < 0.88) {
        P.copy(X).lerp(eOut, (u - 0.74) / 0.14);
      } else {
        const q = (u - 0.88) / 0.12;
        P.copy(eOut).addScaledVector(A.N, -q * 0.8); sc = 1 - q;
      }
      // face the camera, turning a little as it flies
      Q.copy(camera.quaternion).multiply(new T.Quaternion().setFromAxisAngle(tmpV.set(0, 0, 1), Math.sin(t * 0.7 + s.spin) * 0.35));
      M4.compose(P, Q, S.setScalar(sc)); stream.setMatrixAt(i, M4);
    }
    stream.instanceMatrix.needsUpdate = true;

    const wantO = act === 'stream' || act === 'agree' ? 1 : 0.35;
    orbitK += (wantO - orbitK) * (1 - Math.exp(-dt * 2.5));
    for (let i = 0; i < ORBIT; i++) {
      const o = orbitSeeds[i], a = o.a + t * 0.07;
      P.set(Math.cos(a) * o.r, Math.sin(a) * o.r, o.z).applyQuaternion(orbitQ);
      Q.copy(camera.quaternion).multiply(new T.Quaternion().setFromAxisAngle(tmpV.set(0, 0, 1), Math.sin(t * 0.4 + o.spin) * 0.3));
      const show = i < Math.round(ORBIT * orbitK) ? 1 : 0;
      M4.compose(P, Q, S.setScalar(show)); orbitPages.setMatrixAt(i, M4);
    }
    orbitPages.instanceMatrix.needsUpdate = true;
  }

  const hidden = () => { stopMark.visible = false; okMark.visible = false; flashWarm.material.uniforms.uA.value = 0; flashRed.material.uniforms.uA.value = 0; meetStar.material.uniforms.uA.value = 0; sparkMat.uniforms.uA.value = 0; };
  const billboard = (m, at) => { m.position.copy(at); m.quaternion.copy(camera.quaternion); };
  let emberHop = 0, emberLookX = 0, emberLookY = 0;
  function animateHeroes(t, dt, act) {
    for (const k in heroFade) heroFade[k] += ((act === k ? 1 : 0) - heroFade[k]) * (1 - Math.exp(-dt * 4));
    for (const k in hero) hero[k].visible = false;
    hidden(); setHot(A, XA, 0, 0); setHot(B, XB, 0, 0);
    let lookAt = null;

    if (heroFade.press > 0.02) {
      // the press: down through the line, held below as a page, then the next
      const c = (t % 6) / 6, m = hero.press, u = m.material.uniforms;
      const h = c < 0.12 ? 1.75 : lerp(1.75, -1.4, ease(cl((c - 0.12) / 0.5)));
      placeOnLine(m, XA, h);
      u.uFade.value = heroFade.press * cl(c / 0.08) * (1 - cl((c - 0.9) / 0.08));
      m.visible = true;
      const inLine = Math.abs(h) < DOC_H / 2 + 0.05 ? 1 : 0;
      setHot(A, XA, inLine * heroFade.press, 0);
      if (inLine) throwSparks(XA, -1, 0.9 * heroFade.press, false);
      lookAt = m.position;
    }
    if (heroFade.torn > 0.02) {
      // the refusal: down to the line, stopped dead with a red flash, pushed back out and away
      const c = (t % 6.5) / 6.5, m = hero.torn, u = m.material.uniforms;
      const STOP = DOC_H / 2 + 0.03, hit = 0.4;
      let h, roll = 0, dim = 1, slide = 0;
      if (c < hit) h = lerp(2.6, STOP, ease(cl((c - 0.06) / (hit - 0.06))));
      else if (c < 0.56) h = STOP + Math.sin((c - hit) * 260) * 0.035 * (1 - (c - hit) / 0.16);
      else { const b = ease(cl((c - 0.56) / 0.36)); h = lerp(STOP, 4.2, b); roll = -b * 2.2; dim = 1 - 0.45 * b; slide = -b * 1.2; }
      placeOnLine(m, XA, h, roll, 1, slide);
      u.uFade.value = heroFade.torn * cl(c / 0.06) * (1 - cl((c - 0.86) / 0.08)); u.uDim.value = dim; u.uSeam.value = 0;
      m.visible = true;
      const f = cl((c - hit) / 0.14);
      const red = c > hit ? (1 - cl((c - hit - 0.1) / 0.3)) : 0;
      setHot(A, XA, (c > hit - 0.05 ? 1 : 0) * heroFade.torn, red * heroFade.torn);
      flashRed.position.copy(XA.C).addScaledVector(XA.R, 0.05); flashRed.quaternion.copy(camera.quaternion);
      flashRed.scale.setScalar(0.5 + f * 1.3); flashRed.material.uniforms.uA.value = f > 0 && f < 1 ? (1 - f) * 1.6 * heroFade.torn : 0;
      if (c > hit && c < 0.84) {
        billboard(stopMark, tmpV.copy(m.position).addScaledVector(XA.T, DOC_W * 0.52).addScaledVector(XA.N, DOC_H * 0.42).addScaledVector(XA.R, 0.15));
        stopMark.scale.setScalar(Math.min(1, (c - hit) * 18) * (1 + 0.15 * Math.sin(t * 9)));
        stopMark.material.uniforms.uFade.value = heroFade.torn; stopMark.visible = true;
      }
      if (c > hit && c < hit + 0.15) throwSparks(XA, (c - hit) * 6.5, heroFade.torn, true);
      emberHop = c > hit && c < hit + 0.08 ? 1 : emberHop;
      lookAt = m.position;
    }
    if (heroFade.script > 0.02) {
      const c = (t % 6.5) / 6.5, m = hero.script, u = m.material.uniforms;
      const h = c < 0.12 ? 1.75 : lerp(1.75, -1.4, ease(cl((c - 0.12) / 0.45)));
      placeOnLine(m, XA, h);
      u.uFade.value = heroFade.script * cl(c / 0.08) * (1 - cl((c - 0.92) / 0.06));
      m.visible = true;
      setHot(A, XA, (Math.abs(h) < DOC_H / 2 + 0.1 ? 1 : 0) * heroFade.script, 0);
      if (Math.abs(h) < DOC_H / 2 + 0.05) throwSparks(XA, -1, 0.8 * heroFade.script, false);
      if (c > 0.62 && c < 0.92) {
        billboard(okMark, tmpV.copy(m.position).addScaledVector(XA.T, DOC_W * 0.52).addScaledVector(XA.N, DOC_H * 0.42).addScaledVector(XA.R, 0.15));
        okMark.scale.setScalar(Math.min(1, (c - 0.62) * 16)); okMark.material.uniforms.uFade.value = heroFade.script; okMark.visible = true;
      }
      lookAt = m.position;
    }
    if (heroFade.agree > 0.02) {
      // two presses, the same document into each; the two pages rise and lie exactly on each other
      const c = (t % 7.5) / 7.5, meet = A.g.position.clone().lerp(B.g.position, 0.5).add(tmpV.set(3.4, 0.2, 3));
      const down = ease(cl((c - 0.06) / 0.34)), rise = ease(cl((c - 0.46) / 0.28));
      [[hero.agreeA, XA, A, -1], [hero.agreeB, XB, B, 1]].forEach(([m, X, Pr, sgn]) => {
        const u = m.material.uniforms;
        placeOnLine(m, X, lerp(1.6, -1.35, down), 0, 1.0);
        u.uMode.value = rise > 0 ? 1 : 0;
        if (rise > 0) {
          const from = m.position.clone();
          m.position.lerpVectors(from, meet, rise).addScaledVector(camRight, sgn * 0.0);
          m.quaternion.slerp(camera.quaternion, rise);
          m.scale.setScalar(lerp(1.0, 1.5, rise));
        }
        u.uFade.value = heroFade.agree * cl(c / 0.06) * (1 - cl((c - 0.93) / 0.06));
        m.visible = true;
        setHot(Pr, X, (c > 0.12 && c < 0.42 ? 1 : 0) * heroFade.agree, 0);
      });
      // the meeting: one page where there were two, and a star where they met
      const f = cl((c - 0.74) / 0.12);
      meetStar.position.copy(meet).addScaledVector(fwd, -0.4); meetStar.quaternion.copy(camera.quaternion);
      meetStar.material.uniforms.uA.value = (c > 0.74 ? (1 - cl((c - 0.8) / 0.12)) * 1.2 : 0) * heroFade.agree;
      meetStar.scale.setScalar(1 + f);
      if (c > 0.76 && c < 0.93) {
        billboard(okMark, tmpV.copy(meet).addScaledVector(camRight, DOC_W * 1.15).add(P.set(0, DOC_H * 0.95, 0)));
        okMark.scale.setScalar(Math.min(1.5, (c - 0.76) * 20)); okMark.material.uniforms.uFade.value = heroFade.agree; okMark.visible = true;
      }
      lookAt = meet;
    }

    // Ember on the ring: watches the document, hops when the press refuses one
    ember.position.copy(emberFoot).addScaledVector(UP, 1.03 * EMBER_S + Math.sin(Math.min(1, emberHop) * Math.PI) * 0.35);
    emberHop = Math.max(0, emberHop - dt * 2.5);
    ember.quaternion.copy(camera.quaternion); ember.scale.setScalar(EMBER_S);
    let lx = 0, ly = 0;
    if (lookAt) {
      tmpV.copy(lookAt).sub(ember.position);
      camRight.setFromMatrixColumn(camera.matrixWorld, 0);
      lx = Math.max(-1, Math.min(1, tmpV.dot(camRight) * 0.8)); ly = Math.max(-1, Math.min(1, tmpV.dot(UP) * 0.6));
    } else { lx = Math.sin(t * 0.5) * 0.6; ly = 0.2; }
    emberLookX += (lx - emberLookX) * (1 - Math.exp(-dt * 6)); emberLookY += (ly - emberLookY) * (1 - Math.exp(-dt * 6));
    look(emberLookX, emberLookY);
    if (blinkT < 0 && t > nextBlink) blinkT = 0;
    let open = 1;
    if (blinkT >= 0) { blinkT += dt; open = Math.max(0.08, Math.abs(1 - blinkT / 0.06)); if (blinkT > 0.12) { blinkT = -1; nextBlink = t + 2 + Math.random() * 3.5; } }
    for (const e of eyes) e.scale.y = open;
  }

  // ---- the frame loop -------------------------------------------------------------------------
  const clock = new T.Clock();
  let running = false, raf = 0, t = 0;
  const onScreen = new Set();
  function render() {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, clock.getDelta());
    t += dt; time.value = t;
    const act = activeScene();
    if (act && pose[act.name]) pose[act.name](act.p);
    const k = 1 - Math.exp(-dt * 2.2);
    camera.position.lerp(wantPos, k);
    curLook.lerp(wantLook, k);
    camera.lookAt(curLook);
    camera.updateMatrixWorld();
    fwd.setFromMatrixColumn(camera.matrixWorld, 2).negate();

    bK += ((act && act.name === 'agree' ? 1 : 0) - bK) * (1 - Math.exp(-dt * 1.6));
    B.g.scale.setScalar(Math.max(0.001, ease(bK))); B.g.visible = bK > 0.01;
    A.planetObj.rotation.y += dt * 0.12; B.planetObj.rotation.y -= dt * 0.1;
    A.dust.rotation.z += dt * 0.03; B.dust.rotation.z -= dt * 0.025;
    srcStar.quaternion.copy(camera.quaternion); srcHalo.quaternion.copy(camera.quaternion);
    srcStar.scale.setScalar(1 + 0.06 * Math.sin(t * 1.3));
    animateStream(t, dt, act ? act.name : '');
    animateHeroes(t, dt, act ? act.name : '');

    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    brightMat.uniforms.tIn.value = rt.texture; run(brightMat, rtA);
    const px = 1 / rtA.width, py = 1 / rtA.height;
    for (const s of [1, 2.2]) {
      blurMat.uniforms.tIn.value = rtA.texture; blurMat.uniforms.uDir.value.set(px * s, 0); run(blurMat, rtB);
      blurMat.uniforms.tIn.value = rtB.texture; blurMat.uniforms.uDir.value.set(0, py * s); run(blurMat, rtA);
    }
    run(postMat, null);
    raf = requestAnimationFrame(render);
  }
  function update() {
    const want = onScreen.size > 0 && !document.hidden;
    canvas.classList.toggle('is-on', onScreen.size > 0);
    if (want && !running) { running = true; clock.getDelta(); if (!raf) raf = requestAnimationFrame(render); }
    if (!want) running = false;
  }
  const io = new IntersectionObserver((es) => {
    for (const e of es) { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); }
    update();
  });
  document.querySelectorAll('.pw-story').forEach((n) => io.observe(n));
  document.addEventListener('visibilitychange', update);

  // first pose without easing, so the first frame is not a long swoop
  const first = activeScene();
  if (first && pose[first.name]) pose[first.name](first.p); else pose.stream(0);
  camera.position.copy(wantPos); curLook.copy(wantLook);
  document.documentElement.classList.add('pw-on');
}
