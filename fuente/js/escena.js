/* ====== ESCENARIO: fondo de imagen + Doña Lana (video real, o 3D por dentro) ======
   Un solo lienzo que se muda entre Inicio, Juega y Casos. */
const ESCENA = (() => {
  const movil = matchMedia("(pointer: coarse)").matches || innerWidth < 760, quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let r, sc, cam, sol, hemi, contra, suelo, mancha, polvo, o, real = null, host = null, ok = false, corre = false, reloj, t = 0, sinCursor = 0;
  const caja = document.createElement("div"); caja.className = "esc";
  caja.innerHTML = "<div class='esc-fondos' aria-hidden='true'><i class='fondo f-manana'></i><i class='fondo f-sol'></i><i class='fondo f-ramada'></i><b class='calima'></b></div>";
  const C = { pos:new Float32Array([0,1.28,6]), mira:new Float32Array([0,.98,0]), pd:[0,1.28,6], md:[0,.98,0], plano:"general", acerca:0 };
  let ambiente = "";
  const LUZ = {
    manana:{ sol:0xffe4bc, i:1.58, pos:[3.4,4.1,3.3], cielo:0xfff3df, piso:0x96895a, h:.80, contra:.95, sombra:.56 },
    sol:   { sol:0xfff3da, i:2.15, pos:[2.0,5.6,3.0], cielo:0xfff6e2, piso:0xb49056, h:.82, contra:.75, sombra:.68 },
    ramada:{ sol:0xffd9a2, i:.98, pos:[-2.4,3.4,3.8], cielo:0xf4e5ca, piso:0x8e6f42, h:.78, contra:1.15, sombra:.48 } };
  const L = { ...LUZ.manana };

  function iniciar(){
    if(ok || typeof THREE === "undefined") return ok;
    try{
      r = new THREE.WebGLRenderer({ antialias:true, alpha:true, powerPreference:"high-performance" });
    }catch(e){ caja.classList.add("sin3d"); return false; }
    r.setPixelRatio(Math.min(devicePixelRatio||1, movil ? 1.75 : 2)); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.domElement.setAttribute("aria-hidden","true"); caja.appendChild(r.domElement);
    sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 1.6, .1, 40);
    hemi = new THREE.HemisphereLight(0xffffff, 0x888844, .65); sc.add(hemi);
    sol = new THREE.DirectionalLight(0xffffff, 1.6); sol.castShadow = true; sol.shadow.mapSize.set(movil?1024:2048, movil?1024:2048); Object.assign(sol.shadow.camera, { left:-2.3, right:2.3, top:2.4, bottom:-1.4, near:.5, far:14 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .014; sol.shadow.radius = 4; sc.add(sol, sol.target);
    contra = new THREE.DirectionalLight(0xffd9a8, .8); contra.position.set(-3,3.2,-4); sc.add(contra);
    suelo = new THREE.Mesh(new THREE.PlaneGeometry(16,8), new THREE.ShadowMaterial({ opacity:.4, color:0x030200 })); suelo.rotation.x = -Math.PI/2; suelo.receiveShadow = true; sc.add(suelo);
    { const c=document.createElement("canvas"); c.width=c.height=128; const x=c.getContext("2d"), g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,"rgba(14,10,0,.88)"); g.addColorStop(.55,"rgba(14,10,0,.5)"); g.addColorStop(1,"rgba(18,12,2,0)"); x.fillStyle=g; x.fillRect(0,0,128,128); const tx=new THREE.CanvasTexture(c); tx.encoding=THREE.sRGBEncoding;
      mancha=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.5), new THREE.MeshBasicMaterial({ map:tx, transparent:true, depthWrite:false, toneMapped:false })); mancha.rotation.x=-Math.PI/2; mancha.position.y=.004; sc.add(mancha); }
    { const n=70, p=new Float32Array(n*3); for(let i=0;i<n;i++){ p[i*3]=(Math.random()-.5)*6; p[i*3+1]=Math.random()*2.4; p[i*3+2]=(Math.random()-.5)*3; } const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(p,3));
      const c=document.createElement("canvas"); c.width=c.height=32; const x=c.getContext("2d"), gr=x.createRadialGradient(16,16,0,16,16,16); gr.addColorStop(0,"#fff"); gr.addColorStop(1,"#fff0"); x.fillStyle=gr; x.fillRect(0,0,32,32);
      polvo=new THREE.Points(g,new THREE.PointsMaterial({ map:new THREE.CanvasTexture(c), color:0xffe6b8, size:.05, transparent:true, opacity:0, depthWrite:false })); sc.add(polvo); }
    o = OVEJA.crear({ movil }); sc.add(o.raiz); try{ real = REAL.crear(sc, mancha); }catch(e){ real = null; }
    r.domElement.addEventListener("webglcontextlost", e => { e.preventDefault(); caja.classList.add("sin3d"); });
    reloj = new THREE.Clock(); ok = true; ligar(); plano("general", true); return true;
  }

  /* La oveja real: camina hacia el puntero (con mouse) o hacia donde se toca (en el celular) */
  const vive = () => !!(real && real.listo && !real.fallo), hayReal = () => vive() && !o.E.quiereDentro;
  const mundoX = cx => { const b = caja.getBoundingClientRect(), d = C.pos[2]; return C.pos[0] + ((cx-b.left)/b.width*2-1)*d*Math.tan(Math.PI/12)*cam.aspect; };
  function limites(){ const h = C.pd[2]*Math.tan(Math.PI/12)*cam.aspect, x = C.pd[0], ancho = C.plano === "portada" && cam.aspect > 1.25; return [ancho ? .05 : Math.min(-.1, x-h+1.28), Math.max(.1, x+h-1.35)]; }
  const acota = x => { const [a,b] = limites(); return Math.max(a, Math.min(b, x)); };
  const encima = x => { const e = o.E.quiereEchada ? 1.45 : 1.15; return Math.abs(x-real.X-.06*real.dir) < e; };
  function acomodar(){ if(!real) return; const hz = (C.pd[2]+1.3)*Math.tan(Math.PI/12)*cam.aspect; real.casa = { x:C.pd[0]+hz-(cam.aspect > 1.25 ? 1.1 : .8), z:-1.3 }; real.salta = true; }
  function seguir(cx){ if(!hayReal() || quieto.matches || o.E.quiereEchada || real.cerca || real.sed || real.bebiendo || !API.puede()) return; const x = mundoX(cx);
    if(encima(x)){ if(real.meta && Math.abs(real.Z) < .1) real.parar(); return; } const m = acota(x-Math.sign(x-real.X)*.9); if(Math.abs(m-real.X) > .3 && (!real.meta || Math.abs(real.meta.x-m) > .15)) real.ir(m); }
  function tocar(e){ if(!hayReal() || !API.puede()) return; const x = mundoX(e.clientX); if(o.E.quiereEchada) return API.debil(); if(encima(x)) return o.saltar(); if(quieto.matches){ real.poner(acota(x), Math.sign(x-real.X)); return; } real.ir(acota(x-Math.sign(x-real.X)*.9)); }
  const bAgua = document.createElement("button"); bAgua.className = "toca-agua"; bAgua.type = "button"; bAgua.setAttribute("aria-label","Llevar a Doña Lana al bebedero"); bAgua.hidden = true; bAgua.onclick = () => { if(hayReal() && API.puede()) API.agua(); }; caja.appendChild(bAgua);
  function beber(){ if(!hayReal()) return; if(o.E.quiereEchada) real.traer = true; else real.beber(); }

  /* Por dentro, el dedo o el mouse giran a la oveja 3D */
  function ligar(){
    let ar = false, x0 = 0, g0 = 0, y0 = 0, h0 = 0;
    caja.addEventListener("pointerdown", e => { if(e.target.closest("button")) return; ar = true; x0 = e.clientX; y0 = e.clientY; h0 = e.timeStamp; g0 = o.E.giroM || 0; });
    addEventListener("pointerup", e => { if(ar && host && Math.hypot(e.clientX-x0, e.clientY-y0) < 9 && e.timeStamp-h0 < 450) tocar(e); ar = false; }); addEventListener("pointercancel", () => ar = false);
    addEventListener("pointermove", e => {
      if(!host) return; const b = caja.getBoundingClientRect();
      if(hayReal()){ if(e.pointerType === "mouse" && !document.querySelector("dialog[open]") && e.clientX > b.left && e.clientX < b.right && e.clientY > Math.max(b.top,60) && e.clientY < b.bottom) seguir(e.clientX); return; }
      if(ar) o.E.giroM = g0 + (e.clientX-x0)*.009;
      if(e.pointerType === "mouse" || ar){ const c = proyecta("cabeza"); const dx = Math.tanh((e.clientX-b.left-c.x)/Math.max(300,b.width*.42)), dy = Math.tanh((e.clientY-b.top-c.y)/Math.max(220,b.height*.5));
        const hacia = Math.cos(o.raiz.rotation.y) >= 0 ? 1 : -1; o.E.mx = -dx*hacia; o.E.my = -dy; sinCursor = 0; }
    }, { passive:true });
  }
  const _p = { x:0, y:0, d:0 };
  const punto = n => hayReal() && real.punto(n) || o.punto(n);
  function proyecta(n){ const v = punto(n).project(cam), w = caja.clientWidth, h = caja.clientHeight; return { x:(v.x*.5+.5)*w, y:(-v.y*.5+.5)*h, d:v.z }; }

  function plano(n, ya){
    C.plano = n; const a = cam ? cam.aspect : 1.6, lejos = Math.max(1, 1.14/a);
    // en pantallas angostas la cámara se aleja y la oveja queda un poco más abajo
    if(n === "general"){ C.pd = [.10, 1.30, 5.9*lejos]; C.md = [.16, a < 1.15 ? .84 : 1.02, 0]; }
    if(n === "portada"){ const an = a > 1.25; C.pd = [an ? -.80 : .10, 1.24, an ? 6.5 : 5.9*lejos]; C.md = [an ? -.80 : .14, an ? 1.12 : 1.16 + (lejos-1)*.4, 0]; }
    if(n === "dentro"){ C.pd = [.16, 1.2, 5.3*lejos]; C.md = [.22, (a < 1.15 ? .78 : .96) - (o.E.quiereEchada ? .22 : 0), 0]; }
    if(n === "ojo" || n === "papada" || n === "pecho"){ const p = punto(n), s = hayReal() ? .1*real.dir : Math.cos(o.raiz.rotation.y) >= 0 ? 1 : -1; const D = hayReal() ? { ojo:2.3, papada:2.3, pecho:3.2 }[n]*Math.max(1,1.1/a) : { ojo:1.75, papada:2.0, pecho:3.0 }[n]*Math.max(1,1.1/a); C.pd = [p.x + s*.35, p.y+.10, p.z + D]; C.md = [p.x, p.y, 0]; }
    if(real){ real.cerca = n === "ojo" || n === "papada" || n === "pecho"; if(real.cerca) real.parar(); }
    if(ya){ C.pos.set(C.pd); C.mira.set(C.md); }
  }
  // [dx, dy] en unidades del corral: hacia dónde sale cada etiqueta o botón desde su punto del cuerpo
  const ORG = [["rinon","Riñón",-.25,.62],["pulmones","Pulmones",.12,.62],["rumen","Rumen",-1.05,.1],["abomaso","Abomaso",-.2,-.62],["corazon","Corazón",.95,-.28]], SALE = { ojo:[.82,.42], papada:[.86,-.32], pecho:[-.62,.02] };
  ORG.forEach(([p,t,x,y]) => { SALE["o-"+p] = [x,y]; const e = document.createElement("span"); e.className = "eti"; e.dataset.p = p; e.innerHTML = "<i class='hilo'></i><b>" + t + "</b>"; e.setAttribute("aria-hidden","true"); caja.appendChild(e); });
  /* Separa los letreros entre sí, del globo de texto y de la cara de Doña Lana. Cada caja: centro x,y y medio ancho/alto */
  let fijos = [], cuando = 0;
  function repartir(L, W, H){
    if(--cuando < 0){ cuando = 12; const o0 = caja.getBoundingClientRect(); fijos = [...host.querySelectorAll(".chapa,.bocadillo p")].map(e => { const b = e.getBoundingClientRect(); return { x:(b.left+b.right)/2-o0.left, y:(b.top+b.bottom)/2-o0.top, a:b.width/2, b:b.height/2 }; }).filter(b => b.a); }
    const dentro = e => { e.x = Math.max(e.a+5, Math.min(W-e.a-5, e.x)); e.y = Math.max(e.b+5, Math.min(H-e.b-5, e.y)); }, obst = L.cara ? [...fijos, L.cara] : fijos;
    L.forEach(dentro);
    for(let v=0; v<10; v++){
      L.forEach(e => { obst.forEach(f => { const px = e.a+f.a+5-Math.abs(e.x-f.x), py = e.b+f.b+5-Math.abs(e.y-f.y); if(px <= 0 || py <= 0) return; if(px < py && f.a < W*.3) e.x += px*(e.x < f.x ? -1 : 1); else e.y += py*(e.y < f.y ? -1 : 1); }); dentro(e); });
      L.forEach((e,i) => L.slice(i+1).forEach(f => { const px = e.a+f.a+6-Math.abs(e.x-f.x), py = e.b+f.b+6-Math.abs(e.y-f.y); if(px <= 0 || py <= 0) return; if(px < py){ const s = e.x < f.x ? 1 : -1; e.x -= s*px/2; f.x += s*px/2; } else { const s = e.y < f.y ? 1 : -1; e.y -= s*py/2; f.y += s*py/2; } }));
    }
    L.forEach(dentro);
  }
  function letreros(){
    const dentro = !!o.E.quiereDentro, W = caja.clientWidth, H = caja.clientHeight, u = H/2/Math.tan(Math.PI/12)/C.pos[2], s = !dentro && hayReal() ? real.dir : Math.cos(o.raiz.rotation.y) >= 0 ? 1 : -1;
    const L = [...caja.querySelectorAll(dentro ? ".eti" : ".marca")].map(m => { const p = proyecta(m.dataset.p), [dx,dy] = SALE[(dentro ? "o-" : "") + m.dataset.p]; if(dentro && !m._a){ const b = m.lastElementChild; m._a = b.offsetWidth/2; m._b = b.offsetHeight/2; } return { m, p, x:p.x+dx*u*s, y:p.y-dy*u, a:dentro ? m._a : 25, b:dentro ? m._b : 25 }; });
    if(!L.length) return;
    if(!dentro){ const j = proyecta("ojo"), q = proyecta("papada"); L.cara = { x:j.x+s*.13*u, y:(j.y+q.y)/2, a:.27*u, b:Math.abs(q.y-j.y)/2+.08*u }; }
    repartir(L, W, H);
    L.forEach(e => { const dx = e.p.x-e.x, dy = e.p.y-e.y; e.m.style.transform = "translate(" + e.x.toFixed(1) + "px," + e.y.toFixed(1) + "px)"; const h = e.m.querySelector(".hilo"); h.style.width = Math.hypot(dx,dy).toFixed(1) + "px"; h.style.rotate = Math.atan2(dy,dx).toFixed(3) + "rad"; });
  }
  function ambientar(n){ if(n === ambiente) return; ambiente = n; caja.dataset.amb = n; }

  function salud(c, hto, colorMucosa){ if(!ok) return; o.setSalud(c); o.papada.visible = c.papada; o.colorMucosa(colorMucosa); }

  const _v = typeof THREE === "undefined" ? null : new THREE.Vector3(), TINTE = typeof THREE === "undefined" ? {} : { manana:{ c:new THREE.Color(1,.97,.92), s:.42 }, sol:{ c:new THREE.Color(1.05,1.01,.93), s:.52 }, ramada:{ c:new THREE.Color(.86,.79,.70), s:.34 } }; let eraDentro = false;
  function cuadro(){
    if(!corre) return; requestAnimationFrame(cuadro);
    if(document.hidden || !host) return; const dt = Math.min(.05, reloj.getDelta()); t += dt;
    const q = quieto.matches, k = q ? 1 : 1-Math.exp(-dt*3.4);
    const A = LUZ[ambiente] || LUZ.manana, kl = 1-Math.exp(-dt*3); ["i","h","contra","sombra"].forEach(x => L[x] += (A[x]-L[x])*kl);
    sol.color.lerp(new THREE.Color(A.sol), kl); sol.intensity = L.i; hemi.color.lerp(new THREE.Color(A.cielo), kl); hemi.groundColor.lerp(new THREE.Color(A.piso), kl); hemi.intensity = L.h; contra.intensity = L.contra; suelo.material.opacity = L.sombra;
    sol.position.set(o.E.x+A.pos[0], A.pos[1], A.pos[2]); sol.target.position.set(o.E.x,.6,0);
    polvo.material.opacity += ((ambiente === "sol" ? .55 : ambiente === "ramada" ? .28 : .16)-polvo.material.opacity)*kl; { const p=polvo.geometry.attributes.position; for(let i=0;i<p.count;i++){ let y=p.getY(i)+dt*.05*(1+i%3), x=p.getX(i)+dt*(.04+.03*Math.sin(t+i)); if(y>2.4) y=0; if(x>3) x=-3; p.setXY(i,x,y); } p.needsUpdate=true; }
    // sin cursor cerca, mira alrededor por su cuenta
    sinCursor += dt; if(sinCursor > 2.5){ o.E.mx = Math.sin(t*.45)*.45+.1; o.E.my = Math.sin(t*.31)*.2; }
    if(C.plano === "ojo" || C.plano === "papada"){ o.E.mx = -.62; o.E.my = .05; }
    if(!o.E.arrastra && o.E.giroM && C.plano !== "libre") { /* el giro se queda donde lo dejó la persona */ }
    const verReal = hayReal();
    if(vive()){ o.E.x = o.E.xm = real.X; o.E.vel = 0; if(!verReal && !eraDentro) o.E.rumbo = real.dir > 0 ? .42 : Math.PI-.42; } eraDentro = !verReal;
    if(real && !real.fallo){ real.actualizar(dt, o.E, sol.position.clone().sub(sol.target.position), !o.E.quiereDentro); const T = TINTE[ambiente] || TINTE.manana; real.tinte(T.c, kl); real.sombra(T.s); } else if(real && real.g.visible){ real.g.visible = real.agua.visible = false; real.dormir(); }
    o.raiz.visible = vive() ? !!o.E.quiereDentro : !real || real.fallo; caja.classList.toggle("real", verReal); caja.classList.toggle("ocupada", verReal && (real.modo === "bebe" || real.modo === "gira")); if(verReal && real.cerca && !q) plano(C.plano);
    o.actualizar(q ? dt*.35 : dt, o.E.giroM || 0);
    for(let i=0;i<3;i++){ C.pos[i] += (C.pd[i]-C.pos[i])*k; C.mira[i] += (C.md[i]-C.mira[i])*k; }
    const ax = q ? 0 : Math.sin(t*.22)*.05; cam.position.set(C.pos[0]+ax, C.pos[1], C.pos[2]); cam.lookAt(C.mira[0], C.mira[1], C.mira[2]);
    const z = 1+Math.max(0,(5.9*Math.max(1,1.14/cam.aspect)-C.pos[2]))*.085; caja.style.setProperty("--zoom", z.toFixed(3)); caja.style.setProperty("--blur", Math.max(0,(z-1.12)*14).toFixed(1)+"px"); caja.style.setProperty("--px", (-(C.pos[0]+ax)*14).toFixed(1)+"px");
    mancha.position.x = o.E.x; mancha.position.z = verReal ? real.Z : 0; mancha.rotation.z = verReal ? 0 : o.raiz.rotation.y; mancha.scale.set(verReal ? .92 : 1, verReal ? .55 : 1, 1); mancha.visible = o.raiz.visible || verReal;
    bAgua.hidden = !verReal || real.cerca || real.fallo; if(verReal){ const a = real.agua.position, e = (x,y) => { const v = _v.set(a.x+x*real.BW/2, y, a.z).project(cam); return [(v.x*.5+.5)*caja.clientWidth, (-v.y*.5+.5)*caja.clientHeight]; }, [x1,y1] = e(-1,real.BH), [x2,y2] = e(1,0); bAgua.style.cssText = "left:" + x1.toFixed(0) + "px;top:" + y1.toFixed(0) + "px;width:" + (x2-x1).toFixed(0) + "px;height:" + (y2-y1).toFixed(0) + "px"; }
    r.render(sc, cam);
    caja.classList.toggle("radio", !!o.E.quiereDentro); letreros();
  }
  function medir(){ if(!ok || !host) return; const w = caja.clientWidth, h = caja.clientHeight; if(w < 20 || h < 20) return; r.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); plano(C.plano, true); acomodar(); }
  if("ResizeObserver" in window) new ResizeObserver(medir).observe(caja);

  /* muda el lienzo a otra pantalla; con null se apaga */
  function montar(el, pl="general"){
    if(!el){ host = null; corre = false; if(real) real.dormir(); return; }
    host = el; el.prepend(caja); if(!iniciar()) return;
    o.E.giroM = 0; if(real){ real.poner(0); real.traer = false; } plano(pl, true); medir(); if(!corre){ corre = true; reloj.getDelta(); cuadro(); }
  }
  document.addEventListener("visibilitychange", () => { if(!real || !host) return; document.hidden ? real.dormir() : real.despertar(); });
  const API = { montar, plano, ambientar, salud, caja, get o(){ return o; }, get ok(){ return ok; }, proyecta, get r(){ return r; }, get real(){ return hayReal() ? real : null; }, get R(){ return real; }, beber, acota, puede:() => true, debil(){}, agua:beber };
  return API;
})();
