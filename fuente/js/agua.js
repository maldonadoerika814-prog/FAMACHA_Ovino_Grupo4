/* ====== BOTONES DE AGUA ======
   Cada <button class="agua"> es una piscina: ondas simuladas de verdad (campo de alturas),
   azulejos refractados, cáusticas, borde que se bambolea, letras y juguetes que flotan.
   Un solo contexto WebGL dibuja todos los botones y se copia a un lienzo 2D por botón. */
const AGUA = (() => {
  const PAD = 26;                       // margen del lienzo para sombra, borde y salpicaduras
  const lista = new Set();
  let gl = null, glc = null, U = {}, texSim = null, ultimo = 0, corriendo = false;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `
precision highp float;
uniform vec2 uRes, uBox; uniform float uDpr, uT, uRad, uTile, uHover, uPress; uniform sampler2D uSim;
uniform vec3 uHondo, uClaro, uPiso;
float sdBox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
float caust(vec2 uv, float t){
  vec2 p = mod(uv*6.2831853, 6.2831853) - 250.; vec2 i = p; float c = 1.; const float inten = .0052;
  for(int n=0;n<4;n++){ float tt = t*(1.-(3.5/float(n+1)));
    i = p + vec2(cos(tt-i.x)+sin(tt+i.y), sin(tt-i.y)+cos(tt+i.x));
    c += 1./length(vec2(p.x/(sin(i.x+tt)/inten), p.y/(cos(i.y+tt)/inten))); }
  c /= 4.; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y)/uDpr;       // px CSS dentro del lienzo
  vec2 p = px - ${PAD}.0;                                             // px CSS dentro del botón
  vec2 c = p - uBox*.5;
  vec2 suv = clamp(p/uBox, .015, .985);
  vec4 s = texture2D(uSim, suv);
  vec2 g = (s.rg-.5)*2.; float h = (s.b-.5)*2.;
  // borde vivo: la ola empuja la orilla
  float amb = sin(p.x*.045+uT*1.7)*.55 + sin(p.y*.07-uT*1.3)*.4;
  float d = sdBox(c, uBox*.5, uRad) - h*7.5 - amb*(.5+uHover*.7);
  float aa = 1.1/uDpr;
  float dentro = 1.-smoothstep(-aa, aa, d);

  // sombra azul difusa por fuera
  float ds = sdBox(c-vec2(3.,8.), uBox*.5-1., uRad);
  float som = .34*(1.-smoothstep(-6., 17., ds)) ;
  float ds2 = sdBox(c-vec2(1.,2.), uBox*.5, uRad);
  som = max(som, .30*(1.-smoothstep(-1., 4., ds2)));
  vec3 colS = vec3(.05,.27,.45);

  // refracción
  vec2 lento = vec2(sin(p.y*.055+uT*1.1)+.6*sin(p.x*.03+uT*.8), cos(p.x*.05-uT*.9)+.6*sin(p.y*.04-uT*1.2))*1.25;
  float orilla = smoothstep(0., 13., -d);
  vec2 q = p + g*17. + lento - normalize(c+.001)*(1.-orilla)*4.;
  // azulejos
  vec2 t = q/uTile; vec2 f = abs(fract(t)-.5); vec2 id = floor(t);
  float w = .75/uTile; float suav = .9/(uTile*uDpr)+.018;
  float linea = max(smoothstep(.5-w-suav,.5-w+suav,f.x), smoothstep(.5-w-suav,.5-w+suav,f.y));
  float az = fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
  vec3 col = mix(uPiso, uClaro, .22+.20*az);
  col = mix(col, uHondo, .30*smoothstep(-.2,1.2,suv.y)+.10*sin(q.x*.02+uT*.5));
  col = mix(col, vec3(.86,.97,1.), linea*.62);
  // cáusticas en dos capas
  vec2 qc = q + g*22.;
  float k = caust(qc/205., uT*.5) + .45*caust(qc/131.+.37, uT*.38+4.);
  float k2 = caust(qc/300.+.13, uT*.33+9.);
  col += vec3(.60,.86,.93)*(min(k,1.)*.50 + smoothstep(.0,.9,k2)*.20);
  // luz sobre la ola
  float luz = dot(normalize(vec3(-g*1.9,1.)), normalize(vec3(-.45,-.62,.72)));
  float dl = luz-.72;
  col += (dl > 0. ? dl*1.9 : max(dl,-.42)*.62)*vec3(.62,.76,.80);
  col += vec3(.75,.95,1.)*smoothstep(.10,.55,length(g))*.26;
  vec3 r = reflect(vec3(0.,0.,-1.), normalize(vec3(-(g*2.4+lento*.05),1.)));
  col += pow(max(dot(r, normalize(vec3(-.35,-.55,.76))),0.), 46.)*.8;
  // canto de la piscina: línea oscura, sombra interior arriba, brillo abajo
  col = mix(col, uHondo*.62, (1.-smoothstep(0.,2.6,-d))*.72);
  col = mix(col, uHondo*.8, (1.-smoothstep(0.,11.,-d))*.30*smoothstep(.75,.0,suv.y));
  float br = smoothstep(7.,3.4,-d)*smoothstep(1.6,3.2,-d);
  col += br*vec3(.55,.75,.8)*.55*smoothstep(.35,1.,suv.y);
  col *= 1.-uPress*.07;
  float al = dentro + som*(1.-dentro);
  vec3 rgb = mix(colS*som, clamp(col,0.,1.), dentro);
  gl_FragColor = vec4(mix(colS*som, clamp(col,0.,1.)*1., dentro), al);
}`;

  function initGL(){
    if(gl !== null) return !!gl;
    glc = document.createElement("canvas");
    gl = glc.getContext("webgl", { alpha:true, premultipliedAlpha:true, antialias:false, preserveDrawingBuffer:true }) || false;
    if(!gl) return false;
    const sh = (tp, src) => { const s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s);
      if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)){ console.error("agua:", gl.getShaderInfoLog(s)); return null; } return s; };
    const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
    if(!v || !f){ gl = false; return false; }
    const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["uRes","uBox","uDpr","uT","uRad","uTile","uHover","uPress","uHondo","uClaro","uPiso"].forEach(n => U[n] = gl.getUniformLocation(pr, n));
    texSim = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texSim);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]
      .forEach(([k,val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
    glc.addEventListener("webglcontextlost", e => { e.preventDefault(); gl = false; lista.forEach(b => b.el.classList.remove("con-agua")); });
    return true;
  }

  const TONOS = {
    agua:  { hondo:[.07,.46,.72], claro:[.43,.83,.96], piso:[.24,.70,.91] },
    menta: { hondo:[.03,.47,.44], claro:[.52,.93,.84], piso:[.24,.79,.70] },
    coral: { hondo:[.72,.24,.20], claro:[1.,.76,.66], piso:[.98,.56,.47] },
    sol:   { hondo:[.78,.46,.04], claro:[1.,.90,.52], piso:[.99,.77,.25] }
  };

  /* Juguetes de la referencia, dibujados en SVG propio */
  const JUG = {
    aro:`<svg viewBox="0 0 64 64"><defs><radialGradient id="ga" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#eef3f5"/><stop offset="1" stop-color="#b9c7ce"/></radialGradient></defs><g fill="none" stroke-width="15"><circle cx="32" cy="32" r="21" stroke="url(#ga)"/><circle cx="32" cy="32" r="21" stroke="#f0583c" stroke-dasharray="16.5 16.5" stroke-dashoffset="8"/><circle cx="32" cy="32" r="21" stroke="#fff" stroke-opacity=".38" stroke-width="3.4" stroke-dasharray="40 92" stroke-dashoffset="-66" transform="translate(-1.5 -2)"/><circle cx="32" cy="32" r="28" stroke="#8f2a18" stroke-opacity=".25" stroke-width="1.4"/><circle cx="32" cy="32" r="13.8" stroke="#5a3a3a" stroke-opacity=".28" stroke-width="1.6"/></g></svg>`,
    pato:`<svg viewBox="0 0 72 64"><defs><radialGradient id="gp" cx=".4" cy=".28" r=".85"><stop offset="0" stop-color="#ffe465"/><stop offset=".6" stop-color="#ffc21c"/><stop offset="1" stop-color="#e08a00"/></radialGradient></defs><path d="M14 40c0-13 14-19 27-17 9 1 14-3 19-9 5 8 6 20-1 30-6 9-17 13-28 12C21 55 14 49 14 40z" fill="url(#gp)"/><path d="M34 34c7-3 16-2 20 2-3 8-12 12-20 10-5-1-5-9 0-12z" fill="#f2a500" opacity=".55"/><circle cx="21" cy="25" r="14.5" fill="url(#gp)"/><path d="M8 26c-5 0-8 3-7 5 2 4 9 5 14 2 1-4-2-7-7-7z" fill="#ff7a1a"/><path d="M2 31c4 1 8 1 12 0" stroke="#b84a00" stroke-width="1.3" fill="none"/><circle cx="17" cy="21" r="2.9" fill="#1b1206"/><circle cx="16" cy="20" r="1" fill="#fff"/><ellipse cx="24" cy="15" rx="6" ry="3" fill="#fff" opacity=".5" transform="rotate(18 24 15)"/></svg>`,
    pelota:`<svg viewBox="0 0 64 64"><defs><radialGradient id="gb" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0b2b45" stop-opacity=".42"/></radialGradient></defs><circle cx="32" cy="32" r="27" fill="#fff"/><path d="M38 38 14 20A27 27 0 0 1 39 6z" fill="#2b7be4"/><path d="M38 38 6.500 40A27 27 0 0 0 27 58.500z" fill="#f6c21c"/><path d="M38 38 58 25A27 27 0 0 1 46 55z" fill="#f0583c"/><circle cx="38" cy="38" r="4.500" fill="#f4f7f8"/><circle cx="32" cy="32" r="27" fill="url(#gb)"/></svg>`,
    sombrero:`<svg viewBox="0 0 72 60"><ellipse cx="36" cy="34" rx="33" ry="19" fill="#d9a64a"/><ellipse cx="36" cy="32" rx="33" ry="18" fill="#efc673"/><g fill="none" stroke="#c78f35" stroke-width="1.300" opacity=".7"><ellipse cx="36" cy="32" rx="28" ry="15"/><ellipse cx="36" cy="32" rx="23.500" ry="12.400"/></g><path d="M19 30c0-13 7-21 17-21s17 8 17 21c-4 6-30 6-34 0z" fill="#f3d088"/><path d="M19 27c5 5 29 5 34 0v5c-5 6-29 6-34 0z" fill="#1f7a46"/><path d="M26 14c4-3 9-4 13-3" stroke="#fff" stroke-opacity=".7" stroke-width="2.600" stroke-linecap="round" fill="none"/></svg>`
  };

  class Boton {
    constructor(el){
      this.el = el; el._agua = this;
      this.tono = TONOS[el.dataset.tono] || TONOS.agua;
      this.hover = 0; this.press = 0; this.enc = false; this.mx = -999; this.my = -999; this.vx = 0; this.vy = 0;
      this.gotas = []; this.t = Math.random()*40; this.acum = 0; this.visible = false; this.act = 0;
      this.montar();
    }
    montar(){
      const el = this.el;
      const txt = (el.dataset.txt || el.textContent).trim();
      el.dataset.txt = txt;
      const ico = el.dataset.ico ? (window.ICONOS && ICONOS[el.dataset.ico]) : "";
      const jug = (el.dataset.juguetes || "").split(" ").filter(Boolean);
      const largo = txt.length > 26;
      const pal = txt.split(/\s+/).map(w => "<span class='pal'>" + (largo ? "<i class='let'>" + esc(w) + "</i>" : [...w].map(ch => "<i class='let'>" + esc(ch) + "</i>").join("")) + "</span>").join(" ");
      const sub = el.dataset.sub ? "<span class='agua-sub'>" + esc(el.dataset.sub) + "</span>" : "";
      el.innerHTML = "<canvas class='agua-lz' aria-hidden='true'></canvas>" +
        jug.map(j => "<span class='jug jug-" + j + "' aria-hidden='true'>" + JUG[j] + "</span>").join("") +
        (ico ? "<span class='agua-ico' aria-hidden='true'>" + ico + "</span>" : "") +
        "<span class='agua-txt' aria-hidden='true'>" + pal + sub + "</span><span class='sr'>" + esc(txt) + (el.dataset.sub ? ". " + esc(el.dataset.sub) : "") + "</span>";
      this.lz = el.querySelector(".agua-lz"); this.cx = this.lz.getContext("2d");
      this.flot = [];
      el.querySelectorAll(".let").forEach(n => this.flot.push(this.cuerpo(n, 1)));
      el.querySelectorAll(".agua-ico").forEach(n => this.flot.push(this.cuerpo(n, 1.5)));
      el.querySelectorAll(".jug").forEach(n => this.flot.push(this.cuerpo(n, 2.2, true)));
      this.medir();
    }
    cuerpo(n, m, libre){ return { n, m, libre:!!libre, x:0, y:0, r:0, vx:0, vy:0, vr:0, hx:0, hy:0, f:Math.random()*6.28 }; }
    medir(){
      const el = this.el, w = el.offsetWidth, h = el.offsetHeight;
      if(!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if(w === this.w && h === this.h && dpr === this.dpr) return;
      this.w = w; this.h = h; this.dpr = dpr;
      this.lz.width = Math.round((w + PAD*2)*dpr); this.lz.height = Math.round((h + PAD*2)*dpr);
      this.lz.style.width = (w + PAD*2) + "px"; this.lz.style.height = (h + PAD*2) + "px";
      this.rad = Math.min(h/2, parseFloat(getComputedStyle(el).getPropertyValue("--rad")) || 999, w/2);
      this.nx = Math.max(24, Math.min(110, Math.round(w/3.4))); this.ny = Math.max(14, Math.min(60, Math.round(h/3.4)));
      const N = this.nx*this.ny; this.a = new Float32Array(N); this.b = new Float32Array(N); this.tex = new Uint8Array(N*3);
      const R = el.getBoundingClientRect(), k = w/(R.width || w);
      this.flot.forEach(o => { const q = o.n.getBoundingClientRect(); o.hx = ((q.left+q.right)/2 - R.left)*k - o.x; o.hy = ((q.top+q.bottom)/2 - R.top)*k - o.y; });
      this.pinta(0);
    }
    gota(x, y, f, rad=2.2){
      const cx = x/this.w*this.nx, cy = y/this.h*this.ny;
      for(let j=Math.max(1,Math.floor(cy-rad*2)); j<=Math.min(this.ny-2,cy+rad*2); j++)
        for(let i=Math.max(1,Math.floor(cx-rad*2)); i<=Math.min(this.nx-2,cx+rad*2); i++){
          const q = ((i-cx)**2+(j-cy)**2)/(rad*rad); if(q < 4) this.a[j*this.nx+i] -= f*Math.exp(-q);
        }
      this.act = 1;
    }
    paso(){
      const { nx, ny, a, b } = this;
      let mx = 0;
      for(let j=0;j<ny;j++){ const j0 = j>0?j-1:1, j1 = j<ny-1?j+1:ny-2;
        for(let i=0;i<nx;i++){ const i0 = i>0?i-1:1, i1 = i<nx-1?i+1:nx-2, k = j*nx+i;
          const v = ((a[j*nx+i0]+a[j*nx+i1]+a[j0*nx+i]+a[j1*nx+i])*.5 - b[k])*.972; b[k] = v; if(v>mx) mx = v; else if(-v>mx) mx = -v; } }
      this.a = b; this.b = a; this.act = mx;
    }
    alt(x, y){ const i = Math.max(1,Math.min(this.nx-2,Math.round(x/this.w*this.nx))), j = Math.max(1,Math.min(this.ny-2,Math.round(y/this.h*this.ny))), k=j*this.nx+i, a=this.a;
      return [a[k+1]-a[k-1], a[k+this.nx]-a[k-this.nx]]; }
    fisica(dt){
      const s = Math.min(dt, .033)*60;
      this.flot.forEach(o => {
        const px = o.hx+o.x, py = o.hy+o.y;
        const [gx, gy] = this.alt(px, py);
        o.vx -= gx*.95/o.m*s; o.vy -= gy*.95/o.m*s;
        if(this.enc){
          const dx = px-this.mx, dy = py-this.my, d2 = dx*dx+dy*dy, R = o.libre ? 46 : 30;
          if(d2 < R*R){ const d = Math.sqrt(d2)+.01, f = (1-d/R); o.vx += (dx/d*f*1.15 + this.vx*f*.055)/o.m*s; o.vy += (dy/d*f*1.15 + this.vy*f*.055)/o.m*s; o.vr += (this.vx*dy-this.vy*dx)*-.0009*f/o.m*s; }
        }
        const k = o.libre ? .010 : (this.enc ? .020 : .055), kr = o.libre ? .012 : (this.enc ? .022 : .06);
        o.vx += -o.x*k*s; o.vy += -o.y*k*s; o.vr += -o.r*kr*s;
        const fr = Math.pow(.90, s); o.vx *= fr; o.vy *= fr; o.vr *= fr;
        o.x += o.vx*s; o.y += o.vy*s; o.r += o.vr*s;
        const lim = o.libre ? 40 : 15; o.x = Math.max(-lim, Math.min(lim, o.x)); o.y = Math.max(-lim*.6, Math.min(lim*.6, o.y)); o.r = Math.max(-.9, Math.min(.9, o.r));
        // vaivén de reposo: el texto apenas respira, los juguetes flotan
        const amp = o.libre ? 2.1 : .55, ty = o.y + Math.sin(this.t*1.35+o.f)*amp, tx = o.x + (o.libre ? Math.cos(this.t*.8+o.f)*1.6 : 0);
        const rr = o.r + (o.libre ? Math.sin(this.t*.7+o.f)*.09 : Math.sin(this.t*1.1+o.f)*.012);
        o.n.style.transform = "translate(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px) rotate(" + rr.toFixed(3) + "rad)";
      });
    }
    salpica(x, y, n=16){
      for(let i=0;i<n;i++){ const an = -Math.PI/2 + (Math.random()-.5)*2.5, v = 60+Math.random()*150;
        this.gotas.push({ x, y, vx:Math.cos(an)*v, vy:Math.sin(an)*v, r:1+Math.random()*2.7, t:0, T:.38+Math.random()*.34 }); }
    }
    pinta(dt){
      if(!this.w || !gl) return;
      const { nx, ny, a, tex, dpr, lz, cx } = this, W = lz.width, H = lz.height;
      for(let j=0,k=0;j<ny;j++) for(let i=0;i<nx;i++,k++){
        const gx = a[j*nx+Math.min(nx-1,i+1)]-a[j*nx+Math.max(0,i-1)], gy = a[Math.min(ny-1,j+1)*nx+i]-a[Math.max(0,j-1)*nx+i];
        tex[k*3] = Math.max(0,Math.min(255,127.5+gx*150)); tex[k*3+1] = Math.max(0,Math.min(255,127.5+gy*150)); tex[k*3+2] = Math.max(0,Math.min(255,127.5+a[k]*110)); }
      if(glc.width < W || glc.height < H){ glc.width = Math.max(glc.width, W); glc.height = Math.max(glc.height, H); }
      gl.viewport(0, 0, W, H);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, nx, ny, 0, gl.RGB, gl.UNSIGNED_BYTE, tex);
      gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uBox, this.w, this.h); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uT, this.t);
      gl.uniform1f(U.uRad, this.rad); gl.uniform1f(U.uTile, Math.max(11, Math.min(23, this.h/5.2)));
      gl.uniform1f(U.uHover, this.hover); gl.uniform1f(U.uPress, this.press);
      gl.uniform3fv(U.uHondo, this.tono.hondo); gl.uniform3fv(U.uClaro, this.tono.claro); gl.uniform3fv(U.uPiso, this.tono.piso);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cx.clearRect(0, 0, W, H); cx.drawImage(glc, 0, glc.height-H, W, H, 0, 0, W, H);
      if(this.gotas.length){
        cx.save(); cx.scale(dpr, dpr); cx.translate(PAD, PAD);
        this.gotas = this.gotas.filter(q => (q.t += dt) < q.T);
        this.gotas.forEach(q => { q.vy += 520*dt; q.x += q.vx*dt; q.y += q.vy*dt; const u = 1-q.t/q.T;
          cx.globalAlpha = Math.min(1, u*1.8); cx.fillStyle = "#7fd6f4"; cx.beginPath(); cx.arc(q.x, q.y, q.r*(.5+u*.5), 0, 7); cx.fill();
          cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(q.x-q.r*.3, q.y-q.r*.3, q.r*.35, 0, 7); cx.fill(); });
        cx.restore();
      }
    }
    cuadro(dt){
      this.t += dt; this.hover += ((this.enc ? 1 : 0)-this.hover)*.12; this.press *= .88;
      this.acum += dt; let n = 0; while(this.acum > 1/60 && n < 3){ this.paso(); this.acum -= 1/60; n++; } if(n === 3) this.acum = 0;
      if(Math.random() < dt*.35) this.gota(Math.random()*this.w, Math.random()*this.h, .16, 1.6);   // la piscina nunca está muerta
      this.vx *= .8; this.vy *= .8;
      this.fisica(dt); this.pinta(dt);
    }
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { const b = e.target._agua; if(b){ b.visible = e.isIntersecting; if(b.visible) b.medir(); } })) : null;
  const ro = "ResizeObserver" in window ? new ResizeObserver(es => es.forEach(e => e.target._agua && e.target._agua.medir())) : null;

  function bucle(ts){
    requestAnimationFrame(bucle);
    const dt = Math.min(.05, (ts-ultimo)/1000 || 0); ultimo = ts;
    if(document.hidden || quieto.matches || document.body.classList.contains("contraste")) return;
    lista.forEach(b => {
      if(!b.el.isConnected){ lista.delete(b); io && io.unobserve(b.el); ro && ro.unobserve(b.el); return; }
      if(!b.visible || b.el.disabled || !b.w) return;
      b.pend = (b.pend || 0) + dt;
      // con el cursor encima u olas vivas va a 60; en reposo basta con ~24 cuadros por segundo
      if(!b.enc && b.act < .012 && !b.gotas.length && b.pend < .041) return;
      b.cuadro(b.pend); b.pend = 0;
    });
  }
  function local(b, e){ const r = b.el.getBoundingClientRect(); return [(e.clientX-r.left)*b.w/r.width, (e.clientY-r.top)*b.h/r.height]; }
  function mejorar(raiz=document){
    const ok = initGL();
    raiz.querySelectorAll("button.agua").forEach(el => {
      if(el._agua) return;
      const b = new Boton(el); if(ok) el.classList.add("con-agua");
      lista.add(b); io ? io.observe(el) : (b.visible = true); ro && ro.observe(el);
      el.addEventListener("pointerenter", e => { if(e.pointerType !== "touch"){ b.enc = true; [b.mx,b.my] = local(b,e); } });
      el.addEventListener("pointermove", e => { if(!b.w) return; const [x,y] = local(b,e); const dx = x-b.mx, dy = y-b.my, v = Math.hypot(dx,dy);
        b.vx = dx; b.vy = dy; b.mx = x; b.my = y; if(v > .6 && v < 200) b.gota(x, y, Math.min(.42, .07+v*.02), 1.9); });
      el.addEventListener("pointerleave", () => { b.enc = false; b.mx = b.my = -999; });
      el.addEventListener("pointerdown", e => { if(!b.w) return; const [x,y] = local(b,e); b.gota(x, y, .95, 3.); b.press = 1; if(!quieto.matches) b.salpica(x, y); });
      el.addEventListener("keydown", e => { if((e.key === "Enter" || e.key === " ") && !e.repeat && b.w){ b.gota(b.w/2, b.h/2, 1.5, 3.4); b.press = 1; if(!quieto.matches) b.salpica(b.w/2, b.h/2); } });
    });
    if(!corriendo){ corriendo = true; requestAnimationFrame(bucle); }
  }
  function texto(el, txt, extra={}){
    if(el.dataset.txt === txt && (!extra.ico || extra.ico === el.dataset.ico)) return;
    el.dataset.txt = txt; if(extra.ico) el.dataset.ico = extra.ico; if("sub" in extra) el.dataset.sub = extra.sub || "";
    if(el._agua){ el._agua.w = 0; el._agua.montar(); } else el.textContent = txt;
  }
  document.fonts && document.fonts.ready.then(() => lista.forEach(b => { b.w = 0; b.medir(); }));
  return { mejorar, texto, lista };
})();
