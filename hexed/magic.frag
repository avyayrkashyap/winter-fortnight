// magic.frag: heat -> light. Particles live in magic.js (CPU) and arrive as u_magic.a ("heat": white
// 'lighter' strokes with faded trails). Here: heat -> edge/glow/core ramp, two-ring bloom, an analytic
// white-hot core per ball, the nova shockwave, soft tonemap, then a screen blend over the webcam.
// GLSL ES 1.0 / WebGL1.
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vTexCoord; // (0,0) = top-left

uniform sampler2D u_video;   // mirrored webcam, cover-fit via u_videoScale
uniform sampler2D u_magic;   // particle layer, heat = .a
uniform vec2  u_resolution;  // canvas px
uniform vec2  u_videoScale;  // cover-fit of the video into the frame
uniform vec4  u_frame;       // camera frame x, y, w, h px (top-left); full screen when decor is off
uniform float u_frameR;      // frame corner radius px
uniform float u_floor;       // 8-bit trail-fade residue, removed from every heat tap
uniform float u_time;
uniform float u_showVideo;
uniform float u_videoDim;
uniform vec3  u_core, u_glow, u_edge; // ball palette: hottest -> mid -> faintest
uniform vec3  u_hCore, u_hGlow, u_hEdge; // hand palette (embers, hand sparks, spark lines)
uniform float u_intensity;
uniform float u_hue;
uniform float u_bloom;
uniform float u_bloomRadius; // px
uniform vec4  u_orb[2];      // x, y px (top-left), radius px, energy
uniform float u_coreSize;    // x ball radius
uniform float u_coreGlow;
uniform vec4  u_nova;        // x, y px, age s, strength
uniform float u_novaSpeed;   // px/s
uniform float u_novaWidth;   // px
uniform float u_novaFlash;

// two heats, premultiplied by p5's upload: .r = ball (threads, ball sparks), .g = hand (embers, hand sparks, spark lines)
vec2 heat(vec2 uv) {
  return max(texture2D(u_magic, uv).rg - u_floor, 0.0) / max(1.0 - u_floor, 1e-3);
}

vec3 ramp(float x, vec3 core, vec3 glow, vec3 edge) { // heat 0..1 -> edge -> glow -> core
  vec3 c = mix(edge, glow, smoothstep(0.0, 0.45, x));
  return mix(c, core, smoothstep(0.4, 1.0, x));
}

// threads glow-colored with white-hot overlaps, a hot centerline on thin lines, two-ring bloom
vec3 light(float h, float b1, float b2, vec3 core, vec3 glow, vec3 edge) {
  return ramp(h * 1.2, core, glow, edge) * h * 3.0
       + core * max(h - b1, 0.0) * 0.6
       + u_bloom * (glow * b1 * 1.5 + edge * b2 * 3.0);
}

vec3 hueRotate(vec3 c, float a) { // rotate chroma in YIQ, luma kept
  const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 q = toYIQ * c;
  float s = sin(a), k = cos(a);
  q.yz = mat2(k, s, -s, k) * q.yz;
  return toRGB * q;
}

void main() {
  vec2 uv = vTexCoord;
  vec2 p = uv * u_resolution;
  vec2 px = 1.0 / u_resolution;

  // ---- heat + bloom: two rings of 8 taps. Each pixel rotates/jitters its rings (interleaved gradient
  // noise, re-rolled per frame) so the sparse taps read as soft glow instead of 8 ghost copies of a thread.
  vec2 h = heat(uv);
  vec2 f = gl_FragCoord.xy + 5.588238 * mod(floor(u_time * 60.0), 64.0);
  float ign = fract(52.9829189 * fract(dot(f, vec2(0.06711056, 0.00583715))));
  float a0 = ign * 0.785398; // up to one tap step (2pi/8)
  vec2 dir = vec2(cos(a0), sin(a0)) * u_bloomRadius * px;
  const mat2 STEP = mat2(0.707107, 0.707107, -0.707107, 0.707107);  // 45 deg
  const mat2 HALF = mat2(0.923880, 0.382683, -0.382683, 0.923880);  // 22.5 deg: outer ring sits between inner taps
  vec2 b1 = vec2(0.0), b2 = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    float j = fract(ign + float(i) * 0.618034);
    b1 += heat(uv + dir * (0.2 + 0.3 * j));
    b2 += heat(uv + HALF * dir * (0.6 + 0.4 * j));
    dir = STEP * dir;
  }
  b1 *= 0.125;
  b2 *= 0.125;

  // ---- light, linear (pre-tonemap)
  vec3 L = light(h.x, b1.x, b2.x, u_core, u_glow, u_edge)
         + light(h.y, b1.y, b2.y, u_hCore, u_hGlow, u_hEdge);

  // ---- per-ball analytic core: white-hot center, coral body, deep halo past the ball
  float halo = 0.0;
  for (int i = 0; i < 2; i++) {
    vec4 o = u_orb[i];
    if (o.w <= 0.0) continue;
    float r = max(o.z, 1.0);
    float d = length(p - o.xy);
    float c = d / max(u_coreSize * r, 1.0);
    float flick = 1.0 + 0.06 * sin(u_time * 13.0 + float(i) * 2.1) * sin(u_time * 7.3);
    float outer = exp(-d / (r * 1.3));
    L += o.w * u_coreGlow * flick * (u_core * exp(-c * c * 1.5) * 4.0
                                   + u_glow * 2.0 / (1.0 + 2.0 * (d / r) * (d / r))
                                   + u_edge * outer * 2.0);
    halo += o.w * outer;
  }

  // ---- nova: hot ring front, coral glow behind it, quick center flash, refracts the video as it passes
  vec2 warp = vec2(0.0);
  float age = u_nova.z;
  if (u_nova.w > 0.0 && age >= 0.0) {
    vec2 dv = p - u_nova.xy;
    float d = length(dv);
    float w = max(u_novaWidth, 1.0);
    float x = (d - age * u_novaSpeed) / w;          // 0 on the ring, <0 inside
    float fade = u_nova.w * exp(-age * 1.8);
    float ring = exp(-x * x * 6.0) * (0.8 + 0.2 * sin(atan(dv.y, dv.x) * 9.0 + age * 20.0));
    float body = exp(-x * x * 0.8);
    float wake = x < 0.0 ? exp(x * 0.35) : 0.0;
    float flash = u_novaFlash * u_nova.w * exp(-age * 5.0) * exp(-d / (60.0 + age * u_novaSpeed * 0.3));
    L += fade * (u_core * ring * 2.0 + u_glow * body * 1.1 + u_edge * wake * 0.35)
       + flash * (u_core * 2.5 + u_glow);
    warp = dv / max(d, 1.0) * body * fade * w * 0.25 * px;
    halo += fade * (body + wake * 0.5) + flash;
  }

  // ---- color, tonemap, composite
  L = max(hueRotate(L, u_hue), 0.0);
  vec3 m = 1.0 - exp(-L * u_intensity);
  // webcam inside the rounded frame, night-violet backdrop outside it (magic still draws everywhere)
  vec2 fuv = ((uv + warp) * u_resolution - u_frame.xy) / u_frame.zw;
  vec3 v = texture2D(u_video, (fuv - 0.5) * u_videoScale + 0.5).rgb * u_showVideo;
  vec2 fq = abs(p - u_frame.xy - u_frame.zw * 0.5) - u_frame.zw * 0.5 + u_frameR;
  float sd = length(max(fq, 0.0)) + min(max(fq.x, fq.y), 0.0) - u_frameR; // rounded-rect distance, < 0 inside
  vec3 bg = mix(vec3(0.15, 0.06, 0.27), vec3(0.035, 0.012, 0.08), clamp(length(uv - vec2(0.5, 0.45)) * 1.5, 0.0, 1.0));
  v = mix(v, bg, smoothstep(-1.0, 1.0, sd));
  v *= 1.0 - u_videoDim * clamp(halo * 0.8 + (b2.x + b2.y) * 1.5, 0.0, 1.0);
  v += v * m * 0.6;                       // the magic lights what's near it (skin goes warm)
  vec3 col = 1.0 - (1.0 - v) * (1.0 - m); // screen: video untouched where there's no magic
  gl_FragColor = vec4(col + (ign - 0.5) / 255.0, 1.0); // dither: no banding in the dark halos
}
