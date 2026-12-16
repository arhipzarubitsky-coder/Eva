(function(){const u={dark:{"--rc-base":"#1d1c22","--rc-shadow":"0 22px 44px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)","--rc-ink":"#f4f4f5","--rc-muted":"rgba(244, 244, 245, 0.6)","--rc-tile":"linear-gradient(180deg, #3a3644 0%, #27242f 100%)","--rc-tile-edge":"rgba(255, 255, 255, 0.07)","--rc-tile-highlight":"rgba(255, 255, 255, 0.12)","--rc-tile-shadow":"0 4px 10px -4px rgba(0, 0, 0, 0.7)","--rc-rim":"rgba(255, 255, 255, 0.07)","--rc-rim-highlight":"rgba(255, 255, 255, 0.1)"},light:{"--rc-base":"#e7e7ea","--rc-shadow":"0 22px 44px -22px rgba(24, 24, 27, 0.3), 0 6px 16px -10px rgba(24, 24, 27, 0.16)","--rc-ink":"#18181b","--rc-muted":"rgba(24, 24, 27, 0.6)","--rc-tile":"linear-gradient(180deg, #ffffff 0%, #f6f6f8 100%)","--rc-tile-edge":"rgba(24, 24, 27, 0.08)","--rc-tile-highlight":"rgba(255, 255, 255, 1)","--rc-tile-shadow":"0 4px 10px -5px rgba(24, 24, 27, 0.25)","--rc-rim":"rgba(24, 24, 27, 0.08)","--rc-rim-highlight":"rgba(255, 255, 255, 0.8)"}},x=900,P=1.2,C=1400,O=.35,G=`#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,N=`#version 300 es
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
}`,Y=`#version 300 es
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
const float OVERSCAN = ${P.toFixed(2)};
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
}`,_=(l,e,a)=>Math.min(a,Math.max(e,l)),j=l=>typeof l=="number"?`${l}px`:l,o1=l=>{const e=String(l||"").trim(),a=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(e);if(a){const o=a[1].length===3?a[1].replace(/./g,E=>E+E):a[1];return[0,2,4].map(E=>parseInt(o.slice(E,E+2),16)/255)}const p=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(e);return p?[p[1],p[2],p[3]].map(o=>_(parseFloat(o)/255,0,1)):[1,1,1]},Z=(l,e,a)=>{const p=l.createShader(e);return p?(l.shaderSource(p,a),l.compileShader(p),l.getShaderParameter(p,l.COMPILE_STATUS)?p:(console.error(l.getShaderInfoLog(p)),l.deleteShader(p),null)):null},K=(l,e)=>{const a=Z(l,l.VERTEX_SHADER,G),p=Z(l,l.FRAGMENT_SHADER,e),o=a&&p?l.createProgram():null;if(!a||!p||!o)return a&&l.deleteShader(a),p&&l.deleteShader(p),null;if(l.attachShader(o,a),l.attachShader(o,p),l.bindAttribLocation(o,0,"aPosition"),l.linkProgram(o),l.deleteShader(a),l.deleteShader(p),!l.getProgramParameter(o,l.LINK_STATUS))return console.error(l.getProgramInfoLog(o)),l.deleteProgram(o),null;const E={},R=l.getProgramParameter(o,l.ACTIVE_UNIFORMS);for(let c=0;c<R;c++){const v=l.getActiveUniform(o,c);v&&(E[v.name]=l.getUniformLocation(o,v.name))}return{program:o,uniforms:E}},F=(l,e,a,p)=>{const o=l/Math.max(1,e),E=o>a?a/o:1,R=o>a?1:o/a,c=p?-E:E;return[c,-R,.5-c*.5,.5+R*.5]},H=(l,e,a,p)=>{const o=l/Math.max(1,e),E=l*(o>p?p/o:1);return Math.max(0,Math.log2(Math.max(1,E/Math.max(1,a)))-.5)},b=l=>{const e=l.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"default"});if(!e)return null;const a=K(e,N),p=K(e,B),o=K(e,Y);if(!a||!p||!o){for(const s of[a,p,o])s&&e.deleteProgram(s.program);return null}const E=(s,d)=>{const T=e.createTexture();return e.bindTexture(e.TEXTURE_2D,T),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,s?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,d),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,d),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([0,0,0,255])),T},R=()=>{const s=E(!1,e.MIRRORED_REPEAT),d=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,d),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,s,0),e.bindFramebuffer(e.FRAMEBUFFER,null),{texture:s,framebuffer:d,width:1,height:1}},c=(s,d,T)=>{s.width===d&&s.height===T||(s.width=d,s.height=T,e.bindTexture(e.TEXTURE_2D,s.texture),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,d,T,0,e.RGBA,e.UNSIGNED_BYTE,null))},v=e.createVertexArray();e.bindVertexArray(v);const h=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,h),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.disable(e.BLEND),e.disable(e.DEPTH_TEST);const k={video:E(!0,e.CLAMP_TO_EDGE),cam:E(!0,e.CLAMP_TO_EDGE)},M=R(),S=R(),q=R(),I=new Float32Array(9),X=(s,d)=>(e.bindFramebuffer(e.FRAMEBUFFER,s?s.framebuffer:null),e.viewport(0,0,s?s.width:l.width,s?s.height:l.height),e.useProgram(d.program),d.uniforms),$=(s,d)=>{e.activeTexture(e.TEXTURE0+s),e.bindTexture(e.TEXTURE_2D,d)};return{upload:(s,d)=>{try{return e.bindTexture(e.TEXTURE_2D,k[s]),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,d),e.generateMipmap(e.TEXTURE_2D),!0}catch{return!1}},renderEnv:({width:s,height:d,scale:T,blur:Q,roughness:t1,video:W,cam:U})=>{const a1=_(2.5/Math.max(Q,.01),.12,T),L=Math.max(8,Math.ceil(s*P*a1)),J=Math.max(8,Math.ceil(d*P*a1));c(M,L,J),c(S,L,J),c(q,L,J);const e1=s/Math.max(1,d),n1=1-(1-W.mix)*(1-U.mix),z=n1>0?U.mix/n1:0;let m=X(M,a);$(0,k.video),$(1,k.cam),e.uniform1i(m.uVideo,0),e.uniform1i(m.uCam,1),e.uniform4fv(m.uVideoMap,W.ready?F(W.width,W.height,e1,!1):[1,1,0,0]),e.uniform4fv(m.uCamMap,U.ready?F(U.width,U.height,e1,!0):[1,1,0,0]),e.uniform2f(m.uWeights,W.ready&&n1>0?1-z:0,U.ready?z:0),e.uniform2f(m.uLod,W.ready?H(W.width,W.height,L,e1):0,U.ready?H(U.width,U.height,L,e1):0),e.drawArrays(e.TRIANGLES,0,3),m=X(S,p),$(0,M.texture),e.uniform1i(m.uTexture,0),e.uniform2f(m.uStep,1/L,0),e.uniform1f(m.uSigma,Q*a1),e.drawArrays(e.TRIANGLES,0,3),m=X(q,p),$(0,S.texture),e.uniform1i(m.uTexture,0),e.uniform2f(m.uStep,0,1/J),e.uniform1f(m.uSigma,(Q*(1+1.5*t1)+10*t1)*a1),e.drawArrays(e.TRIANGLES,0,3)},renderPlate:({width:s,height:d,rotateX:T,rotateY:Q,capture:t1,glare:W,pointerX:U,pointerY:a1,settings:L})=>{const J=Math.cos(T),e1=Math.sin(T),n1=Math.cos(Q),z=Math.sin(Q);I.set([n1,e1*z,-J*z,0,J,e1,z,-e1*n1,J*n1]);const m=X(null,o);$(0,q.texture),e.uniform1i(m.uEnv,0),e.uniform2f(m.uEnvSize,q.width,q.height),e.uniform2f(m.uSize,s,d),e.uniform1f(m.uRadius,L.radius),e.uniform1f(m.uScale,l.width/Math.max(1,s)),e.uniformMatrix3fv(m.uRotate,!1,I),e.uniform1f(m.uCapture,t1),e.uniform1f(m.uBlur,L.blurStrength),e.uniform1f(m.uRough,L.roughness),e.uniform1f(m.uMetal,L.metalness),e.uniform3fv(m.uTint,L.tint),e.uniform1f(m.uGray,L.grayscale),e.uniform1f(m.uWarp,L.warp),e.uniform1f(m.uWarpScale,L.warpScale),e.uniform1f(m.uShine,L.shine),e.uniform1f(m.uBevel,L.bevel),e.uniform1f(m.uGlare,W),e.uniform2f(m.uPointer,U,a1),e.uniform1f(m.uTheme,L.theme),e.drawArrays(e.TRIANGLES,0,3)},dispose:()=>{if(!e.isContextLost()){for(const s of[M,S,q])e.deleteFramebuffer(s.framebuffer),e.deleteTexture(s.texture);e.deleteTexture(k.video),e.deleteTexture(k.cam),e.deleteBuffer(h),e.deleteVertexArray(v);for(const s of[a,p,o])e.deleteProgram(s.program)}}}},A={badge:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/></svg>'};function D(l,e={}){const a=Object.assign({name:"Alexander Doe",role:"Senior Developer",badge:"Verified",status:"Active",statusColor:"#22c55e",idLabel:"ID number",idValue:"8901 2345 6789",tileIcon:"",content:null,theme:"dark",videoSrc:"",tint:"#ffffff",metalness:1,roughness:.3,blurStrength:6,grayscale:1,warp:.6,warpScale:1,shine:1,bevel:3,glare:.5,enableTilt:!0,tiltStrength:12,pointer:!0,intro:!0,width:320,height:500,radius:24,maxDpr:2,className:""},e),p=a.theme==="light"?"light":"dark",o={tint:o1(a.tint).map(f=>Math.pow(f,2.2)),metalness:_(a.metalness,0,1),roughness:_(a.roughness,0,1),blurStrength:_(a.blurStrength,0,40),grayscale:_(a.grayscale,0,1),warp:_(a.warp,0,2),warpScale:_(a.warpScale,.2,4),shine:_(a.shine,0,3),bevel:_(a.bevel,0,16),glare:_(a.glare,0,1),enableTilt:a.enableTilt,tiltStrength:_(a.tiltStrength,0,45),radius:Math.max(0,a.radius),theme:p==="light"?1:0,intro:a.intro},E={current:o},R=Math.max(0,a.radius),c=document.createElement("div");c.className=`reflective-card ${a.className}`.trim();const v={...u[p],"--rc-width":j(a.width),"--rc-height":j(a.height),"--rc-radius":`${R}px`,"--rc-pad":`${Math.round(_(R*.8,16,22))}px`,"--rc-tile-radius":`${Math.round(_(R*.5,8,14))}px`,"--rc-status":a.statusColor};for(const f in v)c.style.setProperty(f,v[f]);const h=a.content??`
    ${a.badge||a.status?`
      <div class="reflective-card__header">
        ${a.badge?`<span class="reflective-card__badge">${A.badge}${a.badge}</span>`:""}
        ${a.status?`<span class="reflective-card__status"><span class="reflective-card__dot"></span>${a.status}</span>`:""}
      </div>`:""}
    <div class="reflective-card__identity">
      ${a.name?`<h3 class="reflective-card__name">${a.name}</h3>`:""}
      ${a.role?`<p class="reflective-card__role">${a.role}</p>`:""}
    </div>
    ${a.idLabel||a.idValue?`
      <div class="reflective-card__footer">
        <div class="reflective-card__id">
          ${a.idLabel?`<span class="reflective-card__label">${a.idLabel}</span>`:""}
          ${a.idValue?`<span class="reflective-card__value">${a.idValue}</span>`:""}
        </div>
        ${a.tileIcon?`<span class="reflective-card__tile">${a.tileIcon}</span>`:""}
      </div>`:""}`;c.innerHTML=`
    <div class="reflective-card__body">
      <canvas class="reflective-card__canvas" aria-hidden="true"></canvas>
      <div class="reflective-card__content">${h}</div>
      <span class="reflective-card__rim"></span>
    </div>
    <video class="reflective-card__media" muted loop playsinline crossorigin="anonymous" aria-hidden="true"></video>
    <video class="reflective-card__media" muted playsinline aria-hidden="true"></video>`,l.appendChild(c);const k=c.querySelector(".reflective-card__body"),M=c.querySelector("canvas"),[S,q]=c.querySelectorAll("video"),I=window.matchMedia("(prefers-reduced-motion: reduce)").matches;o.intro&&!I&&(c.style.setProperty("--rc-presence","0"),c.style.setProperty("--rc-lift","14px"));const X=b(M),$={p:0,v:0,target:0},t={p:0,v:0,target:0},r={p:0,target:0},i={x:0,y:0},n={width:k.offsetWidth,height:k.offsetHeight,scale:1},s=f=>({element:f,src:"",time:-1,ready:!1,failed:!1,width:0,height:0,mix:0}),d={video:s(S),cam:s(q)};let T=1,Q=0,t1=0,W=null,U=0,a1=0,L=!0,J=document.visibilityState!=="hidden",e1=!1,n1="",z=!1,m=!1,u1=!1;const v1=()=>{const{enableTilt:f,tiltStrength:g}=E.current,w=f&&!I?g:0,y=c.style;y.setProperty("--rc-rotate-x",`${(t.p*w).toFixed(3)}deg`),y.setProperty("--rc-rotate-y",`${(-$.p*w).toFixed(3)}deg`);const V=1-Math.pow(1-T,3);y.setProperty("--rc-presence",V.toFixed(4)),y.setProperty("--rc-lift",`${((1-V)*14).toFixed(2)}px`)},h1=(f,g)=>{const w=g.element,y=w.srcObject?"stream":w.currentSrc;if(y!==g.src&&(g.src=y,g.failed=!1,g.time=-1),!y)return g.ready=!1,!1;if(w.error)return g.failed=!0,!1;if(w.readyState<2||!w.videoWidth)return!1;const V=w.currentTime;return g.ready&&V===g.time?!1:!X||!X.upload(f,w)?(g.failed=!0,!1):(g.time=V,g.width=w.videoWidth,g.height=w.videoHeight,g.ready=!0,!0)},_1=(f,g)=>{const w=f.ready&&!f.failed&&f.src?1:0,y=f.mix;return f.mix+=(w-f.mix)*(1-Math.exp(-g/O)),Math.abs(w-f.mix)<.002&&(f.mix=w),f.mix!==y};let f1=!1;const E1=()=>{n.width=k.offsetWidth,n.height=k.offsetHeight,n.scale=Math.min(window.devicePixelRatio||1,a.maxDpr);const f=Math.max(1,Math.round(n.width*n.scale)),g=Math.max(1,Math.round(n.height*n.scale));(M.width!==f||M.height!==g)&&(M.width=f,M.height=g),z=!0},g1=()=>{f1=!0,s1()},x1=f=>{if(U=0,f1&&(f1=!1,E1()),e1)return;const g=Math.min(.05,(f-a1)/1e3||0);a1=f;const w=f<t1||m,y=w?24:120,V=w?9:16,l1=Math.max(1,Math.ceil(g/(1/120))),d1=g/l1;for(let r1=0;r1<l1;r1++)for(const i1 of[$,t])i1.v+=(y*(i1.target-i1.p)-V*i1.v)*d1,i1.p+=i1.v*d1;const w1=r.target>r.p?.18:w?.9:.45;r.p+=(r.target-r.p)*(1-Math.exp(-g/w1)),T<1&&(T=_((f-Q)/650,0,1));const b1=Math.abs($.target-$.p)>5e-4||Math.abs(t.target-t.p)>5e-4||Math.abs($.v)>5e-4||Math.abs(t.v)>5e-4||Math.abs(r.target-r.p)>.002||T<1;b1||($.p=$.target,t.p=t.target,$.v=0,t.v=0,r.p=r.target),v1();let m1=!1;if(X){d.cam.mix<1&&h1("video",d.video)&&(z=!0),h1("cam",d.cam)&&(z=!0);for(const c1 of[d.video,d.cam])c1.src&&!c1.failed&&!c1.element.paused&&(m1=!0),_1(c1,g)&&(z=!0),c1.mix>0&&c1.mix<1&&(m1=!0);const r1=E.current,i1=`${r1.blurStrength}|${r1.roughness}|${n.width}|${n.height}|${n.scale}`;i1!==n1&&(n1=i1,z=!0),z&&(d.video.mix>0||d.cam.mix>0)&&X.renderEnv({width:n.width,height:n.height,scale:n.scale,blur:r1.blurStrength,roughness:r1.roughness,video:d.video,cam:d.cam}),z=!1;const y1=(r1.enableTilt&&!I?r1.tiltStrength:0)*(Math.PI/180);X.renderPlate({width:n.width,height:n.height,rotateX:t.p*y1,rotateY:-$.p*y1,capture:1-(1-d.video.mix)*(1-d.cam.mix),glare:r1.glare*r.p,pointerX:i.x,pointerY:i.y,settings:r1})}(b1||m1)&&L&&J&&(U=requestAnimationFrame(x1))},s1=()=>{U||e1||!L||!J||(a1=performance.now(),U=requestAnimationFrame(x1))},p1=(f,g,w=!0)=>{$.target=_(f,-1,1),t.target=_(g,-1,1),r.target=w?1:0,t1=0,s1()};if(a.pointer){const f=y=>{const V=c.getBoundingClientRect();if(!V.width||!V.height)return;const l1=(y.clientX-V.left)/V.width*2-1,d1=(y.clientY-V.top)/V.height*2-1;i.x=l1*n.width*.5,i.y=d1*n.height*.5,m=!1,u1=!0,p1(l1,d1)},g=()=>{u1=!1,p1(0,0,!1)};c.addEventListener("pointerenter",y=>{y.pointerType==="mouse"&&f(y)}),c.addEventListener("pointermove",y=>{(y.pointerType==="mouse"||y.pointerId===W)&&f(y)}),c.addEventListener("pointerleave",y=>{y.pointerType==="mouse"&&g()}),c.addEventListener("pointerdown",y=>{y.pointerType!=="mouse"&&(W=y.pointerId,f(y))});const w=y=>{y.pointerId===W&&(W=null,g())};c.addEventListener("pointerup",w),c.addEventListener("pointercancel",w)}M.addEventListener("webglcontextlost",f=>{f.preventDefault(),e1=!0,cancelAnimationFrame(U),U=0}),new ResizeObserver(()=>{g1(),s1()}).observe(k),g1(),new IntersectionObserver(f=>{L=f.some(g=>g.isIntersecting),!I&&S.currentSrc&&(L?S.play().catch(()=>{}):S.pause()),s1()}).observe(c),document.addEventListener("visibilitychange",()=>{J=document.visibilityState!=="hidden",s1()});for(const f of["loadeddata","playing","seeked","emptied","error"])S.addEventListener(f,()=>s1());return a.videoSrc&&(S.src=a.videoSrc,I||S.play().catch(()=>{})),o.intro&&!I&&($.p=.62,t.p=-.55,r.p=1,i.x=.62*n.width*.5,i.y=-.55*n.height*.5,T=0,Q=performance.now(),t1=performance.now()+C),v1(),s1(),{root:c,aim(f,g,w=!0){u1||(m=!0,i.x=_(f,-1,1)*n.width*.5,i.y=_(g,-1,1)*n.height*.5,p1(f,g,w))}}}window.ReflectiveCard=D})(),function(){const u='<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',x=[{name:"Базовий",price:"299 ₴",items:["1 евакуація на рік","Радіус 30 км","СТО зі списку партнерів"],tint:"#8f98ad"},{name:"Розширений",tag:"Популярний",price:"499 ₴",items:["3 евакуації на рік","Радіус 50 км","Будь-який СТО","Пріоритетна подача"],tint:"#a4adc2"},{name:"Преміум",price:"799 ₴",items:["Евакуації без ліміту","Радіус 100 км","Підмінне авто"],tint:"#c99a5e"}];let P="month";const C=c=>parseInt(c.price,10),O=c=>P==="year"?`${(C(c)*12).toLocaleString("uk-UA")} ₴<small>на рік</small>`:`${c.price}<small>на місяць</small>`,G=c=>`
    <div class="tariff">
      <div class="tariff__head">
        <span class="tariff__name">${c.name}</span>
        ${c.tag?`<span class="tariff__tag">${c.tag}</span>`:""}
      </div>
      <div class="tariff__price">${O(c)}</div>
      <ul class="tariff__list">${c.items.map(v=>`<li>${u}${v}</li>`).join("")}</ul>
    </div>`,N=document.querySelector(".tariffs"),B=document.querySelector(".tariffs__spinner"),Y=document.querySelector(".tariffs__dots");if(!N||!B||!window.ReflectiveCard)return;const _=window.matchMedia("(prefers-reduced-motion: reduce)").matches,j=x.length,o1=360/j,Z=[],K=[];x.forEach((c,v)=>{const h=document.createElement("div");h.className="tariffs__slot",B.appendChild(h),Z.push(h)});const F=x.map((c,v)=>{const h=document.createElement("button");return h.type="button",h.className="tariffs__dot",h.textContent=c.name,h.addEventListener("click",()=>l(v)),Y.appendChild(h),h});let H=0,b=0,A=0;function D(){const c=N.getBoundingClientRect(),v=Math.max(1,c.height-window.innerHeight);return Math.min(1,Math.max(0,-c.top/v))}function l(c){const v=N.offsetHeight-window.innerHeight,h=N.getBoundingClientRect().top+window.scrollY;window.scrollTo({top:h+v*(c/(j-1)),behavior:_?"auto":"smooth"})}let e=-1;const a=window.evaPricing={tariffs:x,front:0,monthly:C,get period(){return P},setPeriod(c){P=c==="year"?"year":"month",N.querySelectorAll(".tariff").forEach(v=>{const h=x.find(M=>M.name===v.querySelector(".tariff__name")?.textContent),k=v.querySelector(".tariff__price");h&&k&&(k.innerHTML=O(h))})}};function p(){A=0,H=D()*o1*(j-1),b+=(H-b)*(_?1:.09),Math.abs(H-b)<.01&&(b=H);const v=B.offsetWidth*(window.innerWidth<640?.8:1.35);let h=0,k=-2;Z.forEach((M,S)=>{const q=(S*o1-b)*Math.PI/180,I=Math.cos(q),X=Math.sin(q)*v,$=(I-1)*v*.9,t=-Math.sin(q)*38;M.style.transform=`translate3d(${X.toFixed(1)}px, 0, ${$.toFixed(1)}px) rotateY(${t.toFixed(2)}deg)`,M.style.opacity=(.35+.65*(I+1)/2).toFixed(3),M.style.zIndex=String(Math.round(I*10)+10),I>k&&(k=I,h=S),K[S]?.aim(Math.sin(q)*.9,-.12,I>.2)}),F.forEach((M,S)=>M.setAttribute("aria-current",S===h?"true":"false")),h!==e&&(e=h,a.front=h,document.dispatchEvent(new CustomEvent("eva:front",{detail:{index:h,tariff:x[h]}}))),b!==H&&(A=requestAnimationFrame(p))}const o=()=>{A||(A=requestAnimationFrame(p))};window.addEventListener("scroll",o,{passive:!0}),window.addEventListener("resize",o,{passive:!0});function E(){const c=document.body.classList.contains("perf-low");x.forEach((v,h)=>{setTimeout(()=>{K[h]=ReflectiveCard(Z[h],{content:G(v),tint:v.tint,metalness:1,roughness:.3,blurStrength:6,shine:1,glare:.5,tiltStrength:14,pointer:!0,radius:22,maxDpr:c?1:1.5}),o()},150+h*220)})}const R=()=>{if(!document.body.classList.contains("bento-ready")){setTimeout(R,200);return}new IntersectionObserver((c,v)=>{c.some(h=>h.isIntersecting)&&(v.disconnect(),E(),o())},{rootMargin:"0px 0px -25% 0px"}).observe(N)};document.body.classList.contains("entered")?R():new MutationObserver((c,v)=>{document.body.classList.contains("entered")&&(v.disconnect(),R())}).observe(document.body,{attributes:!0,attributeFilter:["class"]}),o()}(),function(){const u=P=>{P&&new IntersectionObserver((C,O)=>{C.some(G=>G.isIntersecting)&&(O.disconnect(),P.classList.add("is-in"))},{threshold:.15}).observe(P)},x=()=>{u(document.getElementById("home"));const P=()=>document.body.classList.contains("bento-ready")?setTimeout(()=>u(document.querySelector(".tariffs")),300):setTimeout(P,200);P()};document.body.classList.contains("entered")?x():new MutationObserver((P,C)=>{document.body.classList.contains("entered")&&(C.disconnect(),x())}).observe(document.body,{attributes:!0,attributeFilter:["class"]})}(),window.EVA_UA_MAP={w:1e3,h:669,dots:[568,8,1,614,8,1,644,8,1,576,21,1,591,21,1,606,21,1,621,21,1,636,21,1,652,21,1,492,34,1,508,34,1,523,34,1,538,34,1,553,34,1,568,34,1,583,34,1,598,34,1,614,34,1,629,34,1,644,34,1,659,34,1,136,47,1,152,47,1,167,47,1,182,47,1,197,47,1,212,47,1,227,47,1,485,47,1,500,47,1,515,47,1,530,47,1,545,47,1,561,47,1,576,47,1,591,47,1,606,47,1,621,47,1,636,47,1,652,47,1,667,47,1,129,60,1,144,60,1,159,60,1,174,60,1,189,60,1,205,60,1,220,60,1,235,60,1,250,60,1,265,60,1,477,60,1,492,60,1,508,60,1,523,60,1,538,60,1,553,60,1,568,60,1,583,60,1,598,60,1,614,60,1,629,60,1,644,60,1,659,60,1,91,73,1,106,73,1,121,73,1,136,73,1,152,73,1,167,73,1,182,73,1,197,73,1,212,73,1,227,73,1,242,73,1,258,73,1,273,73,1,288,73,1,303,73,1,318,73,1,333,73,1,348,73,1,379,73,1,470,73,1,485,73,1,500,73,1,515,73,1,530,73,1,545,73,1,561,73,1,576,73,1,591,73,1,606,73,1,621,73,1,636,73,1,652,73,1,667,73,1,98,86,1,114,86,1,129,86,1,144,86,1,159,86,1,174,86,1,189,86,1,205,86,1,220,86,1,235,86,1,250,86,1,265,86,1,280,86,1,295,86,1,311,86,1,326,86,1,341,86,1,356,86,1,371,86,1,386,86,1,402,86,1,417,86,0,432,86,0,447,86,0,477,86,1,492,86,1,508,86,1,523,86,1,538,86,1,553,86,1,568,86,1,583,86,1,598,86,1,614,86,1,629,86,1,644,86,1,659,86,1,106,99,1,121,99,1,136,99,1,152,99,1,167,99,1,182,99,1,197,99,1,212,99,1,227,99,1,242,99,1,258,99,1,273,99,1,288,99,1,303,99,1,318,99,1,333,99,1,348,99,1,364,99,1,379,99,1,394,99,1,409,99,0,424,99,0,439,99,0,455,99,0,470,99,1,485,99,1,500,99,1,515,99,1,530,99,1,545,99,1,561,99,1,576,99,1,591,99,1,606,99,1,621,99,1,636,99,1,652,99,1,667,99,1,682,99,1,712,99,1,114,113,1,129,113,1,144,113,1,159,113,1,174,113,1,189,113,1,205,113,1,220,113,1,235,113,1,250,113,1,265,113,1,280,113,1,295,113,1,311,113,1,326,113,1,341,113,1,356,113,1,371,113,1,386,113,1,402,113,1,417,113,0,432,113,0,447,113,0,462,113,0,477,113,1,492,113,1,508,113,1,523,113,1,538,113,1,553,113,1,568,113,1,583,113,1,598,113,1,614,113,1,629,113,1,644,113,1,659,113,1,674,113,1,689,113,1,705,113,1,720,113,1,121,126,1,136,126,1,152,126,1,167,126,1,182,126,1,197,126,1,212,126,1,227,126,1,242,126,1,258,126,1,273,126,1,288,126,1,303,126,1,318,126,1,333,126,1,348,126,1,364,126,1,379,126,1,394,126,1,409,126,0,424,126,0,439,126,0,455,126,0,470,126,0,485,126,1,500,126,1,515,126,1,530,126,1,545,126,1,561,126,1,576,126,1,591,126,1,606,126,1,621,126,1,636,126,1,652,126,1,667,126,1,682,126,1,697,126,1,712,126,1,727,126,1,114,139,1,129,139,1,144,139,1,159,139,1,174,139,1,189,139,1,205,139,1,220,139,1,235,139,1,250,139,1,265,139,1,280,139,1,295,139,1,311,139,1,326,139,1,341,139,1,356,139,1,371,139,1,386,139,1,402,139,1,417,139,0,432,139,0,447,139,0,462,139,0,477,139,0,492,139,0,508,139,1,523,139,1,538,139,1,553,139,1,568,139,1,583,139,1,598,139,1,614,139,1,629,139,1,644,139,1,659,139,1,674,139,1,689,139,1,705,139,1,720,139,1,735,139,1,121,152,1,136,152,1,152,152,1,167,152,1,182,152,1,197,152,1,212,152,1,227,152,1,242,152,1,258,152,1,273,152,1,288,152,1,303,152,1,318,152,1,333,152,1,348,152,1,364,152,1,379,152,1,394,152,1,409,152,0,424,152,0,439,152,0,455,152,0,470,152,0,485,152,0,500,152,0,515,152,1,530,152,1,545,152,1,561,152,1,576,152,1,591,152,1,606,152,1,621,152,1,636,152,1,652,152,1,667,152,1,682,152,1,697,152,1,712,152,1,727,152,1,114,165,1,129,165,1,144,165,1,159,165,1,174,165,1,189,165,1,205,165,1,220,165,1,235,165,1,250,165,1,265,165,1,280,165,1,295,165,1,311,165,1,326,165,1,341,165,1,356,165,1,371,165,1,386,165,1,402,165,1,417,165,0,432,165,0,447,165,0,462,165,0,477,165,0,492,165,0,508,165,0,523,165,0,538,165,0,553,165,1,568,165,1,583,165,1,598,165,1,614,165,1,629,165,1,644,165,1,659,165,1,674,165,1,689,165,1,705,165,1,720,165,1,735,165,1,765,165,1,841,165,1,91,178,1,106,178,1,121,178,1,136,178,1,152,178,1,167,178,1,182,178,1,197,178,1,212,178,1,227,178,1,242,178,1,258,178,1,273,178,1,288,178,1,303,178,1,318,178,1,333,178,1,348,178,1,364,178,1,379,178,1,394,178,1,409,178,1,424,178,0,439,178,0,455,178,0,470,178,0,485,178,0,500,178,0,515,178,0,530,178,0,545,178,0,561,178,1,576,178,1,591,178,1,606,178,1,621,178,1,636,178,1,652,178,1,667,178,1,682,178,1,697,178,1,712,178,1,727,178,1,742,178,1,758,178,1,773,178,1,788,178,1,818,178,1,833,178,1,848,178,1,68,191,1,83,191,1,98,191,1,114,191,1,129,191,1,144,191,1,159,191,1,174,191,1,189,191,1,205,191,1,220,191,1,235,191,1,250,191,1,265,191,1,280,191,1,295,191,1,311,191,1,326,191,1,341,191,1,356,191,1,371,191,1,386,191,1,402,191,1,417,191,1,432,191,0,447,191,0,462,191,0,477,191,0,492,191,0,508,191,0,523,191,0,538,191,1,553,191,1,568,191,1,583,191,1,598,191,1,614,191,1,629,191,1,644,191,1,659,191,1,674,191,1,689,191,1,705,191,1,720,191,1,735,191,1,750,191,1,765,191,1,780,191,1,795,191,1,811,191,1,826,191,1,841,191,1,856,191,1,61,204,1,76,204,1,91,204,1,106,204,1,121,204,1,136,204,1,152,204,1,167,204,1,182,204,1,197,204,1,212,204,1,227,204,1,242,204,1,258,204,1,273,204,1,288,204,1,303,204,1,318,204,1,333,204,1,348,204,1,364,204,1,379,204,1,394,204,1,409,204,1,424,204,0,439,204,0,455,204,0,470,204,0,485,204,0,500,204,0,515,204,0,530,204,0,545,204,1,561,204,1,576,204,1,591,204,1,606,204,1,621,204,1,636,204,1,652,204,1,667,204,1,682,204,1,697,204,1,712,204,1,727,204,1,742,204,1,758,204,1,773,204,1,788,204,1,803,204,1,818,204,1,833,204,1,848,204,1,864,204,2,894,204,2,909,204,2,53,218,1,68,218,1,83,218,1,98,218,1,114,218,1,129,218,1,144,218,1,159,218,1,174,218,1,189,218,1,205,218,1,220,218,1,235,218,1,250,218,1,265,218,1,280,218,1,295,218,1,311,218,1,326,218,1,341,218,1,356,218,1,371,218,1,386,218,1,402,218,1,417,218,0,432,218,0,447,218,0,462,218,0,477,218,0,492,218,0,508,218,1,523,218,1,538,218,1,553,218,1,568,218,1,583,218,1,598,218,1,614,218,1,629,218,1,644,218,1,659,218,1,674,218,1,689,218,1,705,218,1,720,218,1,735,218,1,750,218,1,765,218,1,780,218,1,795,218,1,811,218,1,826,218,1,841,218,1,856,218,1,871,218,2,886,218,2,902,218,2,917,218,2,932,218,2,45,231,1,61,231,1,76,231,1,91,231,1,106,231,1,121,231,1,136,231,1,152,231,1,167,231,1,182,231,1,197,231,1,212,231,1,227,231,1,242,231,1,258,231,1,273,231,1,288,231,1,303,231,1,318,231,1,333,231,1,348,231,1,364,231,1,379,231,1,394,231,1,409,231,0,424,231,0,439,231,0,455,231,0,470,231,0,485,231,0,500,231,1,515,231,1,530,231,1,545,231,1,561,231,1,576,231,1,591,231,1,606,231,1,621,231,1,636,231,1,652,231,1,667,231,1,682,231,1,697,231,1,712,231,1,727,231,1,742,231,1,758,231,1,773,231,1,788,231,1,803,231,1,818,231,1,833,231,1,848,231,1,864,231,2,879,231,2,894,231,2,909,231,2,924,231,2,939,231,2,955,231,2,38,244,1,53,244,1,68,244,1,83,244,1,98,244,1,114,244,1,129,244,1,144,244,1,159,244,1,174,244,1,189,244,1,205,244,1,220,244,1,235,244,1,250,244,1,265,244,1,280,244,1,295,244,1,311,244,1,326,244,1,341,244,1,356,244,1,371,244,1,386,244,1,402,244,1,417,244,0,432,244,0,447,244,0,462,244,0,477,244,0,492,244,1,508,244,1,523,244,1,538,244,1,553,244,1,568,244,1,583,244,1,598,244,1,614,244,1,629,244,1,644,244,1,659,244,1,674,244,1,689,244,1,705,244,1,720,244,1,735,244,1,750,244,1,765,244,1,780,244,1,795,244,1,811,244,1,826,244,1,841,244,1,856,244,1,871,244,2,886,244,2,902,244,2,917,244,2,932,244,2,947,244,2,962,244,2,977,244,2,45,257,1,61,257,1,76,257,1,91,257,1,106,257,1,121,257,1,136,257,1,152,257,1,167,257,1,182,257,1,197,257,1,212,257,1,227,257,1,242,257,1,258,257,1,273,257,1,288,257,1,303,257,1,318,257,1,333,257,1,348,257,1,364,257,1,379,257,1,394,257,1,409,257,1,424,257,0,439,257,0,455,257,0,470,257,1,485,257,1,500,257,1,515,257,1,530,257,1,545,257,1,561,257,1,576,257,1,591,257,1,606,257,1,621,257,1,636,257,1,652,257,1,667,257,1,682,257,1,697,257,1,712,257,1,727,257,1,742,257,1,758,257,1,773,257,1,788,257,1,803,257,1,818,257,1,833,257,1,848,257,1,864,257,1,879,257,2,894,257,2,909,257,2,924,257,2,939,257,2,955,257,2,970,257,2,985,257,2,38,270,1,53,270,1,68,270,1,83,270,1,98,270,1,114,270,1,129,270,1,144,270,1,159,270,1,174,270,1,189,270,1,205,270,1,220,270,1,235,270,1,250,270,1,265,270,1,280,270,1,295,270,1,311,270,1,326,270,1,341,270,1,356,270,1,371,270,1,386,270,1,402,270,1,417,270,1,432,270,1,447,270,1,462,270,1,477,270,1,492,270,1,508,270,1,523,270,1,538,270,1,553,270,1,568,270,1,583,270,1,598,270,1,614,270,1,629,270,1,644,270,1,659,270,1,674,270,1,689,270,1,705,270,1,720,270,1,735,270,1,750,270,1,765,270,1,780,270,1,795,270,1,811,270,1,826,270,1,841,270,1,856,270,1,871,270,1,886,270,2,902,270,2,917,270,2,932,270,2,947,270,2,962,270,2,977,270,2,30,283,1,45,283,1,61,283,1,76,283,1,91,283,1,106,283,1,121,283,1,136,283,1,152,283,1,167,283,1,182,283,1,197,283,1,212,283,1,227,283,1,242,283,1,258,283,1,273,283,1,288,283,1,303,283,1,318,283,1,333,283,1,348,283,1,364,283,1,379,283,1,394,283,1,409,283,1,424,283,1,439,283,1,455,283,1,470,283,1,485,283,1,500,283,1,515,283,1,530,283,1,545,283,1,561,283,1,576,283,1,591,283,1,606,283,1,621,283,1,636,283,1,652,283,1,667,283,1,682,283,1,697,283,1,712,283,1,727,283,1,742,283,1,758,283,1,773,283,1,788,283,1,803,283,1,818,283,1,833,283,1,848,283,1,864,283,1,879,283,1,894,283,2,909,283,2,924,283,2,939,283,2,955,283,2,23,296,1,38,296,1,53,296,1,68,296,1,83,296,1,98,296,1,114,296,1,129,296,1,144,296,1,159,296,1,174,296,1,189,296,1,205,296,1,220,296,1,235,296,1,250,296,1,265,296,1,280,296,1,295,296,1,311,296,1,326,296,1,341,296,1,356,296,1,371,296,1,386,296,1,402,296,1,417,296,1,432,296,1,447,296,1,462,296,1,477,296,1,492,296,1,508,296,1,523,296,1,538,296,1,553,296,1,568,296,1,583,296,1,598,296,1,614,296,1,629,296,1,644,296,1,659,296,1,674,296,1,689,296,1,705,296,1,720,296,1,735,296,1,750,296,1,765,296,1,780,296,1,795,296,1,811,296,1,826,296,1,841,296,1,856,296,1,871,296,1,886,296,2,902,296,2,917,296,2,932,296,2,947,296,2,962,296,2,977,296,2,15,309,1,30,309,1,45,309,1,61,309,1,76,309,1,91,309,1,106,309,1,121,309,1,136,309,1,152,309,1,167,309,1,182,309,1,197,309,1,212,309,1,227,309,1,242,309,1,258,309,1,273,309,1,288,309,1,303,309,1,318,309,1,333,309,1,348,309,1,364,309,1,379,309,1,394,309,1,409,309,1,424,309,1,439,309,1,455,309,1,470,309,1,485,309,1,500,309,1,515,309,1,530,309,1,545,309,1,561,309,1,576,309,1,591,309,1,606,309,1,621,309,1,636,309,1,652,309,1,667,309,1,682,309,1,697,309,1,712,309,1,727,309,1,742,309,1,758,309,1,773,309,1,788,309,1,803,309,1,818,309,1,833,309,1,848,309,1,864,309,1,879,309,2,894,309,2,909,309,2,924,309,2,939,309,2,955,309,2,8,322,1,23,322,1,38,322,1,53,322,1,68,322,1,83,322,1,98,322,1,114,322,1,129,322,1,144,322,1,159,322,1,174,322,1,189,322,1,205,322,1,220,322,1,235,322,1,250,322,1,265,322,1,280,322,1,295,322,1,311,322,1,326,322,1,341,322,1,356,322,1,371,322,1,386,322,1,402,322,1,417,322,1,432,322,1,447,322,1,462,322,1,477,322,1,492,322,1,508,322,1,523,322,1,538,322,1,553,322,1,568,322,1,583,322,1,598,322,1,614,322,1,629,322,1,644,322,1,659,322,1,674,322,1,689,322,1,705,322,1,720,322,1,735,322,1,750,322,1,765,322,1,780,322,1,795,322,1,811,322,1,826,322,1,841,322,1,856,322,1,871,322,2,886,322,2,902,322,2,917,322,2,932,322,2,947,322,2,962,322,2,977,322,2,15,336,1,30,336,1,45,336,1,61,336,1,76,336,1,91,336,1,106,336,1,121,336,1,136,336,1,152,336,1,167,336,1,182,336,1,197,336,1,212,336,1,227,336,1,242,336,1,258,336,1,333,336,1,348,336,1,364,336,1,379,336,1,394,336,1,409,336,1,424,336,1,439,336,1,455,336,1,470,336,1,485,336,1,500,336,1,515,336,1,530,336,1,545,336,1,561,336,1,576,336,1,591,336,1,606,336,1,621,336,1,636,336,1,652,336,1,667,336,1,682,336,1,697,336,1,712,336,1,727,336,1,742,336,1,758,336,1,773,336,1,788,336,1,803,336,1,818,336,1,833,336,1,848,336,2,864,336,2,879,336,2,894,336,2,909,336,2,924,336,2,939,336,2,955,336,2,970,336,2,38,349,1,53,349,1,68,349,1,83,349,1,98,349,1,114,349,1,129,349,1,144,349,1,159,349,1,174,349,1,189,349,1,205,349,1,220,349,1,356,349,1,371,349,1,386,349,1,402,349,1,417,349,1,432,349,0,447,349,1,462,349,1,477,349,1,492,349,1,508,349,1,523,349,1,538,349,1,553,349,1,568,349,1,583,349,1,598,349,1,614,349,1,629,349,1,644,349,1,659,349,1,674,349,1,689,349,1,705,349,1,720,349,1,735,349,1,750,349,1,765,349,1,780,349,1,795,349,1,811,349,1,826,349,1,841,349,2,856,349,2,871,349,2,886,349,2,902,349,2,917,349,2,932,349,2,947,349,2,962,349,2,977,349,2,45,362,1,76,362,1,91,362,1,106,362,1,121,362,1,136,362,1,152,362,1,167,362,1,182,362,1,197,362,1,212,362,1,227,362,1,379,362,0,394,362,0,409,362,0,424,362,0,439,362,0,455,362,1,470,362,1,485,362,1,500,362,1,515,362,1,530,362,1,545,362,1,561,362,1,576,362,1,591,362,1,606,362,1,621,362,1,636,362,1,652,362,1,667,362,1,682,362,1,697,362,1,712,362,1,727,362,1,742,362,1,758,362,1,773,362,1,788,362,1,803,362,1,818,362,2,833,362,2,848,362,2,864,362,2,879,362,2,894,362,2,909,362,2,924,362,2,939,362,2,955,362,2,970,362,2,144,375,1,159,375,1,402,375,0,417,375,0,432,375,0,447,375,0,462,375,1,477,375,1,492,375,1,508,375,1,523,375,1,538,375,1,553,375,1,568,375,1,583,375,1,598,375,1,614,375,1,629,375,1,644,375,1,659,375,1,674,375,1,689,375,1,705,375,1,720,375,1,735,375,1,750,375,1,765,375,1,780,375,1,795,375,1,811,375,2,826,375,2,841,375,2,856,375,2,871,375,2,886,375,2,902,375,2,917,375,2,932,375,2,947,375,2,962,375,2,394,388,0,409,388,0,424,388,0,439,388,0,455,388,0,470,388,1,485,388,1,500,388,1,515,388,1,530,388,1,545,388,1,561,388,1,576,388,1,591,388,1,606,388,1,621,388,1,636,388,1,652,388,1,667,388,1,682,388,1,697,388,1,712,388,1,727,388,1,742,388,1,758,388,1,773,388,1,788,388,2,803,388,2,818,388,2,833,388,2,848,388,2,864,388,2,879,388,2,894,388,2,909,388,2,402,401,0,417,401,0,432,401,0,447,401,0,462,401,0,477,401,0,492,401,1,508,401,1,523,401,1,538,401,1,553,401,1,568,401,1,583,401,1,598,401,1,614,401,1,629,401,1,644,401,1,659,401,1,674,401,1,689,401,1,705,401,1,720,401,1,735,401,1,750,401,1,765,401,2,780,401,2,795,401,2,811,401,2,826,401,2,841,401,2,856,401,2,871,401,2,886,401,2,409,414,0,424,414,0,439,414,0,455,414,0,470,414,0,485,414,1,500,414,1,515,414,1,530,414,1,545,414,1,561,414,1,576,414,1,591,414,1,606,414,1,621,414,1,636,414,1,652,414,1,667,414,1,682,414,2,697,414,2,712,414,2,727,414,2,742,414,2,758,414,2,773,414,2,788,414,2,803,414,2,818,414,2,833,414,2,848,414,2,864,414,2,879,414,2,417,427,0,432,427,0,447,427,0,462,427,0,477,427,0,492,427,1,508,427,1,523,427,1,538,427,1,553,427,1,568,427,1,583,427,1,598,427,1,614,427,1,629,427,1,644,427,1,659,427,1,674,427,2,689,427,2,705,427,2,720,427,2,735,427,2,750,427,2,765,427,2,780,427,2,795,427,2,811,427,2,826,427,2,841,427,2,856,427,2,871,427,2,886,427,2,409,441,0,424,441,0,439,441,0,455,441,0,470,441,0,485,441,0,500,441,0,515,441,1,530,441,1,545,441,1,561,441,1,576,441,1,591,441,1,606,441,1,621,441,1,636,441,1,652,441,2,667,441,2,682,441,2,697,441,2,712,441,2,727,441,2,742,441,2,758,441,2,773,441,2,788,441,2,803,441,2,818,441,2,833,441,2,848,441,2,864,441,2,879,441,2,417,454,0,432,454,0,447,454,0,462,454,0,477,454,0,492,454,1,508,454,1,523,454,1,538,454,1,553,454,1,568,454,1,583,454,1,598,454,1,614,454,1,629,454,1,644,454,2,659,454,2,674,454,2,689,454,2,705,454,2,720,454,2,735,454,2,750,454,2,765,454,2,780,454,2,795,454,2,811,454,2,826,454,2,841,454,2,439,467,0,455,467,0,470,467,0,485,467,0,500,467,1,530,467,1,545,467,1,561,467,1,576,467,1,591,467,1,606,467,1,621,467,2,636,467,2,652,467,2,667,467,2,682,467,2,697,467,2,712,467,2,727,467,2,742,467,2,758,467,2,773,467,2,788,467,2,803,467,2,432,480,0,447,480,0,462,480,0,477,480,0,492,480,0,508,480,1,553,480,1,568,480,1,583,480,2,598,480,2,614,480,2,629,480,2,644,480,2,659,480,2,674,480,2,689,480,2,705,480,2,720,480,2,735,480,2,750,480,2,780,480,2,439,493,0,455,493,0,470,493,0,545,493,1,561,493,2,576,493,2,591,493,2,606,493,2,621,493,2,636,493,2,652,493,2,667,493,2,682,493,2,697,493,2,712,493,2,727,493,2,386,506,0,402,506,0,417,506,0,432,506,0,447,506,0,462,506,0,538,506,2,553,506,2,568,506,2,583,506,2,598,506,2,614,506,2,629,506,2,644,506,2,659,506,2,674,506,2,689,506,2,705,506,2,394,519,0,409,519,0,424,519,0,439,519,0,455,519,0,561,519,2,576,519,2,591,519,2,606,519,2,621,519,2,636,519,2,667,519,2,682,519,2,697,519,2,386,532,0,402,532,0,417,532,0,432,532,0,447,532,0,644,532,2,659,532,2,674,532,2,689,532,2,379,546,0,394,546,0,409,546,0,424,546,0,439,546,0,636,546,2,652,546,2,667,546,2,682,546,2,697,546,2,356,559,0,371,559,0,386,559,0,402,559,0,614,559,2,629,559,2,644,559,2,659,559,2,674,559,2,689,559,2,705,559,2,364,572,0,379,572,0,394,572,0,409,572,0,591,572,2,606,572,2,621,572,2,636,572,2,652,572,2,667,572,2,682,572,2,697,572,2,712,572,2,356,585,0,371,585,0,417,585,0,583,585,2,598,585,2,614,585,2,629,585,2,644,585,2,659,585,2,674,585,2,689,585,2,705,585,2,720,585,2,750,585,2,765,585,2,780,585,2,795,585,2,621,598,2,636,598,2,652,598,2,667,598,2,682,598,2,697,598,2,712,598,2,727,598,2,742,598,2,758,598,2,773,598,2,788,598,2,644,611,2,659,611,2,674,611,2,689,611,2,705,611,2,720,611,2,765,611,2,780,611,2,636,624,2,652,624,2,667,624,2,682,624,2,697,624,2,712,624,2,644,637,2,659,637,2,674,637,2,636,651,2,652,651,2,667,651,2,644,664,2],cities:{"Біла Церква":[441.3,216.2],Ізмаїл:[371.3,586.2],Подільськ:[409.4,386.6],Київ:[463.9,162.1],Львів:[106.3,212.9],Одеса:[475.5,492.2],Дніпро:[713.5,327.6],Вінниця:[351,263.6],Харків:[778.5,200.4],Ужгород:[10.5,314.3]}},function(){const u=document.querySelector(".ua-map"),x=window.EVA_UA_MAP;if(!u||!x)return;const P="http://www.w3.org/2000/svg",{w:C,h:O,dots:G,cities:N}=x,B=3.6,Y=["","",""];for(let b=0;b<G.length;b+=3){const A=G[b],D=G[b+1];Y[G[b+2]]+=`M${A-B} ${D}a${B} ${B} 0 1 0 ${B*2} 0a${B} ${B} 0 1 0 ${-B*2} 0`}const _=N.Київ,j=[["Подільськ","Одеса",.2],["Ізмаїл","Одеса",-.2]];function o1(b,A,D){const l=(b[0]+A[0])/2,e=(b[1]+A[1])/2,a=A[0]-b[0],p=A[1]-b[1],o=l-p*D,E=e+a*D;return`M${b[0]} ${b[1]}Q${o.toFixed(1)} ${E.toFixed(1)} ${A[0]} ${A[1]}`}const Z=`viewBox="0 0 ${C} ${O}" aria-hidden="true" focusable="false"`;u.innerHTML=`
    <svg class="ua-map__svg" ${Z}>
      <path class="ua-map__dots ua-map__dots--off" d="${Y[2]}"/>
      <path class="ua-map__dots ua-map__dots--front" d="${Y[1]}"/>
      <path class="ua-map__dots ua-map__dots--on" d="${Y[0]}"/>
    </svg>
    <svg class="ua-map__layer ua-map__wave-layer" ${Z}>
      <defs>
        <mask id="ua-dots" maskUnits="userSpaceOnUse" x="0" y="0" width="${C}" height="${O}">
          <path d="${Y[0]}" fill="#fff"/>
        </mask>
        <radialGradient id="ua-wave">
          <stop offset="0.62" stop-color="#ffb35c" stop-opacity="0"/>
          <stop offset="0.86" stop-color="#ffd29a" stop-opacity="0.95"/>
          <stop offset="1" stop-color="#ffb35c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g mask="url(#ua-dots)">
        <circle class="ua-map__wave" cx="${_[0]}" cy="${_[1]}" r="${C*.75}" fill="url(#ua-wave)"/>
      </g>
    </svg>
    <svg class="ua-map__layer ua-map__routes" ${Z}>${j.map(([b,A,D],l)=>{const e=o1(N[b],N[A],D);return`<path class="ua-route" d="${e}"/><path class="ua-route__run" d="${e}" pathLength="100" style="--r:${l}"/>`}).join("")}</svg>
    <div class="ua-map__pins"></div>`;const K='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',F=[["Київ",.15],["Одеса",.3],["Подільськ",.55],["Ізмаїл",.75]],H=u.querySelector(".ua-map__pins");if(H.innerHTML=F.map(([b,A],D)=>{const[l,e]=N[b];return`
      <div class="ua-pin" style="left:${(l/C*100).toFixed(2)}%;top:${(e/O*100).toFixed(2)}%;--delay:${A}s;--i:${D}">
        <span class="ua-pin__pulse"></span>
        <span class="ua-pin__body">
          <svg class="ua-pin__shape" viewBox="0 0 38 38" fill="none">
            <path class="ua-pin__shadow" d="M29.607 5.193c5.858 5.857 5.858 15.355 0 21.213l-9.9 9.9-.707.706-.708-.708-9.899-9.898c-5.857-5.858-5.857-15.356 0-21.213 5.858-5.858 15.356-5.858 21.214 0Z"/>
            <path class="ua-pin__fill" d="m28.9 25.698-9.9 9.9-9.9-9.9C3.634 20.232 3.634 11.367 9.1 5.9 14.569.432 23.433.432 28.9 5.9c5.467 5.468 5.467 14.332 0 19.8Z"/>
          </svg>
          <span class="ua-pin__ico">${K}</span>
        </span>
        <span class="ua-pin__label">${b}</span>
      </div>`}).join(""),!("IntersectionObserver"in window)){u.classList.add("is-live");return}new IntersectionObserver(([b])=>{b.isIntersecting&&document.body.classList.contains("entered")&&u.classList.add("is-live"),u.classList.toggle("is-paused",!b.isIntersecting)},{threshold:.25}).observe(u)}(),function(){const u=(t,r=document)=>r.querySelector(t),x=(t,r=document)=>Array.from(r.querySelectorAll(t)),P=window.matchMedia("(prefers-reduced-motion: reduce)").matches,C=window.evaPricing&&window.evaPricing.tariffs||[{name:"Базовий",price:"299 ₴"},{name:"Розширений",price:"499 ₴"},{name:"Преміум",price:"799 ₴"}],O=t=>parseInt(t.price,10),G=()=>window.evaPricing&&window.evaPricing.period||"month",N=t=>`${t.toLocaleString("uk-UA")} ₴`;function B(){const t=x(".reveal");if(!("IntersectionObserver"in window)){t.forEach(i=>i.classList.add("is-in"));return}const r=new IntersectionObserver(i=>{i.forEach(n=>{n.isIntersecting&&(n.target.classList.add("is-in"),r.unobserve(n.target))})},{rootMargin:"0px 0px -12% 0px"});t.forEach(i=>r.observe(i))}function Y(t){if(document.body.classList.contains("entered"))return t();const r=new MutationObserver(()=>{document.body.classList.contains("entered")&&(r.disconnect(),t())});r.observe(document.body,{attributes:!0,attributeFilter:["class"]})}Y(B),Y(()=>{if(!("IntersectionObserver"in window)){x(".form, .footer").forEach(i=>i.classList.add("is-in"));return}const t=new IntersectionObserver(i=>i.forEach(n=>{n.isIntersecting&&(n.target.classList.add("is-in"),t.unobserve(n.target))}),{rootMargin:"0px 0px -10% 0px"});x(".form, .footer").forEach(i=>t.observe(i));const r=new IntersectionObserver(i=>i.forEach(n=>n.target.classList.toggle("is-off",!n.isIntersecting)));x(".sec").forEach(i=>r.observe(i))});const _=u(".steps");_&&"IntersectionObserver"in window&&new IntersectionObserver(([t])=>_.classList.toggle("cine-paused",!t.isIntersecting)).observe(_);const j=u(".compare-toggle"),o1=u("#compare");j?.addEventListener("click",()=>{const t=j.getAttribute("aria-expanded")!=="true";j.setAttribute("aria-expanded",String(t)),o1.hidden=!t});const Z=["київ","києв","kyiv","kiev","одес","odes","бровар","біла церк","бориспіл","ірпін","буча","вишгород","фастів","обухів","васильків","ізмаїл","чорноморськ","південн","подільськ","білгород-дністр","балта","рені","затока"],K=u(".check:not(.notify-city)");K?.addEventListener("submit",t=>{t.preventDefault();const r=K.address,i=u(".check__result",K),n=r.value.trim();if(i.className="check__result",n.length<3){r.setAttribute("aria-invalid","true"),i.textContent="Вкажіть місто або вулицю.",i.classList.add("is-warn"),r.focus();return}r.removeAttribute("aria-invalid");const s=n.toLowerCase();if(Z.some(d=>s.includes(d)))i.textContent="Схоже, адреса в зоні обслуговування. Евакуація недоступна лише під час комендантської години.",i.classList.add("is-ok");else{i.textContent="Зараз працюємо в Києві, Одесі та їхніх областях. Якщо ваша адреса там, диспетчер підтвердить її під час заявки. Якщо ні — залиште телефон нижче, повідомимо про запуск.",i.classList.add("is-warn");const d=u(".notify-city");d&&!d.city.value&&(d.city.value=n.split(",")[0].trim())}});const F=u(".notify-city");F?.addEventListener("submit",t=>{t.preventDefault();const r=u(".check__result",F);r.className="check__result";const i=(n,s)=>{n.setAttribute("aria-invalid","true"),r.textContent=s,r.classList.add("is-warn"),n.focus()};if([F.city,F.phone].forEach(n=>n.removeAttribute("aria-invalid")),F.city.value.trim().length<2)return i(F.city,"Вкажіть місто.");if(!/^\+?3?8?0\d{9}$/.test(F.phone.value.replace(/[\s()-]/g,"")))return i(F.phone,"Телефон у форматі +380 XX XXX XX XX.");r.textContent="Готово. Повідомимо, щойно запустимося у вашому місті.",r.classList.add("is-ok"),F.reset()});const H=u(".faq");H&&H.addEventListener("click",t=>{const r=t.target.closest(".faq__q");if(!r)return;const i=r.parentElement,n=!i.classList.contains("is-open");i.classList.toggle("is-open",n),r.setAttribute("aria-expanded",String(n))});function b(t,r){const i=()=>x('[role="radio"]',t),n=s=>{i().forEach(d=>{const T=d===s;d.setAttribute("aria-checked",String(T)),d.tabIndex=T?0:-1}),r&&r(s)};return t.addEventListener("click",s=>{const d=s.target.closest('[role="radio"]');d&&n(d)}),t.addEventListener("keydown",s=>{const d=i(),T=d.indexOf(document.activeElement);if(T<0)return;const Q={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[s.key];if(!Q)return;s.preventDefault();const t1=d[(T+Q+d.length)%d.length];t1.focus(),n(t1)}),i().forEach(s=>{s.tabIndex=s.getAttribute("aria-checked")==="true"?0:-1}),{select:n,value:()=>i().find(s=>s.getAttribute("aria-checked")==="true")}}const A=u(".period");A&&b(A,t=>{window.evaPricing?.setPeriod(t.dataset.period);const r=u(".intro-cta__price");r&&(r.innerHTML=t.dataset.period==="year"?`від <b>${N(O(C[0])*12)}</b> на рік`:`від <b>${C[0].price}</b> на місяць`)});const D=u(".tariffs__buy");document.addEventListener("eva:front",t=>{D&&(D.textContent=`Оформити «${t.detail.tariff.name}»`,D.dataset.plan=String(t.detail.index))}),x("form .seg").forEach(t=>b(t,r=>{const i=t.parentElement.querySelector('input[name="type"]');i&&(i.value=r.dataset.value)})),document.addEventListener("click",t=>{const r=t.target.closest("[data-soon]");if(!r)return;t.preventDefault(),r.querySelector(".soon-tip")?.remove();const i=document.createElement("span");i.className="soon-tip",i.textContent="Зʼявиться найближчим часом",r.appendChild(i),setTimeout(()=>i.remove(),1900)});const l=/^\+?3?8?0\d{9}$/,e=t=>t.replace(/[\s()-]/g,"");function a(t,r,i){return t.setAttribute("aria-invalid","true"),i&&(i.textContent=r,i.className="form__status is-error"),t.focus(),!1}function p(t,r){x("[aria-invalid]",t).forEach(n=>n.removeAttribute("aria-invalid")),x(".consent",t).forEach(n=>n.classList.remove("is-invalid"));for(const n of x("input, textarea",t)){if(n.type==="hidden"||n.type==="checkbox")continue;const s=n.value.trim();if(n.required&&!s)return a(n,"Заповніть поле «"+(n.closest(".field")?.querySelector(".field__label")?.textContent||"")+"».",r);if(n.type==="tel"&&s&&!l.test(e(s)))return a(n,"Телефон у форматі +380 XX XXX XX XX.",r);if(n.name==="plate"&&s&&!/^[A-ZА-ЯІЇЄ0-9 -]{4,10}$/i.test(s))return a(n,"Перевірте держномер, наприклад AA 1234 BB.",r);if(n.name==="vin"&&s&&!/^[A-HJ-NPR-Z0-9]{17}$/i.test(s))return a(n,"VIN має 17 символів (латиниця й цифри, без I, O, Q).",r);if(n.name==="reach"&&s&&!(l.test(e(s))||/^\S+@\S+\.\S+$/.test(s)))return a(n,"Вкажіть телефон або email.",r)}const i=u('input[name="consent"]',t);return i&&!i.checked?(i.closest(".consent").classList.add("is-invalid"),r&&(r.textContent="Потрібна ваша згода на обробку даних.",r.className="form__status is-error"),i.focus(),!1):(r&&(r.textContent="",r.className="form__status"),!0)}document.addEventListener("input",t=>t.target.removeAttribute?.("aria-invalid")),x("form[data-form]").forEach(t=>{t.addEventListener("submit",r=>{r.preventDefault();const i=u(".form__status",t);if(!p(t,i))return;const n=u('button[type="submit"]',t);n.disabled=!0,setTimeout(()=>{n.disabled=!1,i.className="form__status is-ok",i.textContent=t.dataset.form==="partner"?"Заявку надіслано. Менеджер звʼяжеться з вами протягом робочого дня.":"Повідомлення надіслано. Відповімо найближчим часом.",t.reset(),x(".seg",t).forEach(s=>s.querySelector('[role="radio"]')?.click())},600)})});const o=u("dialog.order");if(!o)return;const E=u(".order__box",o),R=u(".order__plans",o);let c=0,v="card";R.innerHTML=C.map((t,r)=>`
    <button class="plan" type="button" role="radio" aria-checked="${r===0}" data-plan="${r}">
      <span class="plan__name">${t.name}</span>
      <span class="plan__price" data-plan-price></span>
      <span class="plan__per" data-plan-per></span>
    </button>`).join("");const h=b(R,t=>{c=+t.dataset.plan,M()}),k=b(u(".pay",o),t=>{v=t.dataset.pay,M()});function M(){const t=G()==="year";x(".plan",R).forEach((n,s)=>{const d=O(C[s]);u("[data-plan-price]",n).textContent=N(t?d*12:d),u("[data-plan-per]",n).textContent=t?"на рік":"на місяць"});const r=O(C[c]),i=t?r*12:r*3;u("[data-sum]",o).textContent=N(i)+(t?" за рік":" за перші 3 місяці")}function S(t){x(".order__step",o).forEach(i=>{i.hidden=i.dataset.step!==String(t)}),x("[data-step-dot]",o).forEach(i=>{const n=+i.dataset.stepDot;i.classList.toggle("is-done",n<t),n===t?i.setAttribute("aria-current","step"):i.removeAttribute("aria-current")}),u(`.order__step[data-step="${t}"]`,o).querySelector('input, [role="radio"][aria-checked="true"], button.btn')?.focus({preventScroll:!0})}function q(t){E.reset(),x("[aria-invalid]",E).forEach(r=>r.removeAttribute("aria-invalid")),x(".form__status",E).forEach(r=>{r.textContent="",r.className="form__status"}),c=Number.isFinite(t)?t:0,h.select(x(".plan",R)[c]),u('.pay [data-pay="installment"]',o).hidden=G()!=="year",k.select(u('.pay [data-pay="card"]',o)),S(1),typeof o.showModal=="function"?o.showModal():o.setAttribute("open",""),document.body.classList.add("order-open")}function I(){typeof o.close=="function"?o.close():o.removeAttribute("open")}o.addEventListener("close",()=>document.body.classList.remove("order-open")),o.addEventListener("click",t=>{t.target===o&&I()}),document.addEventListener("click",t=>{const r=t.target.closest("[data-order]");r&&(t.preventDefault(),q(r.dataset.plan!=null?+r.dataset.plan:0))}),x("[data-close]",o).forEach(t=>t.addEventListener("click",I)),u("[data-next]",o).addEventListener("click",()=>{p(u('.order__step[data-step="1"]',o),u('.order__step[data-step="1"] .form__status',o))&&S(2)}),u("[data-back]",o).addEventListener("click",()=>S(1));const X=u(".order__done",o);function $(t){const r=C[c].name,i=E.plate.value.trim().toUpperCase(),n=v==="manager"||v==="invoice";X.dataset.state=t,u("[data-done-title]",o).textContent={paid:"Оплачено",pending:"Очікує оплату",error:"Помилка оплати"}[t],u("[data-done-text]",o).textContent=t==="paid"?`Тариф «${r}» для ${i}. Захист почне діяти через 3 доби. Ми надішлемо SMS із датою активації.`:t==="error"?"Платіж не пройшов. Перевірте дані картки або оберіть інший спосіб оплати.":n?`Тариф «${r}» для ${i}. Менеджер звʼяжеться з вами, щоб ${v==="invoice"?"надіслати рахунок":"узгодити оплату"}. Захист почне діяти через 3 доби після оплати.`:`Тариф «${r}» для ${i}. Завершіть оплату на сторінці платіжної системи, потім перевірте статус.`,u("[data-check]",o).hidden=t!=="pending"||n,u("[data-retry]",o).hidden=t!=="error"}u("[data-pay-go]",o).addEventListener("click",t=>{const r=t.currentTarget;r.disabled=!0,r.textContent="Обробка…",setTimeout(()=>{r.disabled=!1,r.textContent="Оплатити",$("pending"),S(3)},P?0:900)}),u("[data-check]",o).addEventListener("click",t=>{const r=t.currentTarget;r.disabled=!0,r.textContent="Перевіряємо…",setTimeout(()=>{r.disabled=!1,r.textContent="Перевірити оплату",$(new URLSearchParams(location.search).get("pay")==="error"?"error":"paid")},P?0:1100)}),u("[data-retry]",o).addEventListener("click",()=>S(2))}();
