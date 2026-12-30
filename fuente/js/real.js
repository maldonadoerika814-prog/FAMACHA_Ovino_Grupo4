/* ====== DOÑA LANA REAL: videos de Google Flow recortados y dibujados dentro de la escena ======
   Cada video trae el color arriba (premultiplicado) y su máscara abajo. Todos miran a la derecha;
   para la izquierda se dibujan en espejo. La oveja 3D queda para «Ver por dentro». */
const REAL = { crear(sc, mancha0){
  const U = .003234, W = 912*U, H = 656*U, CX = 8*U, CY = .957;                 // tamaño del recuadro en el corral
  const VEL = 1.1, BASE = { quieta:1, jadeo:1, echada:.8, camina:1, gira:1.25, bebe:1.1 }, BAJA = { echada:.278 };
  const aire = v => new THREE.Vector2(v, 0), V = {}, quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  Object.keys(BASE).forEach(n => { const v = document.createElement("video"); v.muted = v.defaultMuted = true; v.playsInline = true; v.setAttribute("playsinline",""); v.preload = "auto"; v.loop = n !== "gira" && n !== "bebe"; v.src = media("o_" + n);
    const t = new THREE.VideoTexture(v); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; V[n] = { v, t }; });

  const u = { A:{value:V.quieta.t}, B:{value:V.quieta.t}, fA:{value:aire(1)}, fB:{value:aire(1)}, k:{value:0}, op:{value:1}, tinte:{value:new THREE.Color(1,1,1)}, negro:{value:0} };
  const FS = `uniform sampler2D A,B; uniform vec2 fA,fB; uniform float k,op,negro; uniform vec3 tinte; varying vec2 q;
    vec4 toma(sampler2D t, vec2 f, vec2 p){ if(f.x<0.) p.x=1.-p.x-.0176; p.y+=f.y; if(p.x<.002||p.x>.998||p.y<.003||p.y>.997) return vec4(0.);
      float a=smoothstep(.03,.97,texture2D(t,vec2(p.x,p.y*.5)).r); return vec4(min(texture2D(t,vec2(p.x,.5+p.y*.5)).rgb,vec3(a)),a); }
    vec4 capa(vec2 p){ return mix(toma(A,fA,p),toma(B,fB,p),k); }
    void main(){ if(negro>0.){ float s=0., r=.004+q.y*.016; for(int i=0;i<8;i++){ float g=float(i)*.785; s+=capa(q+vec2(cos(g),sin(g)*1.3)*r).a; } gl_FragColor=vec4(0.,0.,0.,s/8.*negro*op*(1.-q.y*.45)); return; }
      vec4 c=capa(q); gl_FragColor=vec4(c.rgb*tinte,c.a)*op; }`;
  const mat = (uni, fs) => new THREE.ShaderMaterial({ uniforms:uni, vertexShader:"varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader:fs, transparent:true, depthWrite:false, depthTest:false, side:THREE.DoubleSide, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor });
  const g = new THREE.Group(), cuerpo = new THREE.Mesh(new THREE.PlaneGeometry(W,H), mat(u,FS)); cuerpo.position.set(CX,CY,0); cuerpo.renderOrder = 4; cuerpo.frustumCulled = false; g.add(cuerpo);
  // sombra: la misma silueta acostada en el suelo, según de dónde viene el sol
  const gs = new THREE.PlaneGeometry(W,H,1,1), sombra = new THREE.Mesh(gs, mat({ ...u, negro:{value:.5} },FS)); sombra.renderOrder = 1; sombra.frustumCulled = false; g.add(sombra);
  function tenderSombra(sx, sz){ const p = gs.attributes.position; [[-1,1],[1,1],[-1,0],[1,0]].forEach(([a,b],i) => { const alto = b*H-.10; p.setXYZ(i, CX+a*W/2+alto*sx, .006, alto*sz); }); p.needsUpdate = true; }

  /* Bebedero: fondo con agua que se mueve, y la pared de adelante aparte para que el hocico entre */
  const BW = 1.95, BH = .75, tb = new THREE.TextureLoader().load(media("bebedero")); tb.minFilter = THREE.LinearFilter; tb.generateMipmaps = false;
  const ub = { T:{value:tb}, t:{value:0}, op:u.op, tinte:u.tinte, onda:{value:0}, frente:{value:0} };
  const FB = `uniform sampler2D T; uniform float t,op,onda,frente; uniform vec3 tinte; varying vec2 q;
    void main(){ vec2 p=q; if(frente>.5 && p.y>.565) discard; float y=1.-p.y; float m=smoothstep(.17,.24,y)*(1.-smoothstep(.38,.43,y))*smoothstep(.15,.2,p.x)*(1.-smoothstep(.8,.85,p.x)); vec2 d=(p-vec2(.32,.68))*vec2(BWH,1.); float r=length(d);
      p+=m*vec2(sin(p.y*70.+t*2.3)*.0035+sin(p.x*38.-t*1.7)*.002,cos(p.x*46.+t*2.)*.007); p+=m*onda*normalize(d+.0001)*sin(r*60.-t*11.)*.012*exp(-r*5.);
      vec4 c=texture2D(T,p); float luz=m*onda*max(0.,sin(r*60.-t*11.))*exp(-r*4.)*.22; gl_FragColor=vec4((c.rgb*tinte+luz)*c.a,c.a)*op; }`.replace("BWH", (BW/BH).toFixed(2));
  const agua = new THREE.Group(), gb = new THREE.PlaneGeometry(BW,BH), atras = new THREE.Mesh(gb, mat(ub,FB)), frente = new THREE.Mesh(gb, mat({ ...ub, frente:{value:1} },FB)); atras.position.y = frente.position.y = BH/2-.03; atras.renderOrder = 2; agua.add(atras, frente);
  const mb = new THREE.Mesh(mancha0.geometry, mancha0.material.clone()); mb.rotation.x = -Math.PI/2; mb.position.y = .003; mb.scale.set(.95,.5,1); mb.material.opacity = .8; agua.add(mb);
  sc.add(g, agua);

  const R = { g, V, X:0, Z:0, dir:1, modo:"quieta", meta:null, sed:false, bebiendo:false, cerca:false, listo:false, fallo:false, fila:null, casa:{ x:2.6, z:-1.3 }, alivioSed:null };
  let A = "quieta", B = null, k = 0, dur = .18, t0 = 0, vel = 0, onda = 0, hasta = 0;
  const corre = n => { const v = V[n].v; if(quieto()) return; const p = v.play(); if(p) p.catch(() => {}); };
  const cara = (f, n, d) => f.value.set(d, (BAJA[n]||0)/H);

  /* cambia de video con un fundido corto, cuando el nuevo ya tiene imagen */
  function pasar(n, d = R.dir, seg = .18){
    if(R.fila && R.fila.n === n && R.fila.d === d) return; if(R.modo === n && !R.fila && (B || A) === n) return;
    if(B){ if(k > .5){ V[A].v.pause(); A = B; u.A.value = V[A].t; u.fA.value.copy(u.fB.value); } else V[B].v.pause(); B = null; k = 0; u.k.value = 0; }
    R.modo = n; if(A === n && u.fA.value.x === d){ R.fila = null; corre(n); return; }
    const v = V[n].v; try{ v.currentTime = quieto() && n === "bebe" ? 1.6 : 0; }catch(e){} v.playbackRate = BASE[n]; corre(n); R.fila = { n, d, seg, t:0 };
  }
  const acabo = n => { const v = V[n].v; return R.modo === n && !R.fila && (quieto() ? performance.now() > hasta : v.ended || v.currentTime > v.duration-.09); };

  R.ir = (x, z = 0) => { if(R.bebiendo) return; R.sed = false; R.meta = { x, z }; };
  R.parar = () => { R.meta = null; R.sed = false; };
  R.poner = (x, d = 1) => { R.X = x; R.Z = 0; R.dir = d; R.meta = null; R.sed = R.bebiendo = false; R.fila = null; if(B) V[B].v.pause(); B = null; k = 0; u.k.value = 0; if(A !== "quieta") V[A].v.pause(); A = R.modo = "quieta"; u.A.value = V.quieta.t; cara(u.fA, A, d); corre("quieta"); };
  R.beber = () => { if(R.bebiendo) return; R.meta = { x:R.casa.x-1.33, z:R.casa.z }; R.sed = true; if(quieto()){ R.X = R.meta.x; R.Z = R.meta.z; } };
  const PTO = { ojo:[908,163], papada:[925,246], pecho:[704,405], centro:[610,340], cabeza:[925,195] }, PTB = { ojo:[890,367], papada:[850,425], cabeza:[890,360] }, PTE = { ojo:[993,327], papada:[977,447], pecho:[745,470], centro:[610,470], cabeza:[1005,310] }, _p = new THREE.Vector3();
  R.punto = n => { const e = R.modo === "echada", p = e ? PTE[n] : R.modo === "bebe" && !R.fila && PTB[n] || PTO[n]; return p && _p.set(R.X + R.dir*(p[0]-640)*U, (672-p[1])*U - (e ? BAJA.echada : 0) + g.position.y, R.Z).clone(); };
  R.dormir = () => Object.values(V).forEach(o => o.v.pause());
  R.despertar = () => { corre(B || A); if(R.fila) corre(R.fila.n); };

  R.actualizar = (dt, E, sol, verlo) => {
    t0 += dt; if(!R.listo){ const v = V.quieta.v; if(v.readyState >= 2){ R.listo = true; corre("quieta"); } else if(t0 > .3 && t0 < .4) corre("quieta"); else if(t0 > 4) R.fallo = true; }
    const echada = !!E.quiereEchada, base = echada ? "echada" : E.h >= H_OJO ? "jadeo" : "quieta";
    if(echada){ R.meta = null; R.sed = false; R.bebiendo = false; pasar("echada", R.dir, .5); }
    else if(R.modo === "gira"){ if(acabo("gira")){ R.dir *= -1; decide(); } }
    else if(R.modo === "bebe" && R.cerca){ R.bebiendo = false; decide(); }
    else if(R.modo === "bebe"){ const v = V.bebe.v; onda += ((v.currentTime > 1.1 && v.currentTime < 4.1 ? 1 : 0)-onda)*Math.min(1,dt*5); if(acabo("bebe")){ R.bebiendo = false; R.ir(0); decide(); } }
    else decide();
    if(R.modo !== "bebe") onda *= Math.exp(-dt*3);

    function decide(){
      const m = R.meta; if(m && !R.cerca){ const dx = m.x-R.X, dz = m.z-R.Z, lejos = Math.hypot(dx,dz);
        if(lejos > .05){ const s = Math.abs(dx) > .3 ? Math.sign(dx) : R.dir; if(s !== R.dir && !quieto()) return gira();
          pasar("camina"); const E1 = Math.max(.62, 1-.45*E.d-.18*Math.min(1,E.h)); if(R.fila) return;
          vel += (Math.min(1, .35+lejos*1.6)*E1-vel)*(1-Math.exp(-dt*6)); V.camina.v.playbackRate = Math.max(.5, vel); const p = Math.min(lejos, vel*VEL*dt); R.X += dx/lejos*p; R.Z += dz/lejos*p; return; }
        R.meta = null; vel = 0; if(R.sed){ if(R.dir < 0 && !quieto()){ R.meta = m; return gira(); } R.sed = false; R.bebiendo = true; hasta = performance.now()+2600; if(R.alivioSed) R.alivioSed(); return pasar("bebe"); } }
      vel = 0; pasar(base); if(R.modo === base) V[base].v.playbackRate = R.cerca ? .4 : BASE[base];
    }
    function gira(){ vel = 0; pasar(A === "gira" || B === "gira" ? base : "gira"); }   // dos giros seguidos: antes vuelve a quedarse quieta

    if(R.fila){ const f = R.fila, v = V[f.n].v; f.t += dt; if((v.readyState >= 2 && !v.seeking) && (f.t > .05 || quieto())){ B = f.n; u.B.value = V[B].t; cara(u.fB, B, f.d); k = 0; dur = f.seg; R.fila = null; } else if(f.t > 5) R.fallo = true; }
    if(B){ k = Math.min(1, k+dt/dur); if(k >= 1){ if(A !== B) V[A].v.pause(); A = B; B = null; u.A.value = V[A].t; u.fA.value.copy(u.fB.value); k = 0; } u.k.value = k; }

    // echada no puede ir al bebedero: se lo acercan
    const bx = echada && R.traer ? R.X+R.dir*1.68 : R.casa.x, bz = echada && R.traer ? .02 : R.casa.z, s = R.salta ? 1 : 1-Math.exp(-dt*2.6); R.salta = false; agua.position.x += (bx-agua.position.x)*s; agua.position.z += (bz-agua.position.z)*s; if(!echada) R.traer = false;
    const delante = R.Z > agua.position.z+.35; frente.renderOrder = delante ? 2.5 : 5; atras.renderOrder = 2; ub.t.value += dt; ub.onda.value = onda;
    g.position.set(R.X, E.salto || 0, R.Z); sombra.position.y = -(E.salto || 0); u.op.value += ((verlo ? 1 : 0)-u.op.value)*(1-Math.exp(-dt*9)); if(verlo && u.op.value > .99) u.op.value = 1; g.visible = agua.visible = u.op.value > .01; mb.material.opacity = .8*u.op.value;
    tenderSombra(-sol.x/sol.y*.8, -sol.z/sol.y*.8);
  };
  R.tinte = (c, f) => { u.tinte.value.lerp(c, f); }; R.sombra = v => { sombra.material.uniforms.negro.value = v; };
  R.agua = agua; R.BW = BW; R.BH = BH; cara(u.fA, "quieta", 1); R.salta = true;
  return R;
} };
