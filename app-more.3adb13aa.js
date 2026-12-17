(function(){const c={dark:{"--rc-base":"#1d1c22","--rc-shadow":"0 22px 44px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)","--rc-ink":"#f4f4f5","--rc-muted":"rgba(244, 244, 245, 0.6)","--rc-tile":"linear-gradient(180deg, #3a3644 0%, #27242f 100%)","--rc-tile-edge":"rgba(255, 255, 255, 0.07)","--rc-tile-highlight":"rgba(255, 255, 255, 0.12)","--rc-tile-shadow":"0 4px 10px -4px rgba(0, 0, 0, 0.7)","--rc-rim":"rgba(255, 255, 255, 0.07)","--rc-rim-highlight":"rgba(255, 255, 255, 0.1)"},light:{"--rc-base":"#e7e7ea","--rc-shadow":"0 22px 44px -22px rgba(24, 24, 27, 0.3), 0 6px 16px -10px rgba(24, 24, 27, 0.16)","--rc-ink":"#18181b","--rc-muted":"rgba(24, 24, 27, 0.6)","--rc-tile":"linear-gradient(180deg, #ffffff 0%, #f6f6f8 100%)","--rc-tile-edge":"rgba(24, 24, 27, 0.08)","--rc-tile-highlight":"rgba(255, 255, 255, 1)","--rc-tile-shadow":"0 4px 10px -5px rgba(24, 24, 27, 0.25)","--rc-rim":"rgba(24, 24, 27, 0.08)","--rc-rim-highlight":"rgba(255, 255, 255, 0.8)"}},x=900,I=1.2,k=1400,X=.35,G=`#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,F=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uVideo;
uniform sampler2D uCam;
uniform vec4 uVideoMap;
uniform vec4 uCamMap;
uniform vec2 uWeights;
uniform vec2 uLod;
float level(sampler2D source) {
  vec3 mean = pow(textureLod(source, vec2(0.5), 14.0).rgb, vec3(2.2));
  return pow(dot(mean, vec3(0.2126, 0.7152, 0.0722)), 1.0 / 2.2);
}
void main() {
  vec3 color = vec3(0.0);
  float mean = 0.0;
  if (uWeights.x > 0.0) {
    color += textureLod(uVideo, vUv * uVideoMap.xy + uVideoMap.zw, uLod.x).rgb * uWeights.x;
    mean += level(uVideo) * uWeights.x;
  }
  if (uWeights.y > 0.0) {
    color += textureLod(uCam, vUv * uCamMap.xy + uCamMap.zw, uLod.y).rgb * uWeights.y;
    mean += level(uCam) * uWeights.y;
  }
  fragColor = vec4(color, mean);
}`,B=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTexture;
uniform vec2 uStep;
uniform float uSigma;
void main() {
  vec4 sum = texture(uTexture, vUv);
  if (uSigma < 0.35) {
    fragColor = sum;
    return;
  }
  float falloff = -0.5 / (uSigma * uSigma);
  int radius = int(min(ceil(uSigma * 2.8), 40.0));
  float total = 1.0;
  for (int i = 1; i <= 40; i++) {
    if (i > radius) break;
    float offset = float(i);
    float weight = exp(offset * offset * falloff);
    sum += (texture(uTexture, vUv + uStep * offset) + texture(uTexture, vUv - uStep * offset)) * weight;
    total += 2.0 * weight;
  }
  fragColor = sum / total;
}`,H=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uEnv;
uniform vec2 uEnvSize;
uniform vec2 uSize;
uniform float uRadius;
uniform float uScale;
uniform mat3 uRotate;
uniform float uCapture;
uniform float uBlur;
uniform float uRough;
uniform float uMetal;
uniform vec3 uTint;
uniform float uGray;
uniform float uWarp;
uniform float uWarpScale;
uniform float uShine;
uniform float uBevel;
uniform float uGlare;
uniform vec2 uPointer;
uniform float uTheme;

const float VIEW = ${x.toFixed(1)};
const float OVERSCAN = ${I.toFixed(2)};
const float CONTENT = 46.0;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

vec3 gradientNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 ga = hash2(i);
  vec2 gb = hash2(i + vec2(1.0, 0.0));
  vec2 gc = hash2(i + vec2(0.0, 1.0));
  vec2 gd = hash2(i + vec2(1.0, 1.0));
  float va = dot(ga, f);
  float vb = dot(gb, f - vec2(1.0, 0.0));
  float vc = dot(gc, f - vec2(0.0, 1.0));
  float vd = dot(gd, f - vec2(1.0, 1.0));
  float k = va - vb - vc + vd;
  float value = va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * k;
  vec2 slope = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd) + du * (u.yx * k + vec2(vb, vc) - va);
  return vec3(value, slope);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float erf(float x) {
  float x2 = x * x;
  return sign(x) * sqrt(1.0 - exp(-x2 * (1.2732395 + 0.147 * x2) / (1.0 + 0.147 * x2)));
}

float band(float x, float halfWidth, float sigma) {
  float s = 1.4142136 * max(sigma, 0.0001);
  return 0.5 * (erf((x + halfWidth) / s) - erf((x - halfWidth) / s));
}

float strip(vec2 q, vec2 center, vec2 dir, float halfWidth, vec2 sigma) {
  vec2 normal = vec2(-dir.y, dir.x);
  return band(dot(q - center, normal), halfWidth, length(sigma * normal));
}

const vec2 SWEEP = vec2(0.5, 0.86);
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

float softbox(vec2 q, vec2 sigma) {
  float key = strip(q, vec2(-0.1, -0.16), normalize(SWEEP), 0.022, sigma + 0.018);
  float top = band(q.y + 0.6, 0.12, sigma.y + 0.05);
  float side = band(q.x - 0.46, 0.05, sigma.x + 0.05);
  return key + top * 0.8 + side * 0.35;
}

float room(vec2 q, vec2 sigma) {
  float fall = smoothstep(-0.55, 0.5, q.y);
  float flag = strip(q, vec2(0.24, -0.02), normalize(SWEEP), 0.09, sigma + 0.08);
  return mix(0.85, 0.12, fall) * (1.0 - 0.6 * flag);
}

vec4 sampleEnv(vec2 uv) {
  vec2 st = uv * uEnvSize - 0.5;
  vec2 i = floor(st);
  vec2 f = st - i;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 c0 = (i + 0.5 + w1 / g0 - 1.0) / uEnvSize;
  vec2 c1 = (i + 0.5 + w3 / g1 + 1.0) / uEnvSize;
  vec4 a = texture(uEnv, c0) * g0.x + texture(uEnv, vec2(c1.x, c0.y)) * g1.x;
  vec4 b = texture(uEnv, vec2(c0.x, c1.y)) * g0.x + texture(uEnv, c1) * g1.x;
  return a * g0.y + b * g1.y;
}

vec3 toLinear(vec3 c) {
  return pow(max(c, 0.0), vec3(2.2));
}

void main() {
  vec2 p = vec2(vUv.x - 0.5, 0.5 - vUv.y) * uSize;
  vec2 halfSize = uSize * 0.5;
  float r = min(uRadius, min(halfSize.x, halfSize.y));
  vec2 corner = abs(p) - halfSize + r;
  vec2 side = vec2(p.x >= 0.0 ? 1.0 : -1.0, p.y >= 0.0 ? 1.0 : -1.0);
  float d;
  vec2 outward;
  if (corner.x > 0.0 && corner.y > 0.0) {
    d = length(corner) - r;
    outward = normalize(corner) * side;
  } else if (corner.x > corner.y) {
    d = corner.x - r;
    outward = vec2(side.x, 0.0);
  } else {
    d = corner.y - r;
    outward = vec2(0.0, side.y);
  }
  float coverage = clamp(0.5 - d * uScale, 0.0, 1.0);

  float chamferWidth = min(uBevel, max(r, 1.0));
  float chamfer = chamferWidth > 0.01 ? 1.0 - smoothstep(0.0, chamferWidth, -d) : 0.0;
  vec2 slope = outward * chamfer;

  vec2 wp = p / (220.0 * uWarpScale);
  vec3 w1 = gradientNoise(wp);
  vec3 w2 = gradientNoise(wp * 2.07 + 13.7);
  vec2 ripple = (w1.yz + w2.yz * 0.5) * uWarp;
  slope += ripple * 0.008;

  float grain = valueNoise(vec2(p.x * 0.008, p.y * 0.55)) * 0.45 + valueNoise(vec2(p.x * 0.019 + 3.7, p.y * 0.23)) * 0.35 + valueNoise(vec2(p.x * 0.004 + 9.2, p.y * 0.09)) * 0.2;
  float brush = uRough * uRough;
  slope.y += (grain - 0.5) * brush * 0.004;

  vec3 normal = uRotate * normalize(vec3(slope, 1.0));
  vec3 position = uRotate * vec3(p, 0.0);
  vec3 view = normalize(position - vec3(0.0, 0.0, VIEW));
  vec3 bounce = reflect(view, normal);
  vec2 q = bounce.xy / max(bounce.z, 0.2);

  vec2 footprint = fwidth(q);
  vec2 sigma = sqrt(vec2(uBlur / VIEW) * vec2(uBlur / VIEW) + footprint * footprint * 0.5);
  sigma += vec2(0.004, 0.05) * uRough;

  vec2 shift = clamp((q - p / VIEW) * CONTENT + ripple * 10.0, -uSize, uSize);
  vec2 cp = (p + shift) / (uSize * OVERSCAN);
  vec4 reflected = uCapture > 0.0 ? sampleEnv(vec2(0.5 + cp.x, 0.5 - cp.y)) : vec4(0.0, 0.0, 0.0, 1.0);
  vec3 captured = toLinear(reflected.rgb) * (0.5 / max(pow(reflected.a, 2.2), 0.02));
  captured = mix(vec3(dot(captured, LUMA)), captured, 1.0 - uGray);
  captured = pow(max(captured * 1.2, 0.0), vec3(mix(2.0, 1.5, uTheme)));

  vec3 scene = mix(vec3(room(q, sigma)), captured, uCapture * (1.0 - chamfer) * mix(1.0, 0.6, uTheme));
  scene *= 1.0 + (grain - 0.5) * brush * 0.3;

  vec2 toPointer = (uPointer - p) / (120.0 + uBlur * 4.0);
  vec2 spread = toPointer * vec2(1.0, 1.0 / (1.0 + 2.5 * uRough));
  float reach = dot(spread, spread);
  float glint = max(1.0 + 3.0 * dot(slope, toPointer), 0.0);
  float glare = (exp(-reach * 1.6) + exp(-reach * 0.35) * 0.15) * glint * uGlare * (1.0 + 0.8 * (grain - 0.5) * brush);
  float highlight = (softbox(q, sigma) * uShine + glare) * mix(0.4, 1.0, uMetal);

  vec3 dark = vec3(0.005, 0.005, 0.006) + uTint * (scene * 0.05 * uMetal + highlight * 0.36);
  vec3 light = uTint * (vec3(0.83, 0.83, 0.85) * (1.0 - 0.45 * uMetal * (1.0 - clamp(scene, 0.0, 1.0))) + highlight * 0.35);
  vec3 color = mix(dark, light, uTheme);
  color = min(color, 0.7) + 0.3 * (1.0 - exp(-max(color - 0.7, 0.0) / 0.3));
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));

  color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  color = clamp(color, 0.0, 1.0);
  fragColor = vec4(color * coverage, coverage);
}`,_=(s,t,i)=>Math.min(i,Math.max(t,s)),Y=s=>typeof s=="number"?`${s}px`:s,o1=s=>{const t=String(s||"").trim(),i=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(t);if(i){const p=i[1].length===3?i[1].replace(/./g,E=>E+E):i[1];return[0,2,4].map(E=>parseInt(p.slice(E,E+2),16)/255)}const f=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(t);return f?[f[1],f[2],f[3]].map(p=>_(parseFloat(p)/255,0,1)):[1,1,1]},j=(s,t,i)=>{const f=s.createShader(t);return f?(s.shaderSource(f,i),s.compileShader(f),s.getShaderParameter(f,s.COMPILE_STATUS)?f:(console.error(s.getShaderInfoLog(f)),s.deleteShader(f),null)):null},Z=(s,t)=>{const i=j(s,s.VERTEX_SHADER,G),f=j(s,s.FRAGMENT_SHADER,t),p=i&&f?s.createProgram():null;if(!i||!f||!p)return i&&s.deleteShader(i),f&&s.deleteShader(f),null;if(s.attachShader(p,i),s.attachShader(p,f),s.bindAttribLocation(p,0,"aPosition"),s.linkProgram(p),s.deleteShader(i),s.deleteShader(f),!s.getProgramParameter(p,s.LINK_STATUS))return console.error(s.getProgramInfoLog(p)),s.deleteProgram(p),null;const E={},N=s.getProgramParameter(p,s.ACTIVE_UNIFORMS);for(let e=0;e<N;e++){const a=s.getActiveUniform(p,e);a&&(E[a.name]=s.getUniformLocation(p,a.name))}return{program:p,uniforms:E}},D=(s,t,i,f)=>{const p=s/Math.max(1,t),E=p>i?i/p:1,N=p>i?1:p/i,e=f?-E:E;return[e,-N,.5-e*.5,.5+N*.5]},C=(s,t,i,f)=>{const p=s/Math.max(1,t),E=s*(p>f?f/p:1);return Math.max(0,Math.log2(Math.max(1,E/Math.max(1,i)))-.5)},b=s=>{const t=s.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"default"});if(!t)return null;const i=Z(t,F),f=Z(t,B),p=Z(t,H);if(!i||!f||!p){for(const o of[i,f,p])o&&t.deleteProgram(o.program);return null}const E=(o,u)=>{const L=t.createTexture();return t.bindTexture(t.TEXTURE_2D,L),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,o?t.LINEAR_MIPMAP_LINEAR:t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,u),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,u),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array([0,0,0,255])),L},N=()=>{const o=E(!1,t.MIRRORED_REPEAT),u=t.createFramebuffer();return t.bindFramebuffer(t.FRAMEBUFFER,u),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,o,0),t.bindFramebuffer(t.FRAMEBUFFER,null),{texture:o,framebuffer:u,width:1,height:1}},e=(o,u,L)=>{o.width===u&&o.height===L||(o.width=u,o.height=L,t.bindTexture(t.TEXTURE_2D,o.texture),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,u,L,0,t.RGBA,t.UNSIGNED_BYTE,null))},a=t.createVertexArray();t.bindVertexArray(a);const r=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,r),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.disable(t.BLEND),t.disable(t.DEPTH_TEST);const n={video:E(!0,t.CLAMP_TO_EDGE),cam:E(!0,t.CLAMP_TO_EDGE)},l=N(),m=N(),A=N(),M=new Float32Array(9),S=(o,u)=>(t.bindFramebuffer(t.FRAMEBUFFER,o?o.framebuffer:null),t.viewport(0,0,o?o.width:s.width,o?o.height:s.height),t.useProgram(u.program),u.uniforms),w=(o,u)=>{t.activeTexture(t.TEXTURE0+o),t.bindTexture(t.TEXTURE_2D,u)};return{upload:(o,u)=>{try{return t.bindTexture(t.TEXTURE_2D,n[o]),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,u),t.generateMipmap(t.TEXTURE_2D),!0}catch{return!1}},renderEnv:({width:o,height:u,scale:L,blur:e1,roughness:t1,video:W,cam:U})=>{const a1=_(2.5/Math.max(e1,.01),.12,L),R=Math.max(8,Math.ceil(o*I*a1)),Q=Math.max(8,Math.ceil(u*I*a1));e(l,R,Q),e(m,R,Q),e(A,R,Q);const J=o/Math.max(1,u),n1=1-(1-W.mix)*(1-U.mix),z=n1>0?U.mix/n1:0;let h=S(l,i);w(0,n.video),w(1,n.cam),t.uniform1i(h.uVideo,0),t.uniform1i(h.uCam,1),t.uniform4fv(h.uVideoMap,W.ready?D(W.width,W.height,J,!1):[1,1,0,0]),t.uniform4fv(h.uCamMap,U.ready?D(U.width,U.height,J,!0):[1,1,0,0]),t.uniform2f(h.uWeights,W.ready&&n1>0?1-z:0,U.ready?z:0),t.uniform2f(h.uLod,W.ready?C(W.width,W.height,R,J):0,U.ready?C(U.width,U.height,R,J):0),t.drawArrays(t.TRIANGLES,0,3),h=S(m,f),w(0,l.texture),t.uniform1i(h.uTexture,0),t.uniform2f(h.uStep,1/R,0),t.uniform1f(h.uSigma,e1*a1),t.drawArrays(t.TRIANGLES,0,3),h=S(A,f),w(0,m.texture),t.uniform1i(h.uTexture,0),t.uniform2f(h.uStep,0,1/Q),t.uniform1f(h.uSigma,(e1*(1+1.5*t1)+10*t1)*a1),t.drawArrays(t.TRIANGLES,0,3)},renderPlate:({width:o,height:u,rotateX:L,rotateY:e1,capture:t1,glare:W,pointerX:U,pointerY:a1,settings:R})=>{const Q=Math.cos(L),J=Math.sin(L),n1=Math.cos(e1),z=Math.sin(e1);M.set([n1,J*z,-Q*z,0,Q,J,z,-J*n1,Q*n1]);const h=S(null,p);w(0,A.texture),t.uniform1i(h.uEnv,0),t.uniform2f(h.uEnvSize,A.width,A.height),t.uniform2f(h.uSize,o,u),t.uniform1f(h.uRadius,R.radius),t.uniform1f(h.uScale,s.width/Math.max(1,o)),t.uniformMatrix3fv(h.uRotate,!1,M),t.uniform1f(h.uCapture,t1),t.uniform1f(h.uBlur,R.blurStrength),t.uniform1f(h.uRough,R.roughness),t.uniform1f(h.uMetal,R.metalness),t.uniform3fv(h.uTint,R.tint),t.uniform1f(h.uGray,R.grayscale),t.uniform1f(h.uWarp,R.warp),t.uniform1f(h.uWarpScale,R.warpScale),t.uniform1f(h.uShine,R.shine),t.uniform1f(h.uBevel,R.bevel),t.uniform1f(h.uGlare,W),t.uniform2f(h.uPointer,U,a1),t.uniform1f(h.uTheme,R.theme),t.drawArrays(t.TRIANGLES,0,3)},dispose:()=>{if(!t.isContextLost()){for(const o of[l,m,A])t.deleteFramebuffer(o.framebuffer),t.deleteTexture(o.texture);t.deleteTexture(n.video),t.deleteTexture(n.cam),t.deleteBuffer(r),t.deleteVertexArray(a);for(const o of[i,f,p])t.deleteProgram(o.program)}}}},$={badge:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/></svg>'};function q(s,t={}){const i=Object.assign({name:"Alexander Doe",role:"Senior Developer",badge:"Verified",status:"Active",statusColor:"#22c55e",idLabel:"ID number",idValue:"8901 2345 6789",tileIcon:"",content:null,theme:"dark",videoSrc:"",tint:"#ffffff",metalness:1,roughness:.3,blurStrength:6,grayscale:1,warp:.6,warpScale:1,shine:1,bevel:3,glare:.5,enableTilt:!0,tiltStrength:12,pointer:!0,intro:!0,width:320,height:500,radius:24,maxDpr:2,className:""},t),f=i.theme==="light"?"light":"dark",p={tint:o1(i.tint).map(v=>Math.pow(v,2.2)),metalness:_(i.metalness,0,1),roughness:_(i.roughness,0,1),blurStrength:_(i.blurStrength,0,40),grayscale:_(i.grayscale,0,1),warp:_(i.warp,0,2),warpScale:_(i.warpScale,.2,4),shine:_(i.shine,0,3),bevel:_(i.bevel,0,16),glare:_(i.glare,0,1),enableTilt:i.enableTilt,tiltStrength:_(i.tiltStrength,0,45),radius:Math.max(0,i.radius),theme:f==="light"?1:0,intro:i.intro},E={current:p},N=Math.max(0,i.radius),e=document.createElement("div");e.className=`reflective-card ${i.className}`.trim();const a={...c[f],"--rc-width":Y(i.width),"--rc-height":Y(i.height),"--rc-radius":`${N}px`,"--rc-pad":`${Math.round(_(N*.8,16,22))}px`,"--rc-tile-radius":`${Math.round(_(N*.5,8,14))}px`,"--rc-status":i.statusColor};for(const v in a)e.style.setProperty(v,a[v]);const r=i.content??`
    ${i.badge||i.status?`
      <div class="reflective-card__header">
        ${i.badge?`<span class="reflective-card__badge">${$.badge}${i.badge}</span>`:""}
        ${i.status?`<span class="reflective-card__status"><span class="reflective-card__dot"></span>${i.status}</span>`:""}
      </div>`:""}
    <div class="reflective-card__identity">
      ${i.name?`<h3 class="reflective-card__name">${i.name}</h3>`:""}
      ${i.role?`<p class="reflective-card__role">${i.role}</p>`:""}
    </div>
    ${i.idLabel||i.idValue?`
      <div class="reflective-card__footer">
        <div class="reflective-card__id">
          ${i.idLabel?`<span class="reflective-card__label">${i.idLabel}</span>`:""}
          ${i.idValue?`<span class="reflective-card__value">${i.idValue}</span>`:""}
        </div>
        ${i.tileIcon?`<span class="reflective-card__tile">${i.tileIcon}</span>`:""}
      </div>`:""}`;e.innerHTML=`
    <div class="reflective-card__body">
      <canvas class="reflective-card__canvas" aria-hidden="true"></canvas>
      <div class="reflective-card__content">${r}</div>
      <span class="reflective-card__rim"></span>
    </div>
    <video class="reflective-card__media" muted loop playsinline crossorigin="anonymous" aria-hidden="true"></video>
    <video class="reflective-card__media" muted playsinline aria-hidden="true"></video>`,s.appendChild(e);const n=e.querySelector(".reflective-card__body"),l=e.querySelector("canvas"),[m,A]=e.querySelectorAll("video"),M=window.matchMedia("(prefers-reduced-motion: reduce)").matches;p.intro&&!M&&(e.style.setProperty("--rc-presence","0"),e.style.setProperty("--rc-lift","14px"));const S=b(l),w={p:0,v:0,target:0},P={p:0,v:0,target:0},O={p:0,target:0},K={x:0,y:0},d={width:n.offsetWidth,height:n.offsetHeight,scale:1},o=v=>({element:v,src:"",time:-1,ready:!1,failed:!1,width:0,height:0,mix:0}),u={video:o(m),cam:o(A)};let L=1,e1=0,t1=0,W=null,U=0,a1=0,R=!0,Q=document.visibilityState!=="hidden",J=!1,n1="",z=!1,h=!1,u1=!1;const v1=()=>{const{enableTilt:v,tiltStrength:g}=E.current,T=v&&!M?g:0,y=e.style;y.setProperty("--rc-rotate-x",`${(P.p*T).toFixed(3)}deg`),y.setProperty("--rc-rotate-y",`${(-w.p*T).toFixed(3)}deg`);const V=1-Math.pow(1-L,3);y.setProperty("--rc-presence",V.toFixed(4)),y.setProperty("--rc-lift",`${((1-V)*14).toFixed(2)}px`)},h1=(v,g)=>{const T=g.element,y=T.srcObject?"stream":T.currentSrc;if(y!==g.src&&(g.src=y,g.failed=!1,g.time=-1),!y)return g.ready=!1,!1;if(T.error)return g.failed=!0,!1;if(T.readyState<2||!T.videoWidth)return!1;const V=T.currentTime;return g.ready&&V===g.time?!1:!S||!S.upload(v,T)?(g.failed=!0,!1):(g.time=V,g.width=T.videoWidth,g.height=T.videoHeight,g.ready=!0,!0)},_1=(v,g)=>{const T=v.ready&&!v.failed&&v.src?1:0,y=v.mix;return v.mix+=(T-v.mix)*(1-Math.exp(-g/X)),Math.abs(T-v.mix)<.002&&(v.mix=T),v.mix!==y};let f1=!1;const E1=()=>{d.width=n.offsetWidth,d.height=n.offsetHeight,d.scale=Math.min(window.devicePixelRatio||1,i.maxDpr);const v=Math.max(1,Math.round(d.width*d.scale)),g=Math.max(1,Math.round(d.height*d.scale));(l.width!==v||l.height!==g)&&(l.width=v,l.height=g),z=!0},g1=()=>{f1=!0,s1()},x1=v=>{if(U=0,f1&&(f1=!1,E1()),J)return;const g=Math.min(.05,(v-a1)/1e3||0);a1=v;const T=v<t1||h,y=T?24:120,V=T?9:16,l1=Math.max(1,Math.ceil(g/(1/120))),d1=g/l1;for(let r1=0;r1<l1;r1++)for(const i1 of[w,P])i1.v+=(y*(i1.target-i1.p)-V*i1.v)*d1,i1.p+=i1.v*d1;const w1=O.target>O.p?.18:T?.9:.45;O.p+=(O.target-O.p)*(1-Math.exp(-g/w1)),L<1&&(L=_((v-e1)/650,0,1));const b1=Math.abs(w.target-w.p)>5e-4||Math.abs(P.target-P.p)>5e-4||Math.abs(w.v)>5e-4||Math.abs(P.v)>5e-4||Math.abs(O.target-O.p)>.002||L<1;b1||(w.p=w.target,P.p=P.target,w.v=0,P.v=0,O.p=O.target),v1();let m1=!1;if(S){u.cam.mix<1&&h1("video",u.video)&&(z=!0),h1("cam",u.cam)&&(z=!0);for(const c1 of[u.video,u.cam])c1.src&&!c1.failed&&!c1.element.paused&&(m1=!0),_1(c1,g)&&(z=!0),c1.mix>0&&c1.mix<1&&(m1=!0);const r1=E.current,i1=`${r1.blurStrength}|${r1.roughness}|${d.width}|${d.height}|${d.scale}`;i1!==n1&&(n1=i1,z=!0),z&&(u.video.mix>0||u.cam.mix>0)&&S.renderEnv({width:d.width,height:d.height,scale:d.scale,blur:r1.blurStrength,roughness:r1.roughness,video:u.video,cam:u.cam}),z=!1;const y1=(r1.enableTilt&&!M?r1.tiltStrength:0)*(Math.PI/180);S.renderPlate({width:d.width,height:d.height,rotateX:P.p*y1,rotateY:-w.p*y1,capture:1-(1-u.video.mix)*(1-u.cam.mix),glare:r1.glare*O.p,pointerX:K.x,pointerY:K.y,settings:r1})}(b1||m1)&&R&&Q&&(U=requestAnimationFrame(x1))},s1=()=>{U||J||!R||!Q||(a1=performance.now(),U=requestAnimationFrame(x1))},p1=(v,g,T=!0)=>{w.target=_(v,-1,1),P.target=_(g,-1,1),O.target=T?1:0,t1=0,s1()};if(i.pointer){const v=y=>{const V=e.getBoundingClientRect();if(!V.width||!V.height)return;const l1=(y.clientX-V.left)/V.width*2-1,d1=(y.clientY-V.top)/V.height*2-1;K.x=l1*d.width*.5,K.y=d1*d.height*.5,h=!1,u1=!0,p1(l1,d1)},g=()=>{u1=!1,p1(0,0,!1)};e.addEventListener("pointerenter",y=>{y.pointerType==="mouse"&&v(y)}),e.addEventListener("pointermove",y=>{(y.pointerType==="mouse"||y.pointerId===W)&&v(y)}),e.addEventListener("pointerleave",y=>{y.pointerType==="mouse"&&g()}),e.addEventListener("pointerdown",y=>{y.pointerType!=="mouse"&&(W=y.pointerId,v(y))});const T=y=>{y.pointerId===W&&(W=null,g())};e.addEventListener("pointerup",T),e.addEventListener("pointercancel",T)}l.addEventListener("webglcontextlost",v=>{v.preventDefault(),J=!0,cancelAnimationFrame(U),U=0}),new ResizeObserver(()=>{g1(),s1()}).observe(n),g1(),new IntersectionObserver(v=>{R=v.some(g=>g.isIntersecting),!M&&m.currentSrc&&(R?m.play().catch(()=>{}):m.pause()),s1()}).observe(e),document.addEventListener("visibilitychange",()=>{Q=document.visibilityState!=="hidden",s1()});for(const v of["loadeddata","playing","seeked","emptied","error"])m.addEventListener(v,()=>s1());return i.videoSrc&&(m.src=i.videoSrc,M||m.play().catch(()=>{})),p.intro&&!M&&(w.p=.62,P.p=-.55,O.p=1,K.x=.62*d.width*.5,K.y=-.55*d.height*.5,L=0,e1=performance.now(),t1=performance.now()+k),v1(),s1(),{root:e,aim(v,g,T=!0){u1||(h=!0,K.x=_(v,-1,1)*d.width*.5,K.y=_(g,-1,1)*d.height*.5,p1(v,g,T))}}}window.ReflectiveCard=q})(),function(){const c='<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',x=[{name:"Базовий",price:"299 ₴",items:["1 евакуація на рік","Радіус 30 км","СТО зі списку партнерів"],tint:"#8f98ad"},{name:"Розширений",tag:"Популярний",price:"499 ₴",items:["3 евакуації на рік","Радіус 50 км","Будь-який СТО","Пріоритетна подача"],tint:"#a4adc2"},{name:"Преміум",price:"799 ₴",items:["Евакуації без ліміту","Радіус 100 км","Підмінне авто"],tint:"#c99a5e"}];let I="month";const k=e=>parseInt(e.price,10),X=e=>I==="year"?`${(k(e)*12).toLocaleString("uk-UA")} ₴<small>на рік</small>`:`${e.price}<small>на місяць</small>`,G=e=>`
    <div class="tariff">
      <div class="tariff__head">
        <span class="tariff__name">${e.name}</span>
        ${e.tag?`<span class="tariff__tag">${e.tag}</span>`:""}
      </div>
      <div class="tariff__price">${X(e)}</div>
      <ul class="tariff__list">${e.items.map(a=>`<li>${c}${a}</li>`).join("")}</ul>
    </div>`,F=document.querySelector(".tariffs"),B=document.querySelector(".tariffs__spinner"),H=document.querySelector(".tariffs__dots");if(!F||!B||!window.ReflectiveCard)return;const _=window.matchMedia("(prefers-reduced-motion: reduce)").matches,Y=x.length,o1=360/Y,j=[],Z=[];x.forEach((e,a)=>{const r=document.createElement("div");r.className="tariffs__slot",B.appendChild(r),j.push(r)});const D=x.map((e,a)=>{const r=document.createElement("button");return r.type="button",r.className="tariffs__dot",r.textContent=e.name,r.addEventListener("click",()=>s(a)),H.appendChild(r),r});let C=0,b=0,$=0;function q(){const e=F.getBoundingClientRect(),a=Math.max(1,e.height-window.innerHeight);return Math.min(1,Math.max(0,-e.top/a))}function s(e){const a=F.offsetHeight-window.innerHeight,r=F.getBoundingClientRect().top+window.scrollY;window.scrollTo({top:r+a*(e/(Y-1)),behavior:_?"auto":"smooth"})}let t=-1;const i=window.evaPricing={tariffs:x,front:0,monthly:k,get period(){return I},setPeriod(e){I=e==="year"?"year":"month",F.querySelectorAll(".tariff").forEach(a=>{const r=x.find(l=>l.name===a.querySelector(".tariff__name")?.textContent),n=a.querySelector(".tariff__price");r&&n&&(n.innerHTML=X(r))})}};function f(){$=0,C=q()*o1*(Y-1),b+=(C-b)*(_?1:.09),Math.abs(C-b)<.01&&(b=C);const a=B.offsetWidth*(window.innerWidth<640?.8:1.35);let r=0,n=-2;j.forEach((l,m)=>{const A=(m*o1-b)*Math.PI/180,M=Math.cos(A),S=Math.sin(A)*a,w=(M-1)*a*.9,P=-Math.sin(A)*38;l.style.transform=`translate3d(${S.toFixed(1)}px, 0, ${w.toFixed(1)}px) rotateY(${P.toFixed(2)}deg)`,l.style.opacity=(.35+.65*(M+1)/2).toFixed(3),l.style.zIndex=String(Math.round(M*10)+10),M>n&&(n=M,r=m),Z[m]?.aim(Math.sin(A)*.9,-.12,M>.2)}),D.forEach((l,m)=>l.setAttribute("aria-current",m===r?"true":"false")),r!==t&&(t=r,i.front=r,document.dispatchEvent(new CustomEvent("eva:front",{detail:{index:r,tariff:x[r]}}))),b!==C&&($=requestAnimationFrame(f))}const p=()=>{$||($=requestAnimationFrame(f))};window.addEventListener("scroll",p,{passive:!0}),window.addEventListener("resize",p,{passive:!0});function E(){const e=document.body.classList.contains("perf-low");x.forEach((a,r)=>{setTimeout(()=>{Z[r]=ReflectiveCard(j[r],{content:G(a),tint:a.tint,metalness:1,roughness:.3,blurStrength:6,shine:1,glare:.5,tiltStrength:14,pointer:!0,radius:22,maxDpr:e?1:1.5}),p()},150+r*220)})}const N=()=>{if(!document.body.classList.contains("bento-ready")){setTimeout(N,200);return}new IntersectionObserver((e,a)=>{e.some(r=>r.isIntersecting)&&(a.disconnect(),E(),p())},{rootMargin:"0px 0px -25% 0px"}).observe(F)};document.body.classList.contains("entered")?N():new MutationObserver((e,a)=>{document.body.classList.contains("entered")&&(a.disconnect(),N())}).observe(document.body,{attributes:!0,attributeFilter:["class"]}),p()}(),function(){const c=I=>{I&&new IntersectionObserver((k,X)=>{k.some(G=>G.isIntersecting)&&(X.disconnect(),I.classList.add("is-in"))},{threshold:.15}).observe(I)},x=()=>{c(document.getElementById("home"));const I=()=>document.body.classList.contains("bento-ready")?setTimeout(()=>c(document.querySelector(".tariffs")),300):setTimeout(I,200);I()};document.body.classList.contains("entered")?x():new MutationObserver((I,k)=>{document.body.classList.contains("entered")&&(k.disconnect(),x())}).observe(document.body,{attributes:!0,attributeFilter:["class"]})}(),window.EVA_UA_MAP={w:1e3,h:669,dots:[568,8,1,614,8,1,644,8,1,576,21,1,591,21,1,606,21,1,621,21,1,636,21,1,652,21,1,492,34,1,508,34,1,523,34,1,538,34,1,553,34,1,568,34,1,583,34,1,598,34,1,614,34,1,629,34,1,644,34,1,659,34,1,136,47,1,152,47,1,167,47,1,182,47,1,197,47,1,212,47,1,227,47,1,485,47,1,500,47,1,515,47,1,530,47,1,545,47,1,561,47,1,576,47,1,591,47,1,606,47,1,621,47,1,636,47,1,652,47,1,667,47,1,129,60,1,144,60,1,159,60,1,174,60,1,189,60,1,205,60,1,220,60,1,235,60,1,250,60,1,265,60,1,477,60,1,492,60,1,508,60,1,523,60,1,538,60,1,553,60,1,568,60,1,583,60,1,598,60,1,614,60,1,629,60,1,644,60,1,659,60,1,91,73,1,106,73,1,121,73,1,136,73,1,152,73,1,167,73,1,182,73,1,197,73,1,212,73,1,227,73,1,242,73,1,258,73,1,273,73,1,288,73,1,303,73,1,318,73,1,333,73,1,348,73,1,379,73,1,470,73,1,485,73,1,500,73,1,515,73,1,530,73,1,545,73,1,561,73,1,576,73,1,591,73,1,606,73,1,621,73,1,636,73,1,652,73,1,667,73,1,98,86,1,114,86,1,129,86,1,144,86,1,159,86,1,174,86,1,189,86,1,205,86,1,220,86,1,235,86,1,250,86,1,265,86,1,280,86,1,295,86,1,311,86,1,326,86,1,341,86,1,356,86,1,371,86,1,386,86,1,402,86,1,417,86,0,432,86,0,447,86,0,477,86,1,492,86,1,508,86,1,523,86,1,538,86,1,553,86,1,568,86,1,583,86,1,598,86,1,614,86,1,629,86,1,644,86,1,659,86,1,106,99,1,121,99,1,136,99,1,152,99,1,167,99,1,182,99,1,197,99,1,212,99,1,227,99,1,242,99,1,258,99,1,273,99,1,288,99,1,303,99,1,318,99,1,333,99,1,348,99,1,364,99,1,379,99,1,394,99,1,409,99,0,424,99,0,439,99,0,455,99,0,470,99,1,485,99,1,500,99,1,515,99,1,530,99,1,545,99,1,561,99,1,576,99,1,591,99,1,606,99,1,621,99,1,636,99,1,652,99,1,667,99,1,682,99,1,712,99,1,114,113,1,129,113,1,144,113,1,159,113,1,174,113,1,189,113,1,205,113,1,220,113,1,235,113,1,250,113,1,265,113,1,280,113,1,295,113,1,311,113,1,326,113,1,341,113,1,356,113,1,371,113,1,386,113,1,402,113,1,417,113,0,432,113,0,447,113,0,462,113,0,477,113,1,492,113,1,508,113,1,523,113,1,538,113,1,553,113,1,568,113,1,583,113,1,598,113,1,614,113,1,629,113,1,644,113,1,659,113,1,674,113,1,689,113,1,705,113,1,720,113,1,121,126,1,136,126,1,152,126,1,167,126,1,182,126,1,197,126,1,212,126,1,227,126,1,242,126,1,258,126,1,273,126,1,288,126,1,303,126,1,318,126,1,333,126,1,348,126,1,364,126,1,379,126,1,394,126,1,409,126,0,424,126,0,439,126,0,455,126,0,470,126,0,485,126,1,500,126,1,515,126,1,530,126,1,545,126,1,561,126,1,576,126,1,591,126,1,606,126,1,621,126,1,636,126,1,652,126,1,667,126,1,682,126,1,697,126,1,712,126,1,727,126,1,114,139,1,129,139,1,144,139,1,159,139,1,174,139,1,189,139,1,205,139,1,220,139,1,235,139,1,250,139,1,265,139,1,280,139,1,295,139,1,311,139,1,326,139,1,341,139,1,356,139,1,371,139,1,386,139,1,402,139,1,417,139,0,432,139,0,447,139,0,462,139,0,477,139,0,492,139,0,508,139,1,523,139,1,538,139,1,553,139,1,568,139,1,583,139,1,598,139,1,614,139,1,629,139,1,644,139,1,659,139,1,674,139,1,689,139,1,705,139,1,720,139,1,735,139,1,121,152,1,136,152,1,152,152,1,167,152,1,182,152,1,197,152,1,212,152,1,227,152,1,242,152,1,258,152,1,273,152,1,288,152,1,303,152,1,318,152,1,333,152,1,348,152,1,364,152,1,379,152,1,394,152,1,409,152,0,424,152,0,439,152,0,455,152,0,470,152,0,485,152,0,500,152,0,515,152,1,530,152,1,545,152,1,561,152,1,576,152,1,591,152,1,606,152,1,621,152,1,636,152,1,652,152,1,667,152,1,682,152,1,697,152,1,712,152,1,727,152,1,114,165,1,129,165,1,144,165,1,159,165,1,174,165,1,189,165,1,205,165,1,220,165,1,235,165,1,250,165,1,265,165,1,280,165,1,295,165,1,311,165,1,326,165,1,341,165,1,356,165,1,371,165,1,386,165,1,402,165,1,417,165,0,432,165,0,447,165,0,462,165,0,477,165,0,492,165,0,508,165,0,523,165,0,538,165,0,553,165,1,568,165,1,583,165,1,598,165,1,614,165,1,629,165,1,644,165,1,659,165,1,674,165,1,689,165,1,705,165,1,720,165,1,735,165,1,765,165,1,841,165,1,91,178,1,106,178,1,121,178,1,136,178,1,152,178,1,167,178,1,182,178,1,197,178,1,212,178,1,227,178,1,242,178,1,258,178,1,273,178,1,288,178,1,303,178,1,318,178,1,333,178,1,348,178,1,364,178,1,379,178,1,394,178,1,409,178,1,424,178,0,439,178,0,455,178,0,470,178,0,485,178,0,500,178,0,515,178,0,530,178,0,545,178,0,561,178,1,576,178,1,591,178,1,606,178,1,621,178,1,636,178,1,652,178,1,667,178,1,682,178,1,697,178,1,712,178,1,727,178,1,742,178,1,758,178,1,773,178,1,788,178,1,818,178,1,833,178,1,848,178,1,68,191,1,83,191,1,98,191,1,114,191,1,129,191,1,144,191,1,159,191,1,174,191,1,189,191,1,205,191,1,220,191,1,235,191,1,250,191,1,265,191,1,280,191,1,295,191,1,311,191,1,326,191,1,341,191,1,356,191,1,371,191,1,386,191,1,402,191,1,417,191,1,432,191,0,447,191,0,462,191,0,477,191,0,492,191,0,508,191,0,523,191,0,538,191,1,553,191,1,568,191,1,583,191,1,598,191,1,614,191,1,629,191,1,644,191,1,659,191,1,674,191,1,689,191,1,705,191,1,720,191,1,735,191,1,750,191,1,765,191,1,780,191,1,795,191,1,811,191,1,826,191,1,841,191,1,856,191,1,61,204,1,76,204,1,91,204,1,106,204,1,121,204,1,136,204,1,152,204,1,167,204,1,182,204,1,197,204,1,212,204,1,227,204,1,242,204,1,258,204,1,273,204,1,288,204,1,303,204,1,318,204,1,333,204,1,348,204,1,364,204,1,379,204,1,394,204,1,409,204,1,424,204,0,439,204,0,455,204,0,470,204,0,485,204,0,500,204,0,515,204,0,530,204,0,545,204,1,561,204,1,576,204,1,591,204,1,606,204,1,621,204,1,636,204,1,652,204,1,667,204,1,682,204,1,697,204,1,712,204,1,727,204,1,742,204,1,758,204,1,773,204,1,788,204,1,803,204,1,818,204,1,833,204,1,848,204,1,864,204,2,894,204,2,909,204,2,53,218,1,68,218,1,83,218,1,98,218,1,114,218,1,129,218,1,144,218,1,159,218,1,174,218,1,189,218,1,205,218,1,220,218,1,235,218,1,250,218,1,265,218,1,280,218,1,295,218,1,311,218,1,326,218,1,341,218,1,356,218,1,371,218,1,386,218,1,402,218,1,417,218,0,432,218,0,447,218,0,462,218,0,477,218,0,492,218,0,508,218,1,523,218,1,538,218,1,553,218,1,568,218,1,583,218,1,598,218,1,614,218,1,629,218,1,644,218,1,659,218,1,674,218,1,689,218,1,705,218,1,720,218,1,735,218,1,750,218,1,765,218,1,780,218,1,795,218,1,811,218,1,826,218,1,841,218,1,856,218,1,871,218,2,886,218,2,902,218,2,917,218,2,932,218,2,45,231,1,61,231,1,76,231,1,91,231,1,106,231,1,121,231,1,136,231,1,152,231,1,167,231,1,182,231,1,197,231,1,212,231,1,227,231,1,242,231,1,258,231,1,273,231,1,288,231,1,303,231,1,318,231,1,333,231,1,348,231,1,364,231,1,379,231,1,394,231,1,409,231,0,424,231,0,439,231,0,455,231,0,470,231,0,485,231,0,500,231,1,515,231,1,530,231,1,545,231,1,561,231,1,576,231,1,591,231,1,606,231,1,621,231,1,636,231,1,652,231,1,667,231,1,682,231,1,697,231,1,712,231,1,727,231,1,742,231,1,758,231,1,773,231,1,788,231,1,803,231,1,818,231,1,833,231,1,848,231,1,864,231,2,879,231,2,894,231,2,909,231,2,924,231,2,939,231,2,955,231,2,38,244,1,53,244,1,68,244,1,83,244,1,98,244,1,114,244,1,129,244,1,144,244,1,159,244,1,174,244,1,189,244,1,205,244,1,220,244,1,235,244,1,250,244,1,265,244,1,280,244,1,295,244,1,311,244,1,326,244,1,341,244,1,356,244,1,371,244,1,386,244,1,402,244,1,417,244,0,432,244,0,447,244,0,462,244,0,477,244,0,492,244,1,508,244,1,523,244,1,538,244,1,553,244,1,568,244,1,583,244,1,598,244,1,614,244,1,629,244,1,644,244,1,659,244,1,674,244,1,689,244,1,705,244,1,720,244,1,735,244,1,750,244,1,765,244,1,780,244,1,795,244,1,811,244,1,826,244,1,841,244,1,856,244,1,871,244,2,886,244,2,902,244,2,917,244,2,932,244,2,947,244,2,962,244,2,977,244,2,45,257,1,61,257,1,76,257,1,91,257,1,106,257,1,121,257,1,136,257,1,152,257,1,167,257,1,182,257,1,197,257,1,212,257,1,227,257,1,242,257,1,258,257,1,273,257,1,288,257,1,303,257,1,318,257,1,333,257,1,348,257,1,364,257,1,379,257,1,394,257,1,409,257,1,424,257,0,439,257,0,455,257,0,470,257,1,485,257,1,500,257,1,515,257,1,530,257,1,545,257,1,561,257,1,576,257,1,591,257,1,606,257,1,621,257,1,636,257,1,652,257,1,667,257,1,682,257,1,697,257,1,712,257,1,727,257,1,742,257,1,758,257,1,773,257,1,788,257,1,803,257,1,818,257,1,833,257,1,848,257,1,864,257,1,879,257,2,894,257,2,909,257,2,924,257,2,939,257,2,955,257,2,970,257,2,985,257,2,38,270,1,53,270,1,68,270,1,83,270,1,98,270,1,114,270,1,129,270,1,144,270,1,159,270,1,174,270,1,189,270,1,205,270,1,220,270,1,235,270,1,250,270,1,265,270,1,280,270,1,295,270,1,311,270,1,326,270,1,341,270,1,356,270,1,371,270,1,386,270,1,402,270,1,417,270,1,432,270,1,447,270,1,462,270,1,477,270,1,492,270,1,508,270,1,523,270,1,538,270,1,553,270,1,568,270,1,583,270,1,598,270,1,614,270,1,629,270,1,644,270,1,659,270,1,674,270,1,689,270,1,705,270,1,720,270,1,735,270,1,750,270,1,765,270,1,780,270,1,795,270,1,811,270,1,826,270,1,841,270,1,856,270,1,871,270,1,886,270,2,902,270,2,917,270,2,932,270,2,947,270,2,962,270,2,977,270,2,30,283,1,45,283,1,61,283,1,76,283,1,91,283,1,106,283,1,121,283,1,136,283,1,152,283,1,167,283,1,182,283,1,197,283,1,212,283,1,227,283,1,242,283,1,258,283,1,273,283,1,288,283,1,303,283,1,318,283,1,333,283,1,348,283,1,364,283,1,379,283,1,394,283,1,409,283,1,424,283,1,439,283,1,455,283,1,470,283,1,485,283,1,500,283,1,515,283,1,530,283,1,545,283,1,561,283,1,576,283,1,591,283,1,606,283,1,621,283,1,636,283,1,652,283,1,667,283,1,682,283,1,697,283,1,712,283,1,727,283,1,742,283,1,758,283,1,773,283,1,788,283,1,803,283,1,818,283,1,833,283,1,848,283,1,864,283,1,879,283,1,894,283,2,909,283,2,924,283,2,939,283,2,955,283,2,23,296,1,38,296,1,53,296,1,68,296,1,83,296,1,98,296,1,114,296,1,129,296,1,144,296,1,159,296,1,174,296,1,189,296,1,205,296,1,220,296,1,235,296,1,250,296,1,265,296,1,280,296,1,295,296,1,311,296,1,326,296,1,341,296,1,356,296,1,371,296,1,386,296,1,402,296,1,417,296,1,432,296,1,447,296,1,462,296,1,477,296,1,492,296,1,508,296,1,523,296,1,538,296,1,553,296,1,568,296,1,583,296,1,598,296,1,614,296,1,629,296,1,644,296,1,659,296,1,674,296,1,689,296,1,705,296,1,720,296,1,735,296,1,750,296,1,765,296,1,780,296,1,795,296,1,811,296,1,826,296,1,841,296,1,856,296,1,871,296,1,886,296,2,902,296,2,917,296,2,932,296,2,947,296,2,962,296,2,977,296,2,15,309,1,30,309,1,45,309,1,61,309,1,76,309,1,91,309,1,106,309,1,121,309,1,136,309,1,152,309,1,167,309,1,182,309,1,197,309,1,212,309,1,227,309,1,242,309,1,258,309,1,273,309,1,288,309,1,303,309,1,318,309,1,333,309,1,348,309,1,364,309,1,379,309,1,394,309,1,409,309,1,424,309,1,439,309,1,455,309,1,470,309,1,485,309,1,500,309,1,515,309,1,530,309,1,545,309,1,561,309,1,576,309,1,591,309,1,606,309,1,621,309,1,636,309,1,652,309,1,667,309,1,682,309,1,697,309,1,712,309,1,727,309,1,742,309,1,758,309,1,773,309,1,788,309,1,803,309,1,818,309,1,833,309,1,848,309,1,864,309,1,879,309,2,894,309,2,909,309,2,924,309,2,939,309,2,955,309,2,8,322,1,23,322,1,38,322,1,53,322,1,68,322,1,83,322,1,98,322,1,114,322,1,129,322,1,144,322,1,159,322,1,174,322,1,189,322,1,205,322,1,220,322,1,235,322,1,250,322,1,265,322,1,280,322,1,295,322,1,311,322,1,326,322,1,341,322,1,356,322,1,371,322,1,386,322,1,402,322,1,417,322,1,432,322,1,447,322,1,462,322,1,477,322,1,492,322,1,508,322,1,523,322,1,538,322,1,553,322,1,568,322,1,583,322,1,598,322,1,614,322,1,629,322,1,644,322,1,659,322,1,674,322,1,689,322,1,705,322,1,720,322,1,735,322,1,750,322,1,765,322,1,780,322,1,795,322,1,811,322,1,826,322,1,841,322,1,856,322,1,871,322,2,886,322,2,902,322,2,917,322,2,932,322,2,947,322,2,962,322,2,977,322,2,15,336,1,30,336,1,45,336,1,61,336,1,76,336,1,91,336,1,106,336,1,121,336,1,136,336,1,152,336,1,167,336,1,182,336,1,197,336,1,212,336,1,227,336,1,242,336,1,258,336,1,333,336,1,348,336,1,364,336,1,379,336,1,394,336,1,409,336,1,424,336,1,439,336,1,455,336,1,470,336,1,485,336,1,500,336,1,515,336,1,530,336,1,545,336,1,561,336,1,576,336,1,591,336,1,606,336,1,621,336,1,636,336,1,652,336,1,667,336,1,682,336,1,697,336,1,712,336,1,727,336,1,742,336,1,758,336,1,773,336,1,788,336,1,803,336,1,818,336,1,833,336,1,848,336,2,864,336,2,879,336,2,894,336,2,909,336,2,924,336,2,939,336,2,955,336,2,970,336,2,38,349,1,53,349,1,68,349,1,83,349,1,98,349,1,114,349,1,129,349,1,144,349,1,159,349,1,174,349,1,189,349,1,205,349,1,220,349,1,356,349,1,371,349,1,386,349,1,402,349,1,417,349,1,432,349,0,447,349,1,462,349,1,477,349,1,492,349,1,508,349,1,523,349,1,538,349,1,553,349,1,568,349,1,583,349,1,598,349,1,614,349,1,629,349,1,644,349,1,659,349,1,674,349,1,689,349,1,705,349,1,720,349,1,735,349,1,750,349,1,765,349,1,780,349,1,795,349,1,811,349,1,826,349,1,841,349,2,856,349,2,871,349,2,886,349,2,902,349,2,917,349,2,932,349,2,947,349,2,962,349,2,977,349,2,45,362,1,76,362,1,91,362,1,106,362,1,121,362,1,136,362,1,152,362,1,167,362,1,182,362,1,197,362,1,212,362,1,227,362,1,379,362,0,394,362,0,409,362,0,424,362,0,439,362,0,455,362,1,470,362,1,485,362,1,500,362,1,515,362,1,530,362,1,545,362,1,561,362,1,576,362,1,591,362,1,606,362,1,621,362,1,636,362,1,652,362,1,667,362,1,682,362,1,697,362,1,712,362,1,727,362,1,742,362,1,758,362,1,773,362,1,788,362,1,803,362,1,818,362,2,833,362,2,848,362,2,864,362,2,879,362,2,894,362,2,909,362,2,924,362,2,939,362,2,955,362,2,970,362,2,144,375,1,159,375,1,402,375,0,417,375,0,432,375,0,447,375,0,462,375,1,477,375,1,492,375,1,508,375,1,523,375,1,538,375,1,553,375,1,568,375,1,583,375,1,598,375,1,614,375,1,629,375,1,644,375,1,659,375,1,674,375,1,689,375,1,705,375,1,720,375,1,735,375,1,750,375,1,765,375,1,780,375,1,795,375,1,811,375,2,826,375,2,841,375,2,856,375,2,871,375,2,886,375,2,902,375,2,917,375,2,932,375,2,947,375,2,962,375,2,394,388,0,409,388,0,424,388,0,439,388,0,455,388,0,470,388,1,485,388,1,500,388,1,515,388,1,530,388,1,545,388,1,561,388,1,576,388,1,591,388,1,606,388,1,621,388,1,636,388,1,652,388,1,667,388,1,682,388,1,697,388,1,712,388,1,727,388,1,742,388,1,758,388,1,773,388,1,788,388,2,803,388,2,818,388,2,833,388,2,848,388,2,864,388,2,879,388,2,894,388,2,909,388,2,402,401,0,417,401,0,432,401,0,447,401,0,462,401,0,477,401,0,492,401,1,508,401,1,523,401,1,538,401,1,553,401,1,568,401,1,583,401,1,598,401,1,614,401,1,629,401,1,644,401,1,659,401,1,674,401,1,689,401,1,705,401,1,720,401,1,735,401,1,750,401,1,765,401,2,780,401,2,795,401,2,811,401,2,826,401,2,841,401,2,856,401,2,871,401,2,886,401,2,409,414,0,424,414,0,439,414,0,455,414,0,470,414,0,485,414,1,500,414,1,515,414,1,530,414,1,545,414,1,561,414,1,576,414,1,591,414,1,606,414,1,621,414,1,636,414,1,652,414,1,667,414,1,682,414,2,697,414,2,712,414,2,727,414,2,742,414,2,758,414,2,773,414,2,788,414,2,803,414,2,818,414,2,833,414,2,848,414,2,864,414,2,879,414,2,417,427,0,432,427,0,447,427,0,462,427,0,477,427,0,492,427,1,508,427,1,523,427,1,538,427,1,553,427,1,568,427,1,583,427,1,598,427,1,614,427,1,629,427,1,644,427,1,659,427,1,674,427,2,689,427,2,705,427,2,720,427,2,735,427,2,750,427,2,765,427,2,780,427,2,795,427,2,811,427,2,826,427,2,841,427,2,856,427,2,871,427,2,886,427,2,409,441,0,424,441,0,439,441,0,455,441,0,470,441,0,485,441,0,500,441,0,515,441,1,530,441,1,545,441,1,561,441,1,576,441,1,591,441,1,606,441,1,621,441,1,636,441,1,652,441,2,667,441,2,682,441,2,697,441,2,712,441,2,727,441,2,742,441,2,758,441,2,773,441,2,788,441,2,803,441,2,818,441,2,833,441,2,848,441,2,864,441,2,879,441,2,417,454,0,432,454,0,447,454,0,462,454,0,477,454,0,492,454,1,508,454,1,523,454,1,538,454,1,553,454,1,568,454,1,583,454,1,598,454,1,614,454,1,629,454,1,644,454,2,659,454,2,674,454,2,689,454,2,705,454,2,720,454,2,735,454,2,750,454,2,765,454,2,780,454,2,795,454,2,811,454,2,826,454,2,841,454,2,439,467,0,455,467,0,470,467,0,485,467,0,500,467,1,530,467,1,545,467,1,561,467,1,576,467,1,591,467,1,606,467,1,621,467,2,636,467,2,652,467,2,667,467,2,682,467,2,697,467,2,712,467,2,727,467,2,742,467,2,758,467,2,773,467,2,788,467,2,803,467,2,432,480,0,447,480,0,462,480,0,477,480,0,492,480,0,508,480,1,553,480,1,568,480,1,583,480,2,598,480,2,614,480,2,629,480,2,644,480,2,659,480,2,674,480,2,689,480,2,705,480,2,720,480,2,735,480,2,750,480,2,780,480,2,439,493,0,455,493,0,470,493,0,545,493,1,561,493,2,576,493,2,591,493,2,606,493,2,621,493,2,636,493,2,652,493,2,667,493,2,682,493,2,697,493,2,712,493,2,727,493,2,386,506,0,402,506,0,417,506,0,432,506,0,447,506,0,462,506,0,538,506,2,553,506,2,568,506,2,583,506,2,598,506,2,614,506,2,629,506,2,644,506,2,659,506,2,674,506,2,689,506,2,705,506,2,394,519,0,409,519,0,424,519,0,439,519,0,455,519,0,561,519,2,576,519,2,591,519,2,606,519,2,621,519,2,636,519,2,667,519,2,682,519,2,697,519,2,386,532,0,402,532,0,417,532,0,432,532,0,447,532,0,644,532,2,659,532,2,674,532,2,689,532,2,379,546,0,394,546,0,409,546,0,424,546,0,439,546,0,636,546,2,652,546,2,667,546,2,682,546,2,697,546,2,356,559,0,371,559,0,386,559,0,402,559,0,614,559,2,629,559,2,644,559,2,659,559,2,674,559,2,689,559,2,705,559,2,364,572,0,379,572,0,394,572,0,409,572,0,591,572,2,606,572,2,621,572,2,636,572,2,652,572,2,667,572,2,682,572,2,697,572,2,712,572,2,356,585,0,371,585,0,417,585,0,583,585,2,598,585,2,614,585,2,629,585,2,644,585,2,659,585,2,674,585,2,689,585,2,705,585,2,720,585,2,750,585,2,765,585,2,780,585,2,795,585,2,621,598,2,636,598,2,652,598,2,667,598,2,682,598,2,697,598,2,712,598,2,727,598,2,742,598,2,758,598,2,773,598,2,788,598,2,644,611,2,659,611,2,674,611,2,689,611,2,705,611,2,720,611,2,765,611,2,780,611,2,636,624,2,652,624,2,667,624,2,682,624,2,697,624,2,712,624,2,644,637,2,659,637,2,674,637,2,636,651,2,652,651,2,667,651,2,644,664,2],cities:{"Біла Церква":[441.3,216.2],Ізмаїл:[371.3,586.2],Подільськ:[409.4,386.6],Київ:[463.9,162.1],Львів:[106.3,212.9],Одеса:[475.5,492.2],Дніпро:[713.5,327.6],Вінниця:[351,263.6],Харків:[778.5,200.4],Ужгород:[10.5,314.3]}},function(){const c=document.querySelector(".ua-map"),x=window.EVA_UA_MAP;if(!c||!x)return;const I="http://www.w3.org/2000/svg",{w:k,h:X,dots:G,cities:F}=x,B=3.6,H=["","",""];for(let b=0;b<G.length;b+=3){const $=G[b],q=G[b+1];H[G[b+2]]+=`M${$-B} ${q}a${B} ${B} 0 1 0 ${B*2} 0a${B} ${B} 0 1 0 ${-B*2} 0`}const _=F.Київ,Y=[["Подільськ","Одеса",.2],["Ізмаїл","Одеса",-.2]];function o1(b,$,q){const s=(b[0]+$[0])/2,t=(b[1]+$[1])/2,i=$[0]-b[0],f=$[1]-b[1],p=s-f*q,E=t+i*q;return`M${b[0]} ${b[1]}Q${p.toFixed(1)} ${E.toFixed(1)} ${$[0]} ${$[1]}`}const j=`viewBox="0 0 ${k} ${X}" aria-hidden="true" focusable="false"`;c.innerHTML=`
    <svg class="ua-map__svg" ${j}>
      <path class="ua-map__dots ua-map__dots--off" d="${H[2]}"/>
      <path class="ua-map__dots ua-map__dots--front" d="${H[1]}"/>
      <path class="ua-map__dots ua-map__dots--on" d="${H[0]}"/>
    </svg>
    <svg class="ua-map__layer ua-map__wave-layer" ${j}>
      <defs>
        <mask id="ua-dots" maskUnits="userSpaceOnUse" x="0" y="0" width="${k}" height="${X}">
          <path d="${H[0]}" fill="#fff"/>
        </mask>
        <radialGradient id="ua-wave">
          <stop offset="0.62" stop-color="#ffb35c" stop-opacity="0"/>
          <stop offset="0.86" stop-color="#ffd29a" stop-opacity="0.95"/>
          <stop offset="1" stop-color="#ffb35c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g mask="url(#ua-dots)">
        <circle class="ua-map__wave" cx="${_[0]}" cy="${_[1]}" r="${k*.75}" fill="url(#ua-wave)"/>
      </g>
    </svg>
    <svg class="ua-map__layer ua-map__routes" ${j}>${Y.map(([b,$,q],s)=>{const t=o1(F[b],F[$],q);return`<path class="ua-route" d="${t}"/><path class="ua-route__run" d="${t}" pathLength="100" style="--r:${s}"/>`}).join("")}</svg>
    <div class="ua-map__pins"></div>`;const Z='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',D=[["Київ",.15],["Одеса",.3],["Подільськ",.55],["Ізмаїл",.75]],C=c.querySelector(".ua-map__pins");if(C.innerHTML=D.map(([b,$],q)=>{const[s,t]=F[b];return`
      <div class="ua-pin" style="left:${(s/k*100).toFixed(2)}%;top:${(t/X*100).toFixed(2)}%;--delay:${$}s;--i:${q}">
        <span class="ua-pin__pulse"></span>
        <span class="ua-pin__body">
          <svg class="ua-pin__shape" viewBox="0 0 38 38" fill="none">
            <path class="ua-pin__shadow" d="M29.607 5.193c5.858 5.857 5.858 15.355 0 21.213l-9.9 9.9-.707.706-.708-.708-9.899-9.898c-5.857-5.858-5.857-15.356 0-21.213 5.858-5.858 15.356-5.858 21.214 0Z"/>
            <path class="ua-pin__fill" d="m28.9 25.698-9.9 9.9-9.9-9.9C3.634 20.232 3.634 11.367 9.1 5.9 14.569.432 23.433.432 28.9 5.9c5.467 5.468 5.467 14.332 0 19.8Z"/>
          </svg>
          <span class="ua-pin__ico">${Z}</span>
        </span>
        <span class="ua-pin__label">${b}</span>
      </div>`}).join(""),!("IntersectionObserver"in window)){c.classList.add("is-live");return}new IntersectionObserver(([b])=>{b.isIntersecting&&document.body.classList.contains("entered")&&c.classList.add("is-live"),c.classList.toggle("is-paused",!b.isIntersecting)},{threshold:.25}).observe(c)}(),function(){const c=(e,a=document)=>a.querySelector(e),x=(e,a=document)=>Array.from(a.querySelectorAll(e)),I=window.matchMedia("(prefers-reduced-motion: reduce)").matches,k=window.evaPricing&&window.evaPricing.tariffs||[{name:"Базовий",price:"299 ₴"},{name:"Розширений",price:"499 ₴"},{name:"Преміум",price:"799 ₴"}],X=e=>parseInt(e.price,10),G=()=>window.evaPricing&&window.evaPricing.period||"month",F=e=>`${e.toLocaleString("uk-UA")} ₴`;function B(){const e=x(".reveal");if(!("IntersectionObserver"in window)){e.forEach(r=>r.classList.add("is-in"));return}const a=new IntersectionObserver(r=>{r.forEach(n=>{n.isIntersecting&&(n.target.classList.add("is-in"),a.unobserve(n.target))})},{rootMargin:"0px 0px -12% 0px"});e.forEach(r=>a.observe(r))}function H(e){if(document.body.classList.contains("entered"))return e();const a=new MutationObserver(()=>{document.body.classList.contains("entered")&&(a.disconnect(),e())});a.observe(document.body,{attributes:!0,attributeFilter:["class"]})}H(B),H(()=>{if(!("IntersectionObserver"in window)){x(".form, .footer").forEach(r=>r.classList.add("is-in"));return}const e=new IntersectionObserver(r=>r.forEach(n=>{n.isIntersecting&&(n.target.classList.add("is-in"),e.unobserve(n.target))}),{rootMargin:"0px 0px -10% 0px"});x(".form, .footer").forEach(r=>e.observe(r));const a=new IntersectionObserver(r=>r.forEach(n=>n.target.classList.toggle("is-off",!n.isIntersecting)));x(".sec").forEach(r=>a.observe(r))});const _=c(".steps");_&&"IntersectionObserver"in window&&new IntersectionObserver(([e])=>_.classList.toggle("cine-paused",!e.isIntersecting)).observe(_);const Y=c(".compare-toggle"),o1=c("#compare");Y?.addEventListener("click",()=>{const e=Y.getAttribute("aria-expanded")!=="true";Y.setAttribute("aria-expanded",String(e)),o1.hidden=!e});const j=["київ","києв","kyiv","kiev","одес","odes","бровар","біла церк","бориспіл","ірпін","буча","вишгород","фастів","обухів","васильків","ізмаїл","чорноморськ","південн","подільськ","білгород-дністр","балта","рені","затока"],Z=c(".check:not(.notify-city)");Z?.addEventListener("submit",e=>{e.preventDefault();const a=Z.address,r=c(".check__result",Z),n=a.value.trim();if(r.className="check__result",n.length<3){a.setAttribute("aria-invalid","true"),r.textContent="Вкажіть місто або вулицю.",r.classList.add("is-warn"),a.focus();return}a.removeAttribute("aria-invalid");const l=n.toLowerCase();if(j.some(m=>l.includes(m)))r.textContent="Схоже, адреса в зоні обслуговування. Евакуація недоступна лише під час комендантської години.",r.classList.add("is-ok");else{r.textContent="Зараз працюємо в Києві, Одесі та їхніх областях. Якщо ваша адреса там, диспетчер підтвердить її під час заявки. Якщо ні — залиште телефон нижче, повідомимо про запуск.",r.classList.add("is-warn");const m=c(".notify-city");m&&!m.city.value&&(m.city.value=n.split(",")[0].trim())}});const D=c(".notify-city");D?.addEventListener("submit",e=>{e.preventDefault();const a=c(".check__result",D);a.className="check__result";const r=(n,l)=>{n.setAttribute("aria-invalid","true"),a.textContent=l,a.classList.add("is-warn"),n.focus()};if([D.city,D.phone].forEach(n=>n.removeAttribute("aria-invalid")),D.city.value.trim().length<2)return r(D.city,"Вкажіть місто.");if(!/^\+?3?8?0\d{9}$/.test(D.phone.value.replace(/[\s()-]/g,"")))return r(D.phone,"Телефон у форматі +380 XX XXX XX XX.");a.textContent="Готово. Повідомимо, щойно запустимося у вашому місті.",a.classList.add("is-ok"),D.reset()});const C=c(".calc");if(C){const e=c(".calc__plans",C),a=n=>`${Math.round(n).toLocaleString("uk-UA")} ₴`,r=()=>{const n=c('[aria-checked="true"]',e),l=+n.dataset.price,m=+n.dataset.calls,A=+C.n.value,M=Math.max(0,+C.once.value||0),S=l*12+Math.max(0,A-m)*M,w=A*M;c(".calc__n",C).textContent=A,c(".calc__sub",C).textContent=a(S),c(".calc__once",C).textContent=a(w);const P=c(".calc__verdict",C);P.className="calc__verdict "+(S<w?"is-ok":"is-warn"),P.textContent=S<w?`Підписка вигідніша на ${a(w-S)} на рік.`:`Разові виклики дешевші на ${a(S-w)}. Підписка — це ще запуск двигуна, запис на СТО і спокій: ціну не треба узгоджувати в момент поломки.`};e.addEventListener("click",n=>{const l=n.target.closest('[role="radio"]');l&&(x('[role="radio"]',e).forEach(m=>m.setAttribute("aria-checked",String(m===l))),r())}),C.addEventListener("input",r),C.addEventListener("submit",n=>n.preventDefault()),r()}const b=c(".faq");b&&b.addEventListener("click",e=>{const a=e.target.closest(".faq__q");if(!a)return;const r=a.parentElement,n=!r.classList.contains("is-open");r.classList.toggle("is-open",n),a.setAttribute("aria-expanded",String(n))});function $(e,a){const r=()=>x('[role="radio"]',e),n=l=>{r().forEach(m=>{const A=m===l;m.setAttribute("aria-checked",String(A)),m.tabIndex=A?0:-1}),a&&a(l)};return e.addEventListener("click",l=>{const m=l.target.closest('[role="radio"]');m&&n(m)}),e.addEventListener("keydown",l=>{const m=r(),A=m.indexOf(document.activeElement);if(A<0)return;const M={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[l.key];if(!M)return;l.preventDefault();const S=m[(A+M+m.length)%m.length];S.focus(),n(S)}),r().forEach(l=>{l.tabIndex=l.getAttribute("aria-checked")==="true"?0:-1}),{select:n,value:()=>r().find(l=>l.getAttribute("aria-checked")==="true")}}const q=c(".period");q&&$(q,e=>{window.evaPricing?.setPeriod(e.dataset.period);const a=c(".intro-cta__price");a&&(a.innerHTML=e.dataset.period==="year"?`від <b>${F(X(k[0])*12)}</b> на рік`:`від <b>${k[0].price}</b> на місяць`)});const s=c(".tariffs__buy");document.addEventListener("eva:front",e=>{s&&(s.textContent=`Оформити «${e.detail.tariff.name}»`,s.dataset.plan=String(e.detail.index))}),x("form .seg").forEach(e=>$(e,a=>{const r=e.parentElement.querySelector('input[name="type"]');r&&(r.value=a.dataset.value)})),document.addEventListener("click",e=>{const a=e.target.closest("[data-soon]");if(!a)return;e.preventDefault(),a.querySelector(".soon-tip")?.remove();const r=document.createElement("span");r.className="soon-tip",r.textContent="Зʼявиться найближчим часом",a.appendChild(r),setTimeout(()=>r.remove(),1900)});const t=/^\+?3?8?0\d{9}$/,i=e=>e.replace(/[\s()-]/g,"");function f(e,a,r){return e.setAttribute("aria-invalid","true"),r&&(r.textContent=a,r.className="form__status is-error"),e.focus(),!1}function p(e,a){x("[aria-invalid]",e).forEach(n=>n.removeAttribute("aria-invalid")),x(".consent",e).forEach(n=>n.classList.remove("is-invalid"));for(const n of x("input, textarea",e)){if(n.type==="hidden"||n.type==="checkbox")continue;const l=n.value.trim();if(n.required&&!l)return f(n,"Заповніть поле «"+(n.closest(".field")?.querySelector(".field__label")?.textContent||"")+"».",a);if(n.type==="tel"&&l&&!t.test(i(l)))return f(n,"Телефон у форматі +380 XX XXX XX XX.",a);if(n.name==="plate"&&l&&!/^[A-ZА-ЯІЇЄ0-9 -]{4,10}$/i.test(l))return f(n,"Перевірте держномер, наприклад AA 1234 BB.",a);if(n.name==="vin"&&l&&!/^[A-HJ-NPR-Z0-9]{17}$/i.test(l))return f(n,"VIN має 17 символів (латиниця й цифри, без I, O, Q).",a);if(n.name==="reach"&&l&&!(t.test(i(l))||/^\S+@\S+\.\S+$/.test(l)))return f(n,"Вкажіть телефон або email.",a)}const r=c('input[name="consent"]',e);return r&&!r.checked?(r.closest(".consent").classList.add("is-invalid"),a&&(a.textContent="Потрібна ваша згода на обробку даних.",a.className="form__status is-error"),r.focus(),!1):(a&&(a.textContent="",a.className="form__status"),!0)}document.addEventListener("input",e=>e.target.removeAttribute?.("aria-invalid")),x("form[data-form]").forEach(e=>{e.addEventListener("submit",a=>{a.preventDefault();const r=c(".form__status",e);if(!p(e,r))return;const n=c('button[type="submit"]',e);n.disabled=!0,setTimeout(()=>{n.disabled=!1,r.className="form__status is-ok",r.textContent=e.dataset.form==="partner"?"Заявку надіслано. Менеджер звʼяжеться з вами протягом робочого дня.":"Повідомлення надіслано. Відповімо найближчим часом.",e.reset(),x(".seg",e).forEach(l=>l.querySelector('[role="radio"]')?.click())},600)})});let E=null;document.addEventListener("click",e=>{const a=e.target.closest("[data-order]");if(!a||E)return;const r=document.getElementById("tpl-order");r&&(document.body.appendChild(r.content.cloneNode(!0)),E=N(),e.preventDefault(),e.stopImmediatePropagation(),E(a.dataset.plan!=null?+a.dataset.plan:0))},!0),c("dialog.order")&&(E=N());function N(){const e=c("dialog.order"),a=c(".order__box",e),r=c(".order__plans",e);let n=0,l="card";r.innerHTML=k.map((d,o)=>`
    <button class="plan" type="button" role="radio" aria-checked="${o===0}" data-plan="${o}">
      <span class="plan__name">${d.name}</span>
      <span class="plan__price" data-plan-price></span>
      <span class="plan__per" data-plan-per></span>
    </button>`).join("");const m=$(r,d=>{n=+d.dataset.plan,M()}),A=$(c(".pay",e),d=>{l=d.dataset.pay,M()});function M(){const d=G()==="year";x(".plan",r).forEach((L,e1)=>{const t1=X(k[e1]);c("[data-plan-price]",L).textContent=F(d?t1*12:t1),c("[data-plan-per]",L).textContent=d?"на рік":"на місяць"});const o=X(k[n]),u=d?o*12:o*3;c("[data-sum]",e).textContent=F(u)+(d?" за рік":" за перші 3 місяці")}function S(d){x(".order__step",e).forEach(u=>{u.hidden=u.dataset.step!==String(d)}),x("[data-step-dot]",e).forEach(u=>{const L=+u.dataset.stepDot;u.classList.toggle("is-done",L<d),L===d?u.setAttribute("aria-current","step"):u.removeAttribute("aria-current")}),c(`.order__step[data-step="${d}"]`,e).querySelector('input, [role="radio"][aria-checked="true"], button.btn')?.focus({preventScroll:!0})}function w(d){a.reset(),x("[aria-invalid]",a).forEach(o=>o.removeAttribute("aria-invalid")),x(".form__status",a).forEach(o=>{o.textContent="",o.className="form__status"}),n=Number.isFinite(d)?d:0,m.select(x(".plan",r)[n]),c('.pay [data-pay="installment"]',e).hidden=G()!=="year",A.select(c('.pay [data-pay="card"]',e)),S(1),typeof e.showModal=="function"?e.showModal():e.setAttribute("open",""),document.body.classList.add("order-open")}function P(){typeof e.close=="function"?e.close():e.removeAttribute("open")}e.addEventListener("close",()=>document.body.classList.remove("order-open")),e.addEventListener("click",d=>{d.target===e&&P()}),document.addEventListener("click",d=>{const o=d.target.closest("[data-order]");o&&(d.preventDefault(),w(o.dataset.plan!=null?+o.dataset.plan:0))}),x("[data-close]",e).forEach(d=>d.addEventListener("click",P)),c("[data-next]",e).addEventListener("click",()=>{p(c('.order__step[data-step="1"]',e),c('.order__step[data-step="1"] .form__status',e))&&S(2)}),c("[data-back]",e).addEventListener("click",()=>S(1));const O=c(".order__done",e);function K(d){const o=k[n].name,u=a.plate.value.trim().toUpperCase(),L=l==="manager"||l==="invoice";O.dataset.state=d,c("[data-done-title]",e).textContent={paid:"Оплачено",pending:"Очікує оплату",error:"Помилка оплати"}[d],c("[data-done-text]",e).textContent=d==="paid"?`Тариф «${o}» для ${u}. Захист почне діяти через 3 доби. Ми надішлемо SMS із датою активації.`:d==="error"?"Платіж не пройшов. Перевірте дані картки або оберіть інший спосіб оплати.":L?`Тариф «${o}» для ${u}. Менеджер звʼяжеться з вами, щоб ${l==="invoice"?"надіслати рахунок":"узгодити оплату"}. Захист почне діяти через 3 доби після оплати.`:`Тариф «${o}» для ${u}. Завершіть оплату на сторінці платіжної системи, потім перевірте статус.`,c("[data-check]",e).hidden=d!=="pending"||L,c("[data-retry]",e).hidden=d!=="error"}return c("[data-pay-go]",e).addEventListener("click",d=>{const o=d.currentTarget;o.disabled=!0,o.textContent="Обробка…",setTimeout(()=>{o.disabled=!1,o.textContent="Оплатити",K("pending"),S(3)},I?0:900)}),c("[data-check]",e).addEventListener("click",d=>{const o=d.currentTarget;o.disabled=!0,o.textContent="Перевіряємо…",setTimeout(()=>{o.disabled=!1,o.textContent="Перевірити оплату",K(new URLSearchParams(location.search).get("pay")==="error"?"error":"paid")},I?0:1100)}),c("[data-retry]",e).addEventListener("click",()=>S(2)),w}}();
