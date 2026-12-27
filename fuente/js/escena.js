/* ====== ESCENARIO: fondo de imagen + Doña Lana en 3D ======
   Un solo lienzo que se muda entre Inicio, Juega y Casos. */
const ESCENA = (() => {
  const movil = matchMedia("(pointer: coarse)").matches || innerWidth < 760, quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let r, sc, cam, sol, hemi, contra, suelo, mancha, polvo, o, host = null, ok = false, corre = false, reloj, t = 0, sinCursor = 0;
  const caja = document.createElement("div"); caja.className = "esc";
  caja.innerHTML = "<div class='esc-fondos' aria-hidden='true'><i class='fondo f-manana'></i><i class='fondo f-sol'></i><i class='fondo f-ramada'></i><b class='calima'></b></div>";
  const C = { pos:new Float32Array([0,1.28,6]), mira:new Float32Array([0,.98,0]), pd:[0,1.28,6], md:[0,.98,0], plano:"general", acerca:0 };
  let ambiente = "";
  const LUZ = {
    manana:{ sol:0xffdfae, i:1.6, pos:[2.2,5.2,2.3], cielo:0xfff0d8, piso:0x7c8f45, h:.66, contra:.85, sombra:.62 },
    sol:   { sol:0xfff3da, i:2.25, pos:[1.2,6.2,2.6], cielo:0xfff6e2, piso:0xb08a50, h:.78, contra:.70, sombra:.74 },
    ramada:{ sol:0xffd9a2, i:.95, pos:[-2.6,3.4,3.8], cielo:0xf4e3c4, piso:0x8a6a3c, h:.70, contra:1.15, sombra:.52 } };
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
    o = OVEJA.crear({ movil }); sc.add(o.raiz);
    r.domElement.addEventListener("webglcontextlost", e => { e.preventDefault(); caja.classList.add("sin3d"); });
    reloj = new THREE.Clock(); ok = true; ligar(); plano("general", true); return true;
  }

  /* El dedo o el mouse giran a la oveja; con mouse, además, ella mira el cursor */
  function ligar(){
    let ar = false, x0 = 0, g0 = 0, y0 = 0;
    caja.addEventListener("pointerdown", e => { if(e.target.closest("button")) return; ar = true; x0 = e.clientX; y0 = e.clientY; g0 = o.E.giroM || 0; });
    addEventListener("pointerup", () => ar = false); addEventListener("pointercancel", () => ar = false);
    addEventListener("pointermove", e => {
      if(!host) return; const b = caja.getBoundingClientRect();
      if(ar) o.E.giroM = g0 + (e.clientX-x0)*.009;
      if(e.pointerType === "mouse" || ar){ const c = proyecta("cabeza"); const dx = Math.tanh((e.clientX-b.left-c.x)/Math.max(300,b.width*.42)), dy = Math.tanh((e.clientY-b.top-c.y)/Math.max(220,b.height*.5));
        const hacia = Math.cos(o.raiz.rotation.y) >= 0 ? 1 : -1; o.E.mx = -dx*hacia; o.E.my = -dy; sinCursor = 0; }
    }, { passive:true });
  }
  const _p = { x:0, y:0, d:0 };
  function proyecta(n){ const v = o.punto(n).project(cam), w = caja.clientWidth, h = caja.clientHeight; return { x:(v.x*.5+.5)*w, y:(-v.y*.5+.5)*h, d:v.z }; }

  function plano(n, ya){
    C.plano = n; const a = cam ? cam.aspect : 1.6, lejos = Math.max(1, 1.14/a);
    // en pantallas angostas la cámara se aleja y la oveja queda un poco más abajo
    if(n === "general"){ C.pd = [.10, 1.30, 5.9*lejos]; C.md = [.16, a < 1.15 ? .84 : 1.02, 0]; }
    if(n === "portada"){ const an = a > 1.25; C.pd = [an ? -.80 : .10, 1.24, an ? 6.5 : 5.9*lejos]; C.md = [an ? -.80 : .14, an ? 1.12 : 1.16 + (lejos-1)*.4, 0]; }
    if(n === "dentro"){ C.pd = [.16, 1.2, 5.3*lejos]; C.md = [.22, (a < 1.15 ? .78 : .96) - (o.E.quiereEchada ? .22 : 0), 0]; }
    if(n === "ojo" || n === "papada" || n === "pecho"){ const p = o.punto(n), s = Math.cos(o.raiz.rotation.y) >= 0 ? 1 : -1; const D = { ojo:1.75, papada:2.0, pecho:3.0 }[n]*Math.max(1,1.1/a); C.pd = [p.x + s*.35, p.y+.10, p.z + D]; C.md = [p.x, p.y, 0]; }
    if(ya){ C.pos.set(C.pd); C.mira.set(C.md); }
  }
  const ORG = [["rinon","Riñón","arr",58],["pulmones","Pulmones","arr",44],["rumen","Rumen","aba",108],["abomaso","Abomaso","aba",30],["corazon","Corazón","aba",90]];
  const etis = ORG.map(([p,t,d,l]) => { const e = document.createElement("span"); e.className = "eti " + d; e.dataset.p = p; e.style.setProperty("--l", l+"px"); e.innerHTML = "<b>" + t + "</b>"; e.setAttribute("aria-hidden","true"); caja.appendChild(e); return e; });
  function ambientar(n){ if(n === ambiente) return; ambiente = n; caja.dataset.amb = n; }

  function salud(c, hto, colorMucosa){ if(!ok) return; o.setSalud(c); o.papada.visible = c.papada; o.colorMucosa(colorMucosa); }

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
    o.actualizar(q ? dt*.35 : dt, o.E.giroM || 0);
    for(let i=0;i<3;i++){ C.pos[i] += (C.pd[i]-C.pos[i])*k; C.mira[i] += (C.md[i]-C.mira[i])*k; }
    const ax = q ? 0 : Math.sin(t*.22)*.05; cam.position.set(C.pos[0]+ax, C.pos[1], C.pos[2]); cam.lookAt(C.mira[0], C.mira[1], C.mira[2]);
    const z = 1+Math.max(0,(5.9*Math.max(1,1.14/cam.aspect)-C.pos[2]))*.085; caja.style.setProperty("--zoom", z.toFixed(3)); caja.style.setProperty("--blur", Math.max(0,(z-1.12)*14).toFixed(1)+"px"); caja.style.setProperty("--px", (-(C.pos[0]+ax)*14).toFixed(1)+"px");
    mancha.position.x = o.E.x; mancha.rotation.z = o.raiz.rotation.y;
    r.render(sc, cam);
    caja.classList.toggle("radio", !!o.E.quiereDentro); caja.querySelectorAll(o.E.quiereDentro ? ".eti" : ".marca").forEach(m => { const p = proyecta(m.dataset.p); m.style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px)"; });
  }
  function medir(){ if(!ok || !host) return; const w = caja.clientWidth, h = caja.clientHeight; if(w < 20 || h < 20) return; r.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); plano(C.plano, true); }
  if("ResizeObserver" in window) new ResizeObserver(medir).observe(caja);

  /* muda el lienzo a otra pantalla; con null se apaga */
  function montar(el, pl="general"){
    if(!el){ host = null; corre = false; return; }
    host = el; el.prepend(caja); if(!iniciar()) return;
    o.E.giroM = 0; plano(pl, true); medir(); if(!corre){ corre = true; reloj.getDelta(); cuadro(); }
  }
  return { montar, plano, ambientar, salud, caja, get o(){ return o; }, get ok(){ return ok; }, proyecta, get r(){ return r; } };
})();
