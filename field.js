// A folded, ribbed signal loop. The poster uses the same surface at phase zero.
const vertexSource = `
attribute vec2 xy;
void main() { gl_Position = vec4(xy, 0.0, 1.0); }`;

const fragmentSource = `
precision highp float;
uniform vec2 size;
uniform vec2 pointer;
uniform float seconds;
uniform float scroll;
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * size) * 2. / size.y;
  // Frame the same macro detail on a portrait display.
  uv *= mix(1., 1.32, 1. - smoothstep(.52, 1.45, size.x/size.y));
  float t = seconds * .34;
  uv += vec2(.10*sin(t*.89), .12*sin(t*.56)) + pointer*.055;
  float roll = .395 + .28*sin(t*.72) + scroll*.47;
  vec2 p = mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*uv;
  p += vec2(.18,-.04);
  float a = atan(p.y,p.x);
  float bend = 1.08 + .25*cos(3.*a+.6+t*.80) + .08*sin(2.*a-t*.64);
  float width = .34+.12*cos(2.*a-.3+t*.67);
  float q = (length(p)-bend)/width;
  float skin = sqrt(max(.001,1.-min(q*q,1.)));
  float light = max(0.,skin*.48+q*dot(vec2(cos(a),sin(a)),vec2(-.62,.73)));
  float tone = clamp(.09+light*light*1.08+.11*cos(2.*a+1.+t*.36),0.,.98);
  tone *= .90+.10*cos(q*68.+a*4.);
  float cover = clamp((1.-abs(q))*19.,0.,1.);
  float value = .02+.025*exp(-max(0.,abs(q)-1.)*2.)+cover*tone;
  vec3 hash = fract(vec3(gl_FragCoord.xyx)*.1031);
  hash += dot(hash,hash.yzx+33.33);
  float grain = fract((hash.x+hash.y)*hash.z)-.5;
  gl_FragColor=vec4((mix(vec3(12.,18.,45.),mix(vec3(99.,122.,155.),vec3(222.,212.,194.),tone),clamp(value+grain*.112,0.,1.)))/255.,1.);
}`;

export function animateField(hero, reduced, suspended) {
  const canvas = hero.querySelector('canvas');
  const button = hero.querySelector('.field-pause');
  let gl, program, size, pointer, seconds, scroll, frame = 0, last = 0, time = 0;
  let paused = false, visible = false, lost = false, px = 0, py = 0, sx = 0, sy = 0;
  function initialize() {
    gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, powerPreference:'low-power'});
    if (!gl) return false;
    program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return false;
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program,'xy');
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
    size=gl.getUniformLocation(program,'size'); pointer=gl.getUniformLocation(program,'pointer');
    seconds=gl.getUniformLocation(program,'seconds'); scroll=gl.getUniformLocation(program,'scroll');
    return true;
  }
  if (reduced.matches) canvas.hidden=true;
  let rendering = !reduced.matches && initialize();
  canvas.hidden = !rendering;
  // Browsers with WebGL disabled still animate the original artwork on the compositor.
  function render() {
    gl.uniform1f(seconds,time);
    gl.uniform2f(pointer,sx,sy);
    gl.uniform1f(scroll,Math.min(1,window.scrollY/Math.max(1,hero.clientHeight)));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now-last<32) return;
    time += last ? Math.min((now-last)/1000,.09) : 0;
    last=now;
    sx+=(px-sx)*.095; sy+=(py-sy)*.095;
    render();
  }
  function resize() {
    if (!rendering) return;
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(1.3, 1380 / Math.max(rect.width,rect.height,1),window.devicePixelRatio);
    canvas.width=Math.max(1,Math.round(rect.width*scale));
    canvas.height=Math.max(1,Math.round(rect.height*scale));
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(size,canvas.width,canvas.height);
    render();
  }
  function sync() {
    cancelAnimationFrame(frame); last=0;
    const running=visible && !paused && !reduced.matches && !document.hidden && !suspended();
    hero.classList.toggle('poster-motion',!rendering && !reduced.matches);
    hero.style.setProperty('--field-play',running?'running':'paused');
    button.hidden=reduced.matches;
    if (running && rendering) frame=requestAnimationFrame(draw);
  }
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(hero);
  hero.addEventListener('pointermove',event=>{
    if (event.pointerType!=='mouse') return;
    px=event.clientX/window.innerWidth*2-1;py=1-event.clientY/window.innerHeight*2;
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{px=0;py=0});
  button.addEventListener('click',()=>{
    paused=!paused;
    button.setAttribute('aria-pressed',String(paused));
    button.textContent=paused?'Продолжить анимацию':'Пауза анимации';
    sync();
  });
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault(); lost=true; rendering=false;canvas.hidden=true;sync();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;rendering=!reduced.matches && initialize();canvas.hidden=!rendering;resize();sync();
  });
  reduced.addEventListener('change',()=>{
    if (!reduced.matches && !lost && !rendering) rendering=initialize();
    canvas.hidden=reduced.matches || !rendering;resize();sync();
  });
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('surfacechange',sync);
  resize();sync();
}
