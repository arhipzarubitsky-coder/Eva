// LightRays — порт React-компонента на чистый WebGL (без React и OGL).
// Использование: LightRays(canvas, { raysOrigin, raysColor, raysSpeed, ... })
function LightRays(canvas, opts = {}) {
  const o = Object.assign({
    raysOrigin: 'top-center',
    raysColor: '#ffffff',
    raysSpeed: 1,
    lightSpread: 0.5,
    rayLength: 3,
    glow: 0.6,
    haze: 0.25,
    followMouse: true,
    mouseInfluence: 0.1,
    fadeDistance: 1.0,
    distortion: 0.0
  }, opts);

  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true });
  if (!gl) return { reveal() {} };

  const vert = `
    attribute vec2 position;
    varying vec2 vUv;
    void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }`;

  const frag = `
    precision highp float;
    uniform float iTime;
    uniform vec2  iResolution;
    uniform vec2  rayPos;
    uniform vec2  rayDir;
    uniform vec3  raysColor;
    uniform float raysSpeed;
    uniform float lightSpread;
    uniform float rayLength;
    uniform float fadeDistance;
    uniform float distortion;
    uniform float glow;
    uniform float haze;
    uniform vec2  mousePos;
    uniform float mouseInfluence;
    uniform float intro;

    float rayStrength(vec2 src, vec2 refDir, vec2 coord, float seedA, float seedB, float speed) {
      vec2 toCoord = coord - src;
      vec2 dirNorm = normalize(toCoord);
      float cosAngle = dot(dirNorm, refDir);
      float a = cosAngle + distortion * sin(iTime * 2.0 + length(toCoord) * 0.01) * 0.2;
      float spread = pow(max(a, 0.0), 1.0 / max(lightSpread, 0.001));
      float dist = length(toCoord);
      float maxDist = iResolution.x * rayLength * intro;
      float lengthFalloff = clamp((maxDist - dist) / max(maxDist, 1.0), 0.0, 1.0);
      float fade = clamp((iResolution.x * fadeDistance - dist) / (iResolution.x * fadeDistance), 0.5, 1.0);
      float base = clamp(
        (0.45 + 0.15 * sin(a * seedA + iTime * speed)) +
        (0.3  + 0.2  * cos(-a * seedB + iTime * speed)), 0.0, 1.0);
      return base * lengthFalloff * fade * spread;
    }

    void main() {
      vec2 coord = vec2(gl_FragCoord.x, iResolution.y - gl_FragCoord.y);
      vec2 dir = rayDir;
      if (mouseInfluence > 0.0) {
        vec2 m = mousePos * iResolution.xy;
        dir = normalize(mix(rayDir, normalize(m - rayPos), mouseInfluence));
      }
      float r1 = rayStrength(rayPos, dir, coord, 36.2214, 21.11349, 1.5 * raysSpeed);
      float r2 = rayStrength(rayPos, dir, coord, 22.3991, 18.0234, 1.1 * raysSpeed);
      vec3 col = vec3(r1 * 0.5 + r2 * 0.4);

      // glow: мягкое свечение у источника
      float d = length((coord - rayPos) / iResolution.x);
      col += glow * 0.55 * exp(-d * 3.2);

      // haze: лёгкая дымка по всему кадру
      col += haze * 0.18 * (1.0 - coord.y / iResolution.y);

      float b = 1.0 - coord.y / iResolution.y;
      col.r *= 0.1 + b * 0.8;
      col.g *= 0.3 + b * 0.6;
      col.b *= 0.5 + b * 0.5;

      col *= raysColor * intro;
      gl_FragColor = vec4(col, clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0));
    }`;

  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'position');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = name => gl.getUniformLocation(prog, name);
  const hex = h => {
    const c = h.replace('#', '');
    const n = parseInt(c.length === 3 ? c.replace(/./g, x => x + x) : c, 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  };

  gl.uniform3fv(u('raysColor'), hex(o.raysColor));
  gl.uniform1f(u('raysSpeed'), o.raysSpeed);
  gl.uniform1f(u('lightSpread'), o.lightSpread);
  gl.uniform1f(u('rayLength'), o.rayLength);
  gl.uniform1f(u('fadeDistance'), o.fadeDistance);
  gl.uniform1f(u('distortion'), o.distortion);
  gl.uniform1f(u('glow'), o.glow);
  gl.uniform1f(u('haze'), o.haze);
  gl.uniform1f(u('mouseInfluence'), o.followMouse ? o.mouseInfluence : 0);

  // Точка и направление лучей по raysOrigin
  function anchor(w, h) {
    const out = 0.2;
    switch (o.raysOrigin) {
      case 'top-left':     return [[0, -out * h], [0, 1]];
      case 'top-right':    return [[w, -out * h], [0, 1]];
      case 'left':         return [[-out * w, 0.5 * h], [1, 0]];
      case 'right':        return [[(1 + out) * w, 0.5 * h], [-1, 0]];
      case 'bottom-left':  return [[0, (1 + out) * h], [0, -1]];
      case 'bottom-center':return [[0.5 * w, (1 + out) * h], [0, -1]];
      case 'bottom-right': return [[w, (1 + out) * h], [0, -1]];
      default:             return [[0.5 * w, -out * h], [0, 1]]; // top-center
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1); // лучи мягкие — 1x достаточно
    const w = canvas.clientWidth * dpr, h = canvas.clientHeight * dpr;
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u('iResolution'), w, h);
    const [p, d] = anchor(w, h);
    gl.uniform2f(u('rayPos'), p[0], p[1]);
    gl.uniform2f(u('rayDir'), d[0], d[1]);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // Мышь (с плавным следованием)
  const mouse = { x: 0.5, y: 0.5 }, smooth = { x: 0.5, y: 0.5 };
  if (o.followMouse) {
    window.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width;
      mouse.y = (e.clientY - r.top) / r.height;
    });
  }

  // Плавное «открытие» лучей
  let introStart = null, introDur = 2600;
  const easeOut = t => 1 - Math.pow(1 - t, 4);

  function frame(now) {
    if (canvas.offsetParent === null && introStart !== null) return; // фон скрыт — останавливаемся
    smooth.x = smooth.x * 0.92 + mouse.x * 0.08;
    smooth.y = smooth.y * 0.92 + mouse.y * 0.08;
    gl.uniform2f(u('mousePos'), smooth.x, smooth.y);
    gl.uniform1f(u('iTime'), now * 0.001);
    const k = introStart === null ? 0 : easeOut(Math.min((now - introStart) / introDur, 1));
    gl.uniform1f(u('intro'), k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    reveal() { introStart = performance.now(); }
  };
}
