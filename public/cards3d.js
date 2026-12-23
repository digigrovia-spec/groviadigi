/* Groviadigi "Recent builds" strand.
   Each card is captured to a texture once, then drawn on a WebGL plane. A vertex shader bends
   all planes along one continuous surface (by world x, so neighbouring cards read as one strand):
   the middle swells towards you, the sides fall back, and the strand twists like DNA, harder
   when you scroll fast. Libraries load only when the section is near; if anything fails the
   page keeps the plain HTML cards. */
(() => {
  const THREE_URL = '/vendor/three-r128.min.js';
  // Scroll-aware idle wait: setting up the strand takes a few frames, so it runs between scrolls.
  let lastScroll = 0, lastActive = 0;
  addEventListener("scroll", () => { lastScroll = lastActive = performance.now(); }, { passive: true });
  addEventListener("pointermove", () => { lastActive = performance.now(); }, { passive: true });
  const idleGap = (maxWait = 20000) => new Promise(res => {
    const t0 = performance.now();
    const tick = () => {
      const still = performance.now() - lastScroll > 250;
      if (still || performance.now() - t0 > maxWait) {
        if (window.requestIdleCallback) requestIdleCallback(() => res(), { timeout: 400 }); else setTimeout(res, 16);
      } else setTimeout(tick, 120);
    };
    tick();
  });
  window.GroviaIdleGap = idleGap;
  const load = src => new Promise((ok, fail) => {
    if ([...document.scripts].some(s => s.src === src)) return ok();
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = ok; s.onerror = fail; document.head.appendChild(s);
  });

  function drawOverlay(card, scale) {
    const w = card.offsetWidth, h = card.offsetHeight;
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
    const g = cv.getContext('2d');
    g.scale(scale, scale);
    const pos = el => { let x = 0, y = 0, e = el; while (e && e !== card) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y, el.offsetWidth, el.offsetHeight]; };
    const pill = (x, y, bw, bh, r) => { r = Math.min(r, bw / 2, bh / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + bw, y, x + bw, y + bh, r); g.arcTo(x + bw, y + bh, x, y + bh, r); g.arcTo(x, y + bh, x, y, r); g.arcTo(x, y, x + bw, y, r); g.closePath(); };
    const text = el => {
      const s = getComputedStyle(el), [x, y, , bh] = pos(el);
      g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = s.color; g.textBaseline = 'alphabetic';
      const m = g.measureText(el.textContent), up = m.fontBoundingBoxAscent || parseFloat(s.fontSize), dn = m.fontBoundingBoxDescent || 0;
      g.fillText(el.textContent, x + parseFloat(s.paddingLeft), y + bh / 2 + (up - dn) / 2);
    };
    const bar = card.querySelector('.ui-bar');
    if (bar) {
      const s = getComputedStyle(bar), [x, y, bw, bh] = pos(bar);
      g.fillStyle = s.backgroundColor; g.fillRect(x, y, bw, bh);
      bar.querySelectorAll('i').forEach(d => { const [dx, dy, dw] = pos(d); g.fillStyle = getComputedStyle(d).backgroundColor; g.beginPath(); g.arc(dx + dw / 2, dy + dw / 2, dw / 2, 0, 7); g.fill(); });
      bar.querySelectorAll('span').forEach(text);
    }
    card.querySelectorAll('.case-badge,.card-label').forEach(el => {
      const [x, y, bw, bh] = pos(el);
      if (el.classList.contains('card-label')) {   // box-shadow: 0 8px 24px -10px, drawn from a shape parked off the canvas
        g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24 * scale; g.shadowOffsetX = 5000 * scale; g.shadowOffsetY = 8 * scale;
        pill(x + 10 - 5000, y + 10, bw - 20, Math.max(2, bh - 20), 99); g.fill(); g.restore();
      }
      g.fillStyle = getComputedStyle(el).backgroundColor; pill(x, y, bw, bh, 99); g.fill(); text(el);
    });
    // the .card::after sheen: linear-gradient(115deg, ...)
    const a = 115 * Math.PI / 180, sx = Math.sin(a), sy = -Math.cos(a), len = (Math.abs(w * sx) + Math.abs(h * sy)) / 2;
    const sheen = g.createLinearGradient(w / 2 - sx * len, h / 2 - sy * len, w / 2 + sx * len, h / 2 + sy * len);
    [[0, .18], [.35, 0], [.7, 0], [1, .06]].forEach(([o, v]) => sheen.addColorStop(o, `rgba(255,255,255,${v})`));
    g.fillStyle = sheen; g.fillRect(0, 0, w, h);
    return cv;
  }

  const VERT = `
    #define PI 3.141592653589793
    uniform float uW;      // half the strand's visible width, px
    uniform float uV;      // scroll speed, 0..1
    uniform float uBulge;  // how far the middle swells towards you
    uniform float uFall;   // how far the sides fall back
    varying vec2 vUv;
    varying float vS;
    void main() {
      vUv = uv;
      vec4 w = modelMatrix * vec4(position, 1.0);
      float s = w.x / uW;                       // -1 left edge .. 1 right edge
      vS = s;
      float g = exp(-s * s * 1.7);              // the swell in the middle
      // twist about the strand's own axis: an S at rest, wrung harder at speed
      float side = smoothstep(0.25, 0.95, abs(s)) * sign(s);
      float a = 0.42 * sin(PI * s * 0.85) * (1.0 - 0.45 * g) + 0.95 * uV * side;
      float y = w.y;
      w.y = y * cos(a);
      w.z = y * sin(a);
      // depth: swell forward in the middle, fall back towards the sides
      w.z += uBulge * g - uFall * s * s;
      // a slight rise to the right; at speed the left side lifts and comes towards you
      w.y += 0.035 * w.x;
      float left = (1.0 - smoothstep(-1.0, 0.3, s)) * uV;
      w.y += 0.09 * uW * left;
      w.z += 0.18 * uW * left;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const FRAG = `
    uniform sampler2D uMap;
    uniform sampler2D uVid;   // the card's video, when it has one
    uniform float uHasVid;
    uniform float uVidOn;     // 0 until the video has a frame; the card's own colour shows meanwhile
    uniform vec3 uBg;
    uniform vec4 uVidUV;      // xy: scale, zw: offset, so the video covers the card without stretching
    uniform vec2 uSize;
    uniform float uR;
    varying vec2 vUv;
    varying float vS;
    float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
    void main() {
      vec4 tex = texture2D(uMap, vUv);
      if (uHasVid > 0.5) {
        // the captured card is a transparent overlay (title bar, labels) drawn over the playing video
        vec3 v = mix(uBg, texture2D(uVid, vUv * uVidUV.xy + uVidUV.zw).rgb, uVidOn);
        tex = vec4(v * (1.0 - tex.a) + tex.rgb, 1.0);   // the overlay is premultiplied, so its edges blend cleanly
      }
      vec2 p = (vUv - 0.5) * uSize;
      float d = box(p, uSize * 0.5, uR);
      float a = 1.0 - smoothstep(-1.0, 1.0, d);
      // light falls off towards the far sides; a soft sheen near the top
      float shade = 1.0 - 0.32 * smoothstep(0.35, 1.25, abs(vS));
      vec3 col = tex.rgb * shade + vec3(0.06) * (1.0 - vUv.y) * (1.0 - smoothstep(0.0, 0.8, abs(vS)));
      a *= tex.a * (1.0 - smoothstep(1.35, 1.85, abs(vS)));
      if (a < 0.003) discard;
      gl_FragColor = vec4(col, a);
    }`;

  class Strand {
    constructor(host, cards) { this.host = host; this.cards = cards; this.ready = false; this.failed = false; }

    async init() {
      if (this.ready || this.busy || this.failed) return;
      this.busy = true;
      try {
        await load(THREE_URL);
        if (!window.THREE) throw new Error('libraries missing');
        const T = window.THREE;
        const canvas = document.createElement('canvas');
        canvas.className = 'strand-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        this.renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
        this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        this.renderer.setClearColor(0x000000, 0);
        this.scene = new T.Scene();
        this.camera = new T.PerspectiveCamera(30, 1, 10, 20000);
        this.host.appendChild(canvas);
        this.canvas = canvas;
        await document.fonts.ready;
        await this.capture();
        if (this.failed) { this.busy = false; return; }   // lite mode was switched on meanwhile
        this.layout();
        this.ready = true;
        this.update(0, 0);   // draw once now, so shaders compile here and not when the section scrolls in
        this.host.classList.add('strand-on');
        this.keepWarm();
      } catch (e) {
        this.failed = true;
        if (this.canvas) this.canvas.remove();
      }
      this.busy = false;
    }

    // Laptops with two graphics chips put the fast one to sleep when nothing uses it, and waking it froze the page for most of a
    // second just as the cards scrolled in. Redrawing once a second keeps it awake, until the visitor has been still for a minute.
    keepWarm() {
      if (this.failed) return;
      const now = performance.now();
      if (!document.hidden && now - this.drawnAt > 700 && now - lastActive < 60000) { this.renderer.render(this.scene, this.camera); this.renderer.getContext().flush(); this.drawnAt = now; }   // flush: off screen, the browser would hold the draw back
      setTimeout(() => this.keepWarm(), 800);
    }

    // Draw each card's overlay (title bar, badge, label, sheen) to a texture from the live layout.
    // offset* sizes ignore the scroll transforms, so the live page is only read, never changed.
    async capture() {
      const T = window.THREE;
      const scale = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      const textures = this.cards.map(card => {
        const tex = new T.CanvasTexture(drawOverlay(card, scale));
        tex.premultiplyAlpha = true;
        tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        tex.minFilter = T.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        return tex;
      });
      const old = this.textures; this.textures = textures;
      // one live texture per card video
      if (!this.vids) this.vids = this.cards.map((c, i) => {
        const v = c.querySelector(".card-video");
        if (!v) return null;
        // A plain texture, not THREE.VideoTexture: that one copies every frame of every clip, which is the most
        // expensive thing on the page. Here clips only flag a new frame and pickFrame() decides what is copied.
        const t = new T.Texture(v);
        t.format = T.RGBAFormat;
        if (v.requestVideoFrameCallback) { const seen = () => { t.fresh = true; if (!this.failed) v.requestVideoFrameCallback(seen); }; v.requestVideoFrameCallback(seen); }
        else v.addEventListener('timeupdate', () => { t.fresh = true; });
        t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = false;
        // the first frame is always copied, so a paused clip shows too
        const first = () => { if (this.failed) return; t.needsUpdate = true; const m = this.meshes && this.meshes[i]; if (m) { m.material.uniforms.uVidOn.value = 1; m.material.uniforms.uVidUV.value = this.coverUV(t, m.geometry.parameters.width, m.geometry.parameters.height); } };
        if (v.readyState >= 2) first();
        v.addEventListener('loadeddata', first);
        return t;
      });
      old && old.forEach(t => t.dispose());
    }

    layout() {
      const T = window.THREE;
      const W = this.host.clientWidth, H = this.host.clientHeight;
      this.W = W; this.H = H;
      this.renderer.setSize(W, H, false);
      this.camera.aspect = W / H;
      // one world unit = one CSS pixel at z = 0
      this.camera.position.set(0, 0, (H / 2) / Math.tan((this.camera.fov * Math.PI / 180) / 2));
      this.camera.updateProjectionMatrix();
      const r0 = this.host.getBoundingClientRect();
      const first = this.cards[0];
      const cw = first.offsetWidth, ch = first.offsetHeight;
      const rail = first.parentElement.getBoundingClientRect();
      this.centreY = -((rail.top + rail.height / 2) - (r0.top + H / 2));
      this.xs = this.cards.map(c => c.offsetLeft + c.offsetWidth / 2);
      if (this.meshes) this.meshes.forEach(m => { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); });
      const radius = parseFloat(getComputedStyle(first).borderTopLeftRadius) || 22;
      this.meshes = this.textures.map(tex => {
        const i = this.textures.indexOf(tex), vt = this.vids && this.vids[i];
        const mat = new T.ShaderMaterial({
          vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
          uniforms: {
            uMap: { value: tex }, uSize: { value: new T.Vector2(cw, ch) }, uR: { value: radius },
            uVid: { value: vt || tex }, uHasVid: { value: vt ? 1 : 0 }, uVidUV: { value: this.coverUV(vt, cw, ch) },
            uVidOn: { value: vt && vt.image.readyState >= 2 ? 1 : 0 }, uBg: { value: new T.Color(getComputedStyle(this.cards[i]).backgroundColor) },
            // on narrow screens the curve is spread wider, so a card is bent less and its text stays readable
            uW: { value: W < 700 ? W * 0.9 : W / 2 }, uV: { value: 0 }, uBulge: { value: Math.min(260, W * 0.2) }, uFall: { value: Math.min(420, W * (W < 700 ? 0.22 : 0.32)) },
          },
        });
        const m = new T.Mesh(new T.PlaneGeometry(cw, ch, 64, 16), mat);
        this.scene.add(m);
        return m;
      });
    }

    // UV scale/offset so a video fills a card like object-fit: cover
    coverUV(vt, cw, ch) {
      const T = window.THREE, v = vt && vt.image;
      const out = new T.Vector4(1, 1, 0, 0);
      if (!v || !v.videoWidth) return out;   // set again when the first frame arrives (see capture)
      const A = cw / ch, V = v.videoWidth / v.videoHeight;
      if (V > A) { out.x = A / V; out.z = (1 - out.x) / 2; } else { out.y = V / A; out.w = (1 - out.y) / 2; }
      return out;
    }

    async resize() {
      if (!this.ready) return;
      await this.capture();
      this.layout();
    }

    // slow device: draw at a lower resolution and copy fewer clip frames. Returns false when there is nothing left to lower.
    ease() {
      if (!this.ready || (this.level || 0) >= 2) return false;
      this.level = (this.level || 0) + 1;
      this.renderer.setPixelRatio(Math.min(this.level === 1 ? 1.5 : 1, window.devicePixelRatio || 1));
      this.renderer.setSize(this.W, this.H, false);
      return true;
    }

    // lite mode: drop the WebGL strand and go back to the plain HTML cards
    destroy() {
      this.failed = true; this.ready = false;
      this.host.classList.remove("strand-on");
      if (this.meshes) this.meshes.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
      if (this.textures) this.textures.forEach(t => t.dispose());
      if (this.vids) this.vids.forEach(t => t && t.dispose());
      if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss && this.renderer.forceContextLoss(); }
      if (this.canvas) this.canvas.remove();
    }

    // At most one clip frame is copied per drawn frame. At rest the middle card runs at its full 30 fps and the side cards at about 12;
    // while the strand is moving copies are spaced out, because each one can cost a whole screen refresh on integrated graphics.
    pickFrame() {
      const now = performance.now(), slow = 1 + (this.level || 0) * 0.6; let best = null, wait = 0;
      const mid = (this.moving ? 66 : 30) * slow, side = (this.moving ? 260 : 80) * slow;
      this.meshes.forEach((m, i) => {
        const t = this.vids && this.vids[i];
        if (!t || !t.fresh || t.image.readyState < 2) return;
        const x = Math.abs(m.position.x), late = (now - (t.last || 0)) / (x < m.geometry.parameters.width * 0.55 ? mid : side);
        if (x < this.W * 1.1 && late >= 1 && late > wait) { best = t; wait = late; }
      });
      if (best) { best.fresh = false; best.last = now; best.needsUpdate = true; }
    }

    // shift: how far the strand has slid (px); v: scroll speed 0..1; scrolling: the page itself is moving
    update(shift, v, scrolling) {
      if (!this.ready) return;
      const x0 = this.xs[0], now = performance.now();
      if (scrolling) this.movedAt = now;
      this.moving = now - (this.movedAt || -1e4) < 160;
      this.meshes.forEach((m, i) => {
        m.position.set(this.xs[i] - x0 - shift, this.centreY, 0);
        m.renderOrder = -Math.abs(this.xs[i] - x0 - shift);   // nearer cards drawn last
        m.material.uniforms.uV.value = v;
      });
      this.pickFrame();
      this.renderer.render(this.scene, this.camera);
      this.drawnAt = now;
    }
  }
  window.GroviaStrand = Strand;
})();
