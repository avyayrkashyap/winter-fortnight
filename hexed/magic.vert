// magic.vert — fullscreen quad for p5.js 1.x (WEBGL canvas or createGraphics(WEBGL)).
// Positions come from aTexCoord, not aPosition/matrices, so ANY rect(...) or plane(...)
// call fills the whole buffer regardless of its x/y/size or the camera. Use noStroke().
attribute vec3 aPosition; // unused; declared for p5's attribute conventions
attribute vec2 aTexCoord;
varying vec2 vTexCoord;

void main() {
  vTexCoord = aTexCoord; // p5 rect/plane uv: (0,0) = top-left of the shape
  // clip space +y is up, p5 uv y is down -> flip so vTexCoord (0,0) lands top-left on screen
  gl_Position = vec4(aTexCoord.x * 2.0 - 1.0, 1.0 - aTexCoord.y * 2.0, 0.0, 1.0);
}
