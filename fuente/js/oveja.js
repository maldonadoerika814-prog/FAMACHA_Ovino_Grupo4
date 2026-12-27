/* ====== DOÑA LANA EN THREE.JS ======
   Oveja Pelibuey (de pelo, sin cuernos) modelada por código: cuerpos "lofteados" a partir de anillos,
   capas de pelo corto, articulaciones reales e interior visible. Mira hacia +X. */
const OVEJA = (() => {
  const V = (x, y, z=0) => new THREE.Vector3(x, y, z);
  const mez = (a, b, t) => a + (b-a)*t, lim = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const t = lim((x-a)/(b-a), 0, 1); return t*t*(3-2*t); };
  const rnd = (i, j=0) => { const s = Math.sin(i*127.1+j*311.7)*43758.5453; return s-Math.floor(s); };

  /* Superficie a partir de anillos [x, y, radioVertical, radioLateral, cuadratura?] en el plano XY */
  function loft(an, { seg=28, sub=6, color=null, def=null }={}){
    const cr = (p0,p1,p2,p3,t) => .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);
    const A = [];
    for(let i=0;i<an.length-1;i++) for(let s=0;s<sub;s++){ const t=s/sub, g=k=>an[lim(k,0,an.length-1)];
      A.push([0,1,2,3,4].map(c => { const v = cr(g(i-1)[c]??2, g(i)[c]??2, g(i+1)[c]??2, g(i+2)[c]??2, t); return c===2||c===3 ? Math.max(.002, v) : v; })); }
    A.push(an[an.length-1].map(x=>x).concat(2).slice(0,5));
    const P = [], C = [], T = [], I = [], n = A.length;
    let largo = 0;
    for(let i=0;i<n;i++){
      const a = A[Math.max(0,i-1)], b = A[Math.min(n-1,i+1)]; let tx = b[0]-a[0], ty = b[1]-a[1]; const L = Math.hypot(tx,ty)||1; tx/=L; ty/=L;
      if(i) largo += Math.hypot(A[i][0]-A[i-1][0], A[i][1]-A[i-1][1]);
      const nx = -ty, ny = tx, [x,y,rv,rl,q] = A[i];
      for(let j=0;j<=seg;j++){
        const th = j/seg*Math.PI*2, co = Math.cos(th), si = Math.sin(th), e = 2/(q||2);
        const cv = Math.sign(co)*Math.pow(Math.abs(co), e)*rv, cl = Math.sign(si)*Math.pow(Math.abs(si), e)*rl;
        const p = V(x+nx*cv, y+ny*cv, cl); if(def) def(p, i/(n-1), th);
        P.push(p.x, p.y, p.z); T.push(j/seg*3, largo*2.4);
        if(color){ const c = color(p, i/(n-1), th); C.push(c.r, c.g, c.b); }
      }
    }
    for(let i=0;i<n-1;i++) for(let j=0;j<seg;j++){ const a=i*(seg+1)+j, b=a+seg+1; I.push(a,a+1,b, b,a+1,b+1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P,3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T,2));
    if(color) g.setAttribute("color", new THREE.Float32BufferAttribute(C,3));
    g.setIndex(I); g.computeVertexNormals();
    // cose la costura para que no se note
    const N = g.attributes.normal; for(let i=0;i<n;i++){ const a=i*(seg+1), b=a+seg, v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize(); N.setXYZ(a,v.x,v.y,v.z); N.setXYZ(b,v.x,v.y,v.z); }
    return g;
  }

  const lienzo = (w, h, f) => { const c = document.createElement("canvas"); c.width=w; c.height=h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t; };
  const K = h => new THREE.Color(h).convertSRGBToLinear();
  const CANELA = K("#90552f"), OSCURO = K("#63361b"), CLARO = K("#b57a4b"), CREMA = K("#e9cdb0"), ROSA = K("#c98476"), CASCO = K("#33241b");

  function crear({ movil=false }={}){
    const raiz = new THREE.Group(), cuerpo = new THREE.Group(); raiz.add(cuerpo);
    const texPelo = lienzo(256,256,(x,w,h)=>{ x.fillStyle="#808080"; x.fillRect(0,0,w,h); for(let i=0;i<5200;i++){ const a=rnd(i)*w,b=rnd(i,1)*h,l=5+rnd(i,2)*11,g=70+rnd(i,3)*150|0; x.strokeStyle=`rgba(${g},${g},${g},.5)`; x.lineWidth=.8; x.beginPath(); x.moveTo(a,b); x.lineTo(a+(rnd(i,4)-.5)*4,b+l); x.stroke(); } });
    const texPunta = lienzo(256,256,(x,w,h)=>{ const d=x.createImageData(w,h); for(let i=0;i<w*h;i++){ const r=rnd(i%w,(i/w|0)); const g=r*255|0; d.data.set([g,g,g,255],i*4);} x.putImageData(d,0,0); });
    texPunta.minFilter = THREE.LinearFilter; texPunta.repeat.set(1.5,1.1);
    const mPelo = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.86, bumpMap:texPelo, bumpScale:.006 });
    // en la vista por dentro el pelaje se vuelve una silueta de vidrio: borde claro y centro casi transparente
    const uD = { value:0 };
    mPelo.onBeforeCompile = s => { s.uniforms.uD = uD; s.fragmentShader = "uniform float uD;\n" + s.fragmentShader.replace("#include <tonemapping_fragment>", "float bor = pow(1.0-abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.5); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.62,.90,1.0), uD*.92); gl_FragColor.a = mix(1.0, .13+.87*bor, uD);\n#include <tonemapping_fragment>"); };
    const pelajes = [mPelo], capas = [];
    const nCapas = movil ? 4 : 7;
    const mCapas = [...Array(nCapas)].map((_,k) => { const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1, alphaMap:texPunta, alphaTest:.36+.52*(k/nCapas) }); m.color.setScalar(.93+.24*k/nCapas); m.userData.k = (k+1)/nCapas;
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.a = 1.0;'); s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal*"+(m.userData.k*.013).toFixed(5)+" + vec3(-.35,-.55,0.)*"+(m.userData.k*m.userData.k*.012).toFixed(5)+";"); }; m.customProgramCacheKey = () => "capa"+k; return m; });
    const peluda = (geo, padre, con=true) => { const m = new THREE.Mesh(geo, mPelo); m.castShadow = true; m.receiveShadow = true; padre.add(m);
      if(con) mCapas.forEach(mm => { const c = new THREE.Mesh(geo, mm); c.receiveShadow = true; padre.add(c); capas.push(c); }); return m; };
    const mate = (c, r=.7, extra={}) => new THREE.MeshStandardMaterial({ color:K(c), roughness:r, ...extra });

    const manto = (p) => { const c = CANELA.clone(); c.lerp(OSCURO, .45*suave(1.18,1.46,p.y)); c.lerp(CLARO, .75*suave(.92,.64,p.y)); const m=.5+.5*Math.sin(p.x*7+Math.sin(p.y*9)*1.2+p.z*5); c.multiplyScalar(.95+.09*m); return c; };

    /* ---- Tronco ---- */
    const gTronco = loft([[-.91,1.15,.02,.02],[-.885,1.145,.15,.13],[-.79,1.11,.285,.245],[-.56,1.065,.350,.300],[-.22,1.015,.372,.335],[.14,1.005,.375,.330],[.42,1.045,.372,.290],[.62,1.10,.335,.235],[.77,1.165,.240,.165],[.85,1.205,.130,.095],[.875,1.215,.02,.02]], { seg:44, sub:7, color:manto,
      def:p => { const z=Math.sign(p.z), az=Math.abs(p.z); const b=(x,y,rx,ry,k)=>{ const q=((p.x-x)/rx)**2+((p.y-y)/ry)**2; if(q<1) p.z+=z*k*(1-q)*(1-q)*Math.min(1,az*8); }; b(.46,1.02,.30,.36,.050); b(-.60,1.06,.34,.36,.060); b(-.18,1.10,.20,.30,-.028); if(p.y>1.3) p.y -= .018*Math.exp(-(((p.x+.12)/.3)**2)); } });
    const tronco = peluda(gTronco, cuerpo);

    /* ---- Cuello y cabeza ---- */
    const cuello = new THREE.Group(); cuello.position.set(.62,1.16,0); cuerpo.add(cuello);
    peluda(loft([[-.24,-.17,.03,.03],[-.19,-.13,.22,.16],[-.08,-.04,.300,.215],[.06,.10,.262,.192],[.17,.27,.205,.160],[.25,.45,.172,.144],[.31,.60,.158,.136],[.35,.70,.10,.09],[.365,.735,.01,.01]], { seg:28, sub:6, color:p=>{ const c=CANELA.clone(); c.lerp(OSCURO,.35*suave(.1,-.12,p.x-p.y*.45)); c.lerp(CLARO,.35*suave(.0,.16,p.x-p.y*.45)); return c; } }), cuello);
    const cabeza = new THREE.Group(); cabeza.position.set(.325,.62,0); cabeza.scale.setScalar(1.17); cuello.add(cabeza);
    const colCara = p => { const c = CANELA.clone(); c.lerp(OSCURO, .30*suave(.12,.24,p.y)); c.lerp(CLARO,.30*suave(-.02,-.14,p.y)); const hoc = suave(.25,.40,p.x + (p.y+.09)*-.45); c.lerp(CREMA, hoc*.92); const lista = suave(.062,.012,Math.abs(p.z))*suave(.12,.28,p.x)*suave(-.10,.0,p.y+.05); c.lerp(CREMA, lista*.5); c.lerp(ROSA, .80*suave(.455,.498,p.x)*suave(-.215,-.15,p.y)); return c; };
    const gCab = loft([[-.225,.055,.02,.02],[-.195,.055,.12,.115],[-.10,.055,.188,.178],[.02,.038,.205,.192],[.13,.008,.188,.170],[.225,-.030,.157,.138],[.31,-.063,.137,.122],[.395,-.090,.128,.120],[.46,-.108,.104,.104],[.500,-.118,.062,.066],[.515,-.122,.008,.01]], { seg:36, sub:7, color:colCara,
      def:(p) => { [-1,1].forEach(s=>{ const d = Math.hypot(p.x-.165, p.y-.055, (p.z-s*.155)*1.2); const q = Math.max(0,1-d/.095); p.z -= s*q*.022; const cj = Math.max(0,1-Math.hypot((p.x-.14),(p.y-.15)*1.2,(p.z-s*.13))/.12); p.z += s*cj*.018; p.y += cj*.012; }); } });
    peluda(gCab, cabeza, false);
    const quijada = new THREE.Group(); quijada.position.set(.10,-.10,0); cabeza.add(quijada);
    peluda(loft([[-.10,-.03,.02,.03],[-.03,-.05,.078,.105],[.10,-.080,.064,.090],[.21,-.102,.050,.080],[.29,-.112,.042,.070],[.345,-.116,.026,.044],[.36,-.117,.004,.006]], { seg:22, sub:5, color:p=>{ const c=CANELA.clone(); c.lerp(CREMA, suave(.06,.24,p.x)*.95); return c; } }), quijada, false);
    const boca = new THREE.Mesh(loft([[.08,-.130,.010,.05],[.20,-.152,.018,.070],[.33,-.182,.018,.070],[.42,-.196,.006,.03]],{seg:16,sub:4}), mate("#4a1518",.6)); cabeza.add(boca);
    const lengua = new THREE.Mesh(loft([[0,0,.008,.03],[.10,.0,.014,.040],[.20,-.012,.014,.042],[.27,-.045,.011,.034],[.295,-.075,.004,.012]],{seg:16,sub:5}), mate("#d9596a",.35)); lengua.position.set(.17,-.062,0); quijada.add(lengua);
    [-1,1].forEach(s=>{ const f = new THREE.Mesh(new THREE.SphereGeometry(.0165,14,10), mate("#5d2a26",.5)); f.scale.set(.8,.55,1.45); f.position.set(.487,-.088,s*.043); f.rotation.set(s*.5,s*.45,-.55); cabeza.add(f); });

    /* ---- Ojos con pupila horizontal ---- */
    const texOjo = lienzo(1024,512,(x,w,h)=>{ x.fillStyle="#f3e9dd"; x.fillRect(0,0,w,h); const cx=w*.25, cy=h*.5, r=112; const g=x.createRadialGradient(cx,cy,14,cx,cy,r); g.addColorStop(0,"#f2b23a"); g.addColorStop(.55,"#c67a1c"); g.addColorStop(.86,"#7b420e"); g.addColorStop(1,"#2a1405"); x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill();
      for(let i=0;i<90;i++){ const a=i/90*6.283; x.strokeStyle=i%2?"rgba(255,216,120,.30)":"rgba(70,30,4,.30)"; x.lineWidth=2; x.beginPath(); x.moveTo(cx+Math.cos(a)*44,cy+Math.sin(a)*34); x.lineTo(cx+Math.cos(a)*(r-10),cy+Math.sin(a)*(r-10)); x.stroke(); }
      x.fillStyle="#0a0705"; x.beginPath(); const rw=66, rh=29; x.moveTo(cx-rw+rh,cy-rh); x.arcTo(cx+rw,cy-rh,cx+rw,cy,rh); x.arcTo(cx+rw,cy+rh,cx,cy+rh,rh); x.arcTo(cx-rw,cy+rh,cx-rw,cy,rh); x.arcTo(cx-rw,cy-rh,cx,cy-rh,rh); x.fill(); });
    texOjo.encoding = THREE.sRGBEncoding;
    const mOjo = new THREE.MeshStandardMaterial({ map:texOjo, roughness:.08, metalness:.0 }), mPar = new THREE.MeshStandardMaterial({ color:K("#7d421c"), roughness:.8, side:THREE.DoubleSide }), mMuc = mate("#a91d1f",.28);
    const ojos = [-1,1].map(s=>{ const g = new THREE.Group(); g.position.set(.160,.050,s*.126); g.rotation.set(-s*.06, s>0 ? .62 : Math.PI-.62, 0); cabeza.add(g); const R=.079;
      const bola = new THREE.Mesh(new THREE.SphereGeometry(R,32,24), mOjo); g.add(bola);
      const br = new THREE.Mesh(new THREE.SphereGeometry(.0125,12,8), new THREE.MeshBasicMaterial({ color:0xffffff })); br.scale.z=.3; br.position.set(-.020,.024,R*.935); g.add(br);
      const br2 = new THREE.Mesh(new THREE.SphereGeometry(.0055,8,6), br.material); br2.position.set(.022,-.020,R*.95); g.add(br2);
      const sup = new THREE.Mesh(new THREE.SphereGeometry(R*1.10,28,14,0,Math.PI*2,0,Math.PI/2), mPar); g.add(sup);
      const inf = new THREE.Mesh(new THREE.SphereGeometry(R*1.08,28,14,0,Math.PI*2,Math.PI/2,Math.PI/2), mPar); g.add(inf);
      const muc = new THREE.Mesh(new THREE.TorusGeometry(R*.93,.0105,10,28,Math.PI*.78), mMuc); muc.rotation.z = Math.PI+Math.PI*.11; g.add(muc);
      const pest = new THREE.Mesh(new THREE.TorusGeometry(R*1.10,.0045,6,28,Math.PI*.9), mate("#2a1509",.9)); pest.rotation.z=Math.PI*.05; sup.add(pest); pest.rotation.x=Math.PI/2; pest.rotation.z=Math.PI*.05;
      return { g, bola, sup, inf, muc }; });

    /* ---- Orejas, arete ---- */
    const orejas = [-1,1].map(s=>{ const g = new THREE.Group(); g.position.set(-.080,.085,s*.158); cabeza.add(g);
      const geo = loft([[-.02,0,.028,.030],[.05,.004,.026,.046],[.15,.010,.020,.085],[.25,.004,.015,.080],[.33,-.012,.010,.048],[.375,-.024,.003,.010]],{seg:22,sub:5,color:(p,t,th)=>{ const c=CANELA.clone().lerp(OSCURO,.35); if(Math.cos(th)<-.15) c.lerp(ROSA,.75*suave(.03,.10,p.x)*suave(.085,.03,Math.abs(p.z))); return c; }, def:p=>{ p.y += p.z*p.z*2.6*suave(.0,.12,p.x); }});
      const m = new THREE.Mesh(geo, mPelo); m.castShadow = true; g.add(m); g.rotation.order = "YXZ";
      if(s>0){ const sh = new THREE.Shape(); sh.moveTo(-.042,-.07); sh.lineTo(.042,-.07); sh.lineTo(.042,.03); sh.lineTo(.016,.062); sh.lineTo(-.016,.062); sh.lineTo(-.042,.03); sh.closePath();
        const a = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.003,bevelSegments:2}), mate("#f5bd12",.42)); a.position.set(.20,-.055,.06); a.rotation.y=0; a.castShadow = true; g.add(a); g.userData.arete = a; }
      return g; });

    /* ---- Sombrero de paja con cinta verde ---- */
    const texPaja = lienzo(512,256,(x,w,h)=>{ x.fillStyle="#dcb163"; x.fillRect(0,0,w,h); for(let j=0;j<h;j+=8) for(let i=0;i<w;i+=16){ const o=(j/8)%2*8; x.fillStyle=`hsl(${39+rnd(i,j)*6},${56+rnd(i,j+9)*12}%,${58+rnd(i,j+3)*18}%)`; x.fillRect(i+o,j,14,6.500); x.fillStyle="rgba(110,66,10,.30)"; x.fillRect(i+o,j+6,16,2); x.fillRect(i+o+14,j,2,7); } });
    texPaja.encoding = THREE.sRGBEncoding; texPaja.repeat.set(4,2.2);
    const mPaja = new THREE.MeshStandardMaterial({ map:texPaja, bumpMap:texPaja, bumpScale:.004, roughness:.82, side:THREE.DoubleSide });
    const som = new THREE.Group(); som.position.set(-.045,.150,0); som.rotation.z = .12; som.scale.set(1.13,1.08,1.13); cabeza.add(som);
    const per = [[0,.225],[.07,.224],[.125,.208],[.158,.172],[.172,.11],[.184,.03],[.190,.006],[.225,-.004],[.30,-.012],[.375,-.018],[.425,-.012],[.432,-.004],[.425,-.001],[.375,-.008],[.30,-.002]];
    const gSom = new THREE.LatheGeometry(new THREE.SplineCurve(per.map(p=>new THREE.Vector2(p[0],p[1]))).getPoints(60), 56);
    { const p=gSom.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i), r=Math.hypot(x,z); if(r>.2){ const a=Math.atan2(z,x); p.setY(i,p.getY(i)+ (r-.2)*(.16*Math.cos(2*a+.3)*-1 -.05)); } } gSom.computeVertexNormals(); }
    const ala = new THREE.Mesh(gSom, mPaja); ala.castShadow = true; ala.receiveShadow = true; som.add(ala);
    const cinta = new THREE.Mesh(new THREE.CylinderGeometry(.181,.193,.062,56,1,true), mate("#1f6b3c",.6,{side:THREE.DoubleSide})); cinta.position.y=.042; som.add(cinta);

    /* ---- Pañoleta roja ---- */
    const mRojo = new THREE.MeshStandardMaterial({ color:K("#a8121c"), roughness:.8, side:THREE.DoubleSide });
    const pan = new THREE.Group(); pan.position.set(.165,.235,0); pan.rotation.z = -1.12; cuello.add(pan);
    { const P=[],I=[],n=64,m=7; for(let i=0;i<=n;i++){ const a=i/n*Math.PI*2; for(let j=0;j<=m;j++){ const b=j/m*Math.PI*2; const rr=.040+.007*Math.sin(a*9+j); const cx=(.222+Math.cos(b)*rr)*Math.cos(a), cz=(.180+Math.cos(b)*rr)*Math.sin(a), y=Math.sin(b)*(.058+.010*Math.sin(a*7)); P.push(cx,y,cz);} }
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;I.push(a,b,a+1,b,b+1,a+1);} const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); const k=new THREE.Mesh(g,mRojo); k.rotation.z=.22; k.castShadow=true; pan.add(k); }
    const pico = new THREE.Group(); cuello.add(pico); pico.position.set(.17,.24,0);
    { const P=[],I=[],n=22,m=14; for(let j=0;j<=m;j++){ const t=j/m; for(let i=0;i<=n;i++){ const s=i/n*2-1, an=s*(1-t)*1.45; const r=1.10+t*.10; P.push(Math.cos(an)*.225*r+ -.02 + t*.015 + Math.sin(s*7+t*5)*.007*(1-t), -.02-t*.33-Math.cos(an)*.09*(1-t), Math.sin(an)*.182*r); } }
      for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;I.push(a,a+1,b,b,a+1,b+1);} const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); const k=new THREE.Mesh(g,mRojo); k.castShadow=true; pico.add(k); }

    /* ---- Papada (edema submandibular) ---- */
    const papada = new THREE.Mesh(new THREE.SphereGeometry(.125,30,22), new THREE.MeshStandardMaterial({ color:K("#a9683c"), roughness:.62, bumpMap:texPelo, bumpScale:.004 })); papada.position.set(.105,-.185,0); papada.castShadow = true; papada.visible = false; cabeza.add(papada);

    /* ---- Patas ---- */
    const colPata = p => { const c = CANELA.clone().lerp(OSCURO,.45*suave(-.05,-.30,p.y)); return c; };
    const patas = [[.47,.175,1,0],[.47,-.175,1,.5],[-.60,.185,0,.75],[-.60,-.185,0,.25]].map(([x,z,del,fase])=>{
      const cad = new THREE.Group(); cad.position.set(x,.90,z); cuerpo.add(cad);
      const sup = del ? loft([[.0,.27,.03,.03],[.0,.20,.135,.075],[0,.04,.150,.100],[.0,-.13,.102,.082],[.005,-.29,.060,.054],[.01,-.40,.053,.050],[.012,-.445,.03,.03]],{seg:20,sub:5,color:colPata})
                      : loft([[.06,.27,.03,.03],[.06,.19,.19,.085],[.045,.02,.205,.115],[.01,-.14,.140,.092],[-.045,-.29,.070,.056],[-.085,-.39,.052,.046],[-.09,-.43,.028,.028]],{seg:20,sub:5,color:colPata});
      peluda(sup, cad, true);
      const rod = new THREE.Group(); rod.position.set(del?.01:-.085,-.40,0); cad.add(rod);
      const inf = loft([[0,.03,.025,.025],[0,0,.050,.046],[del?0:.01,-.10,.041,.038],[del?0:.02,-.24,.038,.036],[del?0:.024,-.335,.046,.043],[del?.012:.036,-.385,.038,.038],[del?.018:.042,-.405,.02,.02]],{seg:18,sub:5,color:colPata});
      peluda(inf, rod, false);
      const mano = new THREE.Group(); mano.position.set(del?.010:.034,-.395,0); rod.add(mano);
      [-1,1].forEach(q=>{ const c = new THREE.Mesh(loft([[0,.012,.032,.018],[.008,-.03,.045,.022],[.020,-.080,.056,.025],[.022,-.092,.05,.022],[.022,-.095,.004,.004]],{seg:14,sub:3}), mate("#33241b",.45)); c.position.z=q*.021; c.castShadow=true; mano.add(c); });
      return { cad, rod, mano, del, fase, lado:Math.sign(z), z };
    });

    /* ---- Cola ---- */
    const cola = new THREE.Group(); cola.position.set(-.90,1.20,0); cuerpo.add(cola);
    peluda(loft([[.03,.02,.03,.03],[-.02,-.01,.048,.046],[-.065,-.12,.044,.050],[-.075,-.26,.036,.042],[-.070,-.36,.022,.026],[-.066,-.40,.003,.004]],{seg:16,sub:5,color:p=>CANELA.clone().lerp(OSCURO,.2)}), cola, false);

    /* ---- Por dentro ---- */
    const dentro = new THREE.Group(); dentro.visible = false; cuerpo.add(dentro);
    const vis = (c, o=1, em=.25) => new THREE.MeshStandardMaterial({ color:K(c), emissive:K(c), emissiveIntensity:em, roughness:.35, transparent:o<1, opacity:o, depthWrite:o===1 });
    const corazon = new THREE.Group(); corazon.position.set(.40,.90,.02); dentro.add(corazon);
    { const g = new THREE.SphereGeometry(.115,28,22), p=g.attributes.position; for(let i=0;i<p.count;i++){ let x=p.getX(i),y=p.getY(i),z=p.getZ(i); const u=y/.115; x*= u<0 ? 1+u*.55 : 1+.18*Math.abs(x)/.115; z*= u<0?1+u*.5:1; if(u>.4) y-= .05*Math.max(0,1-Math.abs(x)/.05); p.setXYZ(i,x*1.05,y*1.2,z*.92);} g.computeVertexNormals(); const c=new THREE.Mesh(g,vis("#c30d1c",1,.45)); c.rotation.z=.35; corazon.add(c); const ao=new THREE.Mesh(new THREE.TorusGeometry(.06,.022,10,20,Math.PI*1.15),vis("#e8505a")); ao.position.set(-.03,.13,0); corazon.add(ao); }
    const pulmones = [-1,1].map(s=>{ const m = new THREE.Mesh(loft([[-.16,.16,.02,.02],[-.10,.13,.10,.055],[.05,.08,.18,.085],[.22,.05,.20,.085],[.35,.04,.13,.06],[.40,.04,.01,.01]],{seg:22,sub:5}), vis("#f0707f",.50,.30)); m.position.set(.10,1.02,s*.165); dentro.add(m); return m; });
    const rumen = new THREE.Mesh(new THREE.SphereGeometry(.25,26,20), vis("#6f9a35",.55,.22)); rumen.scale.set(1.25,.95,.75); rumen.position.set(-.30,.98,-.10); dentro.add(rumen);
    const abomaso = new THREE.Mesh(loft([[-.16,.03,.02,.02],[-.09,.0,.075,.065],[.04,-.03,.095,.085],[.15,.0,.07,.06],[.21,.05,.02,.02]],{seg:20,sub:5}), vis("#e07b2f",.78,.30)); abomaso.position.set(-.02,.74,.15); dentro.add(abomaso);
    const rinon = new THREE.Mesh(new THREE.TorusGeometry(.045,.036,14,20,Math.PI*1.25), vis("#a8433a",1,.3)); rinon.position.set(-.46,1.23,.13); rinon.rotation.z=-.6; dentro.add(rinon);
    const gusanos = [...Array(9)].map((_,i)=>{ const c=new THREE.CatmullRomCurve3([...Array(5)].map((_,k)=>V((k-2)*.018,Math.sin(k*1.7+i)*.014,Math.cos(k*1.3+i)*.012))); const m=new THREE.Mesh(new THREE.TubeGeometry(c,14,.0042,6),vis("#fff0ea",1,.55)); m.position.set(-.10+rnd(i)*.20,.70+rnd(i,2)*.07,.13+rnd(i,3)*.09); m.rotation.z=rnd(i,4)*6; dentro.add(m); return m; });
    const vaso = new THREE.CatmullRomCurve3([V(.40,1.0,.02),V(.30,1.16,.05),V(-.05,1.22,.06),V(-.45,1.20,.08),V(-.70,1.05,.05),V(-.50,.80,.10),V(-.10,.72,.16),V(.22,.76,.12),V(.55,.95,.04),V(.80,1.35,.0),V(.98,1.72,.02),V(.90,1.60,.05),V(.66,1.18,.05)], true);
    dentro.add(new THREE.Mesh(new THREE.TubeGeometry(vaso,160,.021,10,true), new THREE.MeshStandardMaterial({ color:K("#ff8d8d"), transparent:true, opacity:.32, roughness:.2, depthWrite:false })));
    const NG = 150, globulos = new THREE.InstancedMesh(new THREE.SphereGeometry(.0165,10,8), vis("#e0202c",1,.45), NG); dentro.add(globulos); const mt = new THREE.Matrix4(), qt = new THREE.Quaternion();

    const E = { t:0, fResp:0, fCor:0, fPaso:0, x:0, xm:0, rumbo:0, giro:0, vel:0, salto:0, vsalto:0, echada:0, jadeo:0, caida:0, alegre:0, bebe:0, bebeM:0, parp:2, pcierre:0, mx:0, my:0, cx:0, cy:0, dentro:0, palpa:0, orejaT:1, oreja:0, sq:0,
                fc:80, fr:25, h:0, d:.1, hto:30 };
    const setSalud = c => { E.fc=c.fc; E.fr=c.fr; E.h=c.h; E.d=c.d; E.hto=c.hto; };

    function actualizar(dt, manual=0){
      E.t += dt; const t = E.t, ap = (k, v, r=4) => { E[k] += (v-E[k])*(1-Math.exp(-dt*r)); };
      ap("jadeo", E.h > .6 ? 1 : 0, 2.2); ap("caida", lim(E.d*.95 + E.h*.16, 0, .85), 1.6); ap("echada", E.quiereEchada ? 1 : 0, 1.7); ap("dentro", E.quiereDentro ? 1 : 0, 5);
      ap("bebeM", E.bebe > 0 ? 1 : 0, 3.6); if(E.bebe > 0) E.bebe -= dt; ap("palpa", E.quierePalpa ? 1 : 0, 6); ap("cx", E.mx, 5); ap("cy", E.my, 5); ap("alegre", E.quiereAlegre ? 1 : 0, 3);
      // respiración a la frecuencia real mostrada en el marcador
      E.fResp += dt*E.fr/60*Math.PI*2; const res = Math.sin(E.fResp), prof = .010 + E.jadeo*.014;
      tronco.scale.set(1,1+res*prof*.7,1+res*prof*1.7); capas.forEach(c=>{ if(c.parent===cuerpo) c.scale.copy(tronco.scale); });
      // caminar
      const energia = Math.max(.38, 1-.45*E.d-.22*Math.min(1,E.h)); const dx = E.xm-E.x; const quiere = Math.abs(dx) > .02 ? Math.sign(dx) : 0;
      ap("vel", quiere*Math.min(1,Math.abs(dx)*2.2)*.95*energia, 5); E.x += E.vel*dt; const v = Math.abs(E.vel);
      const rum = quiere ? (quiere > 0 ? .28 : Math.PI-.28) : (Math.cos(E.rumbo) >= 0 ? E.repR ?? .42 : Math.PI-.42); ap("rumbo", rum, 4.2);
      E.fPaso += dt*(1.1+v*5.6)*(v>.03?1:0); const zanc = Math.min(1,v/.55)*.50*(1-E.echada);
      // salto
      if(E.salto > 0 || E.vsalto !== 0){ E.vsalto -= 9.2*dt; E.salto += E.vsalto*dt; if(E.salto <= 0){ E.salto=0; if(E.vsalto<-1) E.sq=.10; E.vsalto=0; } }
      ap("sq", 0, 7);
      if(E.quiereAlegre && E.salto===0 && E.vsalto===0 && E.echada<.1 && Math.sin(t*2.1)>.985) E.vsalto = 2.5*energia;
      const ec = E.echada, bob = Math.abs(Math.sin(E.fPaso*Math.PI*2))*.018*zanc*2;
      raiz.position.set(E.x, 0, 0); raiz.rotation.y = -E.rumbo + E.giro + manual;
      cuerpo.position.y = E.salto - ec*.555 + bob - E.sq*.35; cuerpo.rotation.z = E.vsalto*.045 + ec*.03; cuerpo.rotation.x = Math.sin(t*.9)*.006 + ec*.10; cuerpo.scale.set(1+E.sq*.5,1-E.sq,1+E.sq*.5);
      patas.forEach(p=>{ const f=((E.fPaso+p.fase)%1), s=Math.sin(f*Math.PI*2), alza=Math.max(0,Math.cos(f*Math.PI*2));
        let a=s*zanc, b=p.del ? -alza*zanc*1.5 : alza*zanc*-.7+zanc*.1, c=0; const aire=Math.min(1,E.salto*3.2); a+=aire*(p.del?.75:-.55); b+=aire*(p.del?-1.25:-.15);
        const A=p.del?1.30:1.22, B=p.del?-2.62:-1.55+1.80; a=mez(a,A,ec); b=mez(b,B,ec); c=mez(-(a+b)*.35,p.del?-.1:.2,ec);
        p.cad.rotation.z=a; p.rod.rotation.z=b; p.mano.rotation.z=c; p.cad.rotation.x=ec*p.lado*(p.del?-.10:-.34); p.cad.position.y=.90+ec*(p.del?-.02:.0); p.cad.position.z=p.z+ec*p.lado*.06; });
      // cuello y cabeza: siguen al cursor, caen con la anemia, bajan a beber
      const cae=E.caida, beb=E.bebeM, mir=1-beb*.9, lado=Math.cos(raiz.rotation.y)>=0?1:-1;
      cuello.rotation.z = -cae*.62 - beb*1.62 + Math.sin(t*.8)*.016 + Math.sin(E.fPaso*Math.PI*4)*.035*zanc*2 + E.cy*.10*mir + ec*.12 + E.salto*.25;
      cabeza.rotation.z = cae*.20 + beb*.72 + E.cy*.30*mir + Math.sin(t*.63+1)*.02 + E.jadeo*(.12+res*.022) + (beb>.6?Math.sin(t*9)*.035:0) + E.palpa*.16;
      // giro continuo hacia el cursor: 1 = detrás de ella (gira hacia la cámara), -1 = al frente
      E.lad = E.lad === undefined ? lado : E.lad + (lado-E.lad)*(1-Math.exp(-dt*5)); const gy = -E.lad*(.52+.80*lim(E.cx,-1,1))*mir; cuello.rotation.y = gy*.44; cabeza.rotation.y = gy*.56 + Math.sin(t*.37)*.04; cabeza.rotation.x = gy*.10+Math.sin(t*.5)*.015;
      quijada.rotation.z = .055-(E.jadeo*(.30+.09*res) + (beb>.6?Math.max(0,Math.sin(t*9))*.10:0) + E.alegre*.13); lengua.visible = E.jadeo>.15; lengua.scale.set(.55+.5*E.jadeo,1,1);
      ojos.forEach(o=>{ o.bola.rotation.y = -Math.sign(o.g.position.z)*lim(E.cx,-1,1)*.20; o.bola.rotation.x = -E.cy*.12; });
      E.parp -= dt; if(E.parp<0){ E.pcierre=1; E.parp=2.2+Math.random()*3.4; } E.pcierre=Math.max(0,E.pcierre-dt*6.5); const cie=Math.sin(E.pcierre*Math.PI);
      const caido = lim(E.d*.95+E.h*.10-.20,0,.60); ojos.forEach(o=>{ o.sup.rotation.x = mez(-.66+caido*.95, .62, cie); o.inf.rotation.x = -(.42-E.palpaOjo*.0-cie*.35)*-1; o.muc.position.y = 0; });
      E.orejaT -= dt; if(E.orejaT<0){ E.oreja=1; E.orejaT=1.5+Math.random()*3; } E.oreja=Math.max(0,E.oreja-dt*3); const sac=Math.sin(E.oreja*Math.PI*3)*E.oreja*.28;
      orejas.forEach((g,i)=>{ const s=i?1:-1; g.rotation.y = -s*(1.42 - .10*E.alegre) ; g.rotation.z = -.20 - cae*.62 - E.jadeo*.16 + (i?sac:-sac*.4) + E.salto*1.1 + E.alegre*.12; g.rotation.x = -s*.10; if(g.userData.arete) g.userData.arete.rotation.z = Math.sin(t*2.3)*.05+sac*.8; });
      cola.rotation.x = Math.sin(t*(4+E.alegre*9))*(.10+E.alegre*.45)*(1-E.d*.75); cola.rotation.z = -.05-E.alegre*.55-E.salto*1.4;
      if(papada.visible){ const w=1+Math.sin(t*3.1)*.022, q=E.palpa*.24*(1+.25*Math.sin(t*6)); papada.scale.set(1.18*w*(1+q*.5),(.98-q)*w,.92*w*(1+q*.6)); papada.position.y=-.185+q*.05; }
      pico.rotation.z = .05 + Math.sin(t*1.5)*.03 + v*.12 + cae*.45 + beb*1.3;
      // interior
      uD.value = E.dentro; const trans=E.dentro>.02; if(mPelo.transparent!==trans){ mPelo.transparent=trans; mPelo.depthWrite=!trans; mPelo.needsUpdate=true; } capas.forEach(c=>c.visible=!trans); dentro.visible=trans;
      if(trans){ E.fCor += dt*E.fc/60; const u=E.fCor%1, lat=Math.exp(-Math.pow((u-.08)*13,2))+.55*Math.exp(-Math.pow((u-.27)*13,2)); corazon.scale.setScalar(1+lat*.20); corazon.children[0].material.emissiveIntensity=.30+lat*.55;
        pulmones.forEach(p=>p.scale.set(1+res*(.03+.03*E.jadeo),1+res*(.05+.05*E.jadeo),1+res*(.08+.06*E.jadeo)));
        const vivos=Math.round(NG*lim(E.hto/40,.08,1)); globulos.count=vivos; for(let i=0;i<vivos;i++){ const s=((i/vivos)+E.fCor*.020)%1, p=vaso.getPointAt(s); p.x+=(rnd(i)-.5)*.018; p.y+=(rnd(i,1)-.5)*.018; p.z+=(rnd(i,2)-.5)*.018; mt.compose(p,qt,V(1,1,1)); globulos.setMatrixAt(i,mt); } globulos.instanceMatrix.needsUpdate=true;
        const ng=Math.round(lim((35-E.hto)/25,0,1)*gusanos.length); gusanos.forEach((g,i)=>{ g.visible=i<ng; g.rotation.y=t*.8+i; g.rotation.x=Math.sin(t*2.4+i)*.5; });
      }
    }
    const _v = new THREE.Vector3();
    const punto = n => { const m={ ojo:[cabeza,.18,.055,.20], papada:[cabeza,.12,-.24,.10], pecho:[cuerpo,.42,.92,.33], centro:[cuerpo,0,1,0], corazon:[cuerpo,.42,.88,.10], pulmones:[cuerpo,.16,1.14,.16], rumen:[cuerpo,-.42,.98,.05], abomaso:[cuerpo,-.02,.70,.15], rinon:[cuerpo,-.47,1.27,.13], cabeza:[cabeza,.12,.05,0] }[n]; raiz.updateMatrixWorld(true); return m[0].localToWorld(_v.set(m[1],m[2],m[3]).clone()); };
    return { raiz, E, setSalud, actualizar, punto, papada, mMuc, saltar(){ if(E.salto===0 && E.echada<.2) E.vsalto = 3.0*Math.max(.35,1-.55*E.d-.25*Math.min(1,E.h)); }, colorMucosa(h){ mMuc.color.copy(K(h)); } };
  }
  return { crear, K };
})();
