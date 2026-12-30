/* ====== DOÑA LANA EN THREE.JS ======
   Oveja Pelibuey (de pelo corto, sin cuernos) modelada por código: anatomía esculpida,
   pelo corto direccional, articulaciones reales, accesorios ajustados e interior visible. Mira hacia +X. */
const OVEJA = (() => {
  const V = (x, y, z=0) => new THREE.Vector3(x, y, z);
  const mez = (a, b, t) => a + (b-a)*t, lim = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const t = lim((x-a)/(b-a), 0, 1); return t*t*(3-2*t); };
  const rnd = (i, j=0) => { const s = Math.sin(i*127.1+j*311.7)*43758.5453; return s-Math.floor(s); };

  /* Superficie a partir de anillos [x, y, rArr, rAba, rLat, cuad?] o [x, y, rv, rl, cuad?] en XY */
  function loft(an, { seg=28, sub=6, color=null, def=null, uvU=3, uvV=2.4, uvSim=false }={}){
    const norm = r => r.length >= 6 ? r : [r[0], r[1], r[2], r[2], r[3], r[4] ?? 2];
    const R = an.map(norm);
    const cr = (p0,p1,p2,p3,t) => .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);
    const A = [];
    for(let i=0;i<R.length-1;i++) for(let s=0;s<sub;s++){ const t=s/sub, g=k=>R[lim(k,0,R.length-1)];
      A.push([0,1,2,3,4,5].map(c => { const v = cr(g(i-1)[c], g(i)[c], g(i+1)[c], g(i+2)[c], t); return c>=2&&c<=4 ? Math.max(.002, v) : (c===5 ? Math.max(1.2, v) : v); })); }
    A.push(R[R.length-1].slice());
    const P = [], C = [], T = [], I = [], n = A.length;
    let largo = 0;
    for(let i=0;i<n;i++){
      const a = A[Math.max(0,i-1)], b = A[Math.min(n-1,i+1)]; let tx = b[0]-a[0], ty = b[1]-a[1]; const L = Math.hypot(tx,ty)||1; tx/=L; ty/=L;
      if(i) largo += Math.hypot(A[i][0]-A[i-1][0], A[i][1]-A[i-1][1]);
      const nx = -ty, ny = tx, [x,y,rU,rD,rL,q] = A[i];
      for(let j=0;j<=seg;j++){
        const th = j/seg*Math.PI*2, co = Math.cos(th), si = Math.sin(th), e = 2/(q||2);
        const rv = rD + (rU - rD)*(.5 + .5*co);
        const cv = Math.sign(co)*Math.pow(Math.abs(co), e)*rv, cl = Math.sign(si)*Math.pow(Math.abs(si), e)*rL;
        const p = V(x+nx*cv, y+ny*cv, cl); if(def) def(p, i/(n-1), th);
        const uT = uvSim ? (1 - Math.abs(j/seg*2 - 1)) * uvU * .5 : j/seg*uvU;
        P.push(p.x, p.y, p.z); T.push(uT, largo*uvV);
        if(color){ const c = color(p, i/(n-1), th); C.push(c.r, c.g, c.b); }
      }
    }
    for(let i=0;i<n-1;i++) for(let j=0;j<seg;j++){ const a=i*(seg+1)+j, b=a+seg+1; I.push(a,a+1,b, b,a+1,b+1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P,3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T,2));
    if(color) g.setAttribute("color", new THREE.Float32BufferAttribute(C,3));
    g.setIndex(I); g.computeVertexNormals();
    const N = g.attributes.normal; for(let i=0;i<n;i++){ const a=i*(seg+1), b=a+seg, v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize(); N.setXYZ(a,v.x,v.y,v.z); N.setXYZ(b,v.x,v.y,v.z); }
    return g;
  }

  const lienzo = (w, h, f) => { const c = document.createElement("canvas"); c.width=w; c.height=h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t; };
  const K = h => new THREE.Color(h).convertSRGBToLinear();
  const CANELA = K("#8f5631"), OSCURO = K("#4d200d"), CLARO = K("#d8ad80"), CREMA = K("#ead9c4"), ROSA = K("#c48178"), CASCO = K("#2c2019");

  function crear({ movil=false }={}){
    const raiz = new THREE.Group(), cuerpo = new THREE.Group(); raiz.add(cuerpo);
    const sz = movil ? 512 : 1024;

    /* ---- Texturas de pelo corto fino, mate y peinado hacia atrás y abajo ---- */
    const trazoEnv = (x, w, h, x0, y0, dx, dy) => {
      for(let ox=-1;ox<=1;ox++) for(let oy=-1;oy<=1;oy++){
        const ax=x0+ox*w, ay=y0+oy*h;
        if(ax+Math.max(0,dx)<-48||ax+Math.min(0,dx)>w+48||ay+Math.max(0,dy)<-48||ay+Math.min(0,dy)>h+48) continue;
        x.beginPath(); x.moveTo(ax,ay); x.lineTo(ax+dx,ay+dy); x.stroke();
      }
    };
    const angBase = .32; // +x (abajo en flanco) y +y (atrás hacia la cola)
    const texPelo = lienzo(sz, sz, (x,w,h)=>{
      const sc = w/1024;
      x.fillStyle="#efe6dc"; x.fillRect(0,0,w,h);
      const nM = movil ? 7500 : 25000;
      x.lineCap="butt";
      // mechones suaves de subpelo marcando la dirección del peinado
      for(let i=0;i<nM*.16;i++){
        const a=rnd(i,10)*w, b=rnd(i,11)*h, l=(36+rnd(i,12)*42)*sc;
        const ang=angBase+(rnd(i,13)-.5)*.11+Math.sin(b/h*6.283+a/w*6.283)*.06;
        const cl=rnd(i,14)>.52;
        x.strokeStyle = cl ? `rgba(255,244,228,${.11+rnd(i,15)*.10})` : `rgba(108,58,28,${.11+rnd(i,15)*.10})`;
        x.lineWidth=(3.0+rnd(i,16)*2.8)*sc;
        trazoEnv(x,w,h,a,b,Math.sin(ang)*l,Math.cos(ang)*l);
      }
      // miles de pelos finos cortos y alargados peinados en paralelo
      for(let i=0;i<nM;i++){
        const a=rnd(i)*w, b=rnd(i,1)*h, l=(18+rnd(i,2)*28)*sc;
        const ang=angBase+(rnd(i,3)-.5)*.14+Math.sin(b/h*6.283+a/w*6.283)*.07;
        const r4=rnd(i,4);
        x.strokeStyle = r4>.56 ? `rgba(255,242,224,${.24+rnd(i,5)*.22})`
          : r4>.24 ? `rgba(98,52,24,${.24+rnd(i,5)*.22})`
          : `rgba(176,114,70,${.20+rnd(i,5)*.16})`;
        x.lineWidth=(.80+rnd(i,6)*.90)*sc;
        trazoEnv(x,w,h,a,b,Math.sin(ang)*l,Math.cos(ang)*l);
      }
    });
    texPelo.encoding = THREE.sRGBEncoding;

    const texPeloB = lienzo(sz, sz, (x,w,h)=>{
      const sc = w/1024;
      x.fillStyle="#808080"; x.fillRect(0,0,w,h);
      const nM = movil ? 5500 : 19000; x.lineCap="butt";
      for(let i=0;i<nM;i++){
        const a=rnd(i)*w, b=rnd(i,1)*h, l=(20+rnd(i,2)*30)*sc;
        const ang=angBase+(rnd(i,3)-.5)*.13+Math.sin(b/h*6.283+a/w*6.283)*.07;
        const g = rnd(i,4)>.50 ? 148+(rnd(i,5)*28|0) : 90+(rnd(i,5)*26|0);
        x.strokeStyle=`rgba(${g},${g},${g},.32)`; x.lineWidth=(.80+rnd(i,6)*.80)*sc;
        trazoEnv(x,w,h,a,b,Math.sin(ang)*l,Math.cos(ang)*l);
      }
    });

    const texPeloR = lienzo(256, 256, (x,w,h)=>{
      x.fillStyle="#f4f4f4"; x.fillRect(0,0,w,h); x.lineCap="butt";
      for(let i=0;i<2600;i++){
        const a=rnd(i,20)*w, b=rnd(i,21)*h, l=9+rnd(i,22)*13, g=232+(rnd(i,23)*23|0);
        const ang=angBase+(rnd(i,24)-.5)*.14;
        x.strokeStyle=`rgba(${g},${g},${g},.35)`; x.lineWidth=.85;
        trazoEnv(x,w,h,a,b,Math.sin(ang)*l,Math.cos(ang)*l);
      }
    });

    const mPelo = new THREE.MeshStandardMaterial({ vertexColors:true, map:texPelo, bumpMap:texPeloB, bumpScale:.0034, roughnessMap:texPeloR, roughness:.96, metalness:0 });
    const uD = { value:0 };
    mPelo.onBeforeCompile = s => {
      s.uniforms.uD = uD;
      s.fragmentShader = "uniform float uD;\n" + s.fragmentShader.replace("#include <tonemapping_fragment>",
        "vec3 nV = normalize(vNormal); float ndv = clamp(abs(dot(nV, normalize(vViewPosition))), 0.0, 1.0);" +
        "float bor = pow(1.0 - ndv, 1.5); float ter = pow(1.0 - ndv, 3.2) * (0.42 + 0.58 * clamp(nV.y * 0.5 + 0.5, 0.0, 1.0));" +
        "gl_FragColor.rgb += vec3(0.064, 0.036, 0.018) * ter * (1.0 - uD);" +
        "gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.62,.90,1.0), uD*.92);" +
        "gl_FragColor.a = mix(1.0, .13+.87*bor, uD);\n#include <tonemapping_fragment>");
    };
    const mPeloCara = mPelo.clone();
    mPeloCara.bumpScale = .0018;
    mPeloCara.onBeforeCompile = mPelo.onBeforeCompile;
    mPeloCara.customProgramCacheKey = () => "peloCara";

    const peluda = (geo, padre, cara=false) => {
      const m = new THREE.Mesh(geo, cara ? mPeloCara : mPelo);
      m.castShadow = true; m.receiveShadow = false; padre.add(m); return m;
    };
    const mate = (c, r=.7, extra={}) => new THREE.MeshStandardMaterial({ color:K(c), roughness:r, ...extra });

    /* Manto unificado en coordenadas del cuerpo: canela rojizo, lomo más oscuro, vientre más claro */
    const mantoCuerpo = (x, y, z) => {
      const c = CANELA.clone();
      c.lerp(OSCURO, .48*suave(1.13, 1.43, y));
      c.lerp(OSCURO, .18*suave(-.05, -.76, x)*suave(1.00, 1.30, y));
      c.lerp(CLARO, .72*suave(.98, .69, y));
      c.lerp(CREMA, .28*suave(.84, .66, y)*suave(.25, .0, Math.abs(z)));
      c.lerp(CLARO, .18*suave(.44, .72, x)*suave(1.22, .85, y));
      const v = .5 + .5*Math.sin(x*4.4 + Math.sin(y*5.6)*.9 + z*3.8);
      c.multiplyScalar(.945 + .095*v);
      return c;
    };

    /* ---- Tronco: cruz, paleta, costillar, ijar, grupa y vientre ---- */
    const gTronco = loft([
      [-.88, 1.21, .015, .015, .015, 2],
      [-.83, 1.22, .088, .138, .118, 2],
      [-.72, 1.18, .208, .248, .222, 2.05],
      [-.54, 1.12, .284, .318, .284, 2.08],
      [-.32, 1.07, .300, .354, .292, 2.00],
      [-.05, 1.03, .330, .372, .332, 1.98],
      [ .20, 1.04, .338, .352, .312, 2.00],
      [ .43, 1.08, .336, .332, .280, 2.04],
      [ .59, 1.13, .276, .302, .234, 2.02], // subida suave de la cruz hacia la base del cuello
      [ .70, 1.16, .162, .206, .158, 2.00],
      [ .76, 1.17, .018, .018, .018, 2]
    ], { seg:48, sub:6, uvU:4.6, uvV:3.2, uvSim:true, color:p => mantoCuerpo(p.x, p.y, p.z),
      def:(p, u, th) => {
        const z = Math.sign(p.z), az = Math.abs(p.z), co = Math.cos(th);
        const bol = (x,y,rx,ry,k) => { const q=((p.x-x)/rx)**2+((p.y-y)/ry)**2; if(q<1){ const w=(1-q)*(1-q); p.z += z*k*w*Math.min(1,az*9); } };
        const bar = suave(.15, .75, u)*suave(1.0, .70, u);
        p.z *= 1 - .075*Math.max(0, co)*bar + .060*Math.exp(-(((co+.30)/.42)**2))*bar;
        if(p.z < 0) p.z -= .015*Math.exp(-(((p.x+.14)/.34)**2))*Math.exp(-(((p.y-.95)/.26)**2));
        // paleta (escápula) y hombro musculoso
        bol(.44, 1.03, .24, .30, .052);
        bol(.39, 1.25, .19, .16, .022);
        // cadera y grupa musculosa
        bol(-.58, 1.04, .28, .30, .054);
        bol(-.50, 1.26, .16, .12, .020);
        // ijar cóncavo delante de la cadera
        bol(-.33, 1.19, .16, .17, -.042);
        // pliegue de la babilla conectando vientre y muslo
        bol(-.34, .82, .16, .12, .026);
        // cruz definida, ensilladura natural del lomo y leve surco espinal
        if(co > .30){
          const dEsp = Math.exp(-((az/.062)**2));
          p.y += .028*Math.exp(-(((p.x-.44)/.17)**2))*suave(.30,.85,co);
          p.y -= .018*Math.exp(-(((p.x-.08)/.26)**2))*suave(.30,.85,co);
          p.y -= .009*dEsp*suave(-.55,-.30,p.x)*suave(.32,.10,p.x);
        }
      }
    });
    const tronco = peluda(gTronco, cuerpo);

    /* ---- Cuello fundido continuamente con cruz, paleta y pecho ---- */
    const cuX = .54, cuY = 1.15;
    const cuello = new THREE.Group(); cuello.position.set(cuX, cuY, 0); cuerpo.add(cuello);
    peluda(loft([
      [-.17, -.09, .028, .028, .028, 2],
      [-.10, -.04, .275, .258, .225, 2.02], // nace ancho dentro de la cruz/pecho sin escalón
      [ .02,  .05, .246, .246, .198, 2.02],
      [ .12,  .18, .188, .196, .156, 2.00],
      [ .20,  .33, .154, .158, .132, 2.00],
      [ .26,  .46, .134, .136, .118, 2.00],
      [ .305, .55, .112, .112, .104, 2.00],
      [ .325, .60, .018, .018, .018, 2]
    ], { seg:36, sub:6, uvU:3.2, uvV:3.0, uvSim:true,
      color:p => {
        const c = mantoCuerpo(p.x + cuX, p.y + cuY, p.z);
        c.lerp(CLARO, .15*suave(.0, .24, p.x - p.y*.38)*suave(.0, .48, p.y));
        // oclusión ambiental muy suave bajo la pañoleta
        const dPan = Math.hypot((p.x-.15)*1.2, (p.y-.23)*1.6);
        c.multiplyScalar(1 - .14*suave(.14, .03, dPan));
        return c;
      },
      def:(p, u, th) => {
        const co = Math.cos(th);
        if(co > .25) p.z *= 1 - .10*(co-.25);
        if(co < -.35) p.z *= 1 - .06*(-co-.35);
      }
    }), cuello);

    /* ---- Cabeza Pelibuey: cuña armónica, perfil nasal convexo, mejillas, mandíbula continua, ollares en coma y labio partido ---- */
    const cabeza = new THREE.Group(); cabeza.position.set(.30, .55, 0); cabeza.scale.setScalar(1.08); cuello.add(cabeza);
    const colCara = p => {
      const c = CANELA.clone();
      c.lerp(OSCURO, .24*suave(.11, .21, p.y)*suave(.22, -.05, p.x));
      c.lerp(CLARO, .28*suave(-.02, -.15, p.y));
      // halo claro suave alrededor de la órbita ocular
      const dOjo = Math.hypot(p.x-.136, p.y-.044, Math.abs(p.z)-.126);
      c.lerp(CLARO, .42*suave(.105, .040, dOjo));
      // transición muy gradual canela -> arena -> crema en puente nasal y hocico
      const puente = suave(.06, .32, p.x)*suave(.105, .016, Math.abs(p.z))*suave(-.13, .05, p.y + p.x*.30);
      c.lerp(CREMA, puente*.54);
      const hoc1 = suave(.18, .38, p.x - (p.y + .08)*.28);
      c.lerp(CLARO, hoc1*.46);
      c.lerp(CREMA, suave(.26, .42, p.x - (p.y + .08)*.24)*.82);
      // punta del hocico rosado suave + surco del labio partido delicado
      const punta = suave(.382, .448, p.x)*suave(-.195, -.080, p.y);
      c.lerp(ROSA, punta*.70);
      const surco = suave(.014, .002, Math.abs(p.z))*suave(.402, .448, p.x)*suave(-.098, -.152, p.y);
      c.lerp(K("#8a4e48"), surco*.48);
      // leve sombra en la comisura labial
      const comis = suave(.022, .0, Math.abs(p.y + .142))*suave(.25, .41, p.x)*suave(.075, .035, Math.abs(p.z));
      c.lerp(K("#7a4a3a"), comis*.26);
      return c;
    };

    const gCab = loft([
      [-.19,  .046, .002, .002, .002, 2],
      [-.15,  .050, .124, .118, .126, 2],
      [-.05,  .056, .158, .158, .154, 2.02],
      [ .06,  .044, .160, .168, .158, 2.05], // cráneo y masetero amplios que envuelven la mandíbula
      [ .15,  .018, .140, .154, .146, 2.05], // frente suave y mejillas llenas
      [ .235,-.014, .116, .118, .112, 2.04], // puente nasal convexo suave
      [ .315,-.048, .099, .092, .094, 2.06], // cuña armónica (menos afilada)
      [ .382,-.080, .083, .076, .084, 2.14], // zona de ollares redondeada y suave
      [ .426,-.102, .062, .058, .068, 2.22], // labio superior suave ovino
      [ .448,-.112, .032, .030, .040, 2.12],
      [ .456,-.115, .005, .005, .007, 2]
    ], { seg:44, sub:7, uvU:2.8, uvV:3.0, uvSim:true, color:colCara,
      def:(p, u, th) => {
        const az = Math.abs(p.z), co = Math.cos(th);
        // perfil nasal ligeramente convexo (puente romano ovino)
        if(co > .08){
          const arch = Math.sin(lim((p.x-.12)/.30, 0, 1)*Math.PI);
          p.y += .020*arch*suave(.08, .75, co)*suave(.105, .015, az);
          p.z *= 1 - .13*suave(.14, .35, p.x)*suave(.25, .85, co);
        }
        // leve stop entre frente y puente nasal
        if(co > .35) p.y -= .006*Math.exp(-(((p.x-.145)/.065)**2))*suave(.35,.85,co);

        [-1,1].forEach(sg => {
          // órbita ocular hundida + ceja supraorbital suave
          const dOrb = Math.hypot((p.x-.138)*1.15, (p.y-.045)*1.25, (p.z-sg*.128)*1.2);
          const qOrb = Math.max(0, 1 - dOrb/.082);
          p.z -= sg*qOrb*qOrb*.034;
          const dCej = Math.hypot((p.x-.124)*1.05, (p.y-.110)*1.45, (p.z-sg*.124)*1.15);
          const qCej = Math.max(0, 1 - dCej/.085);
          p.z += sg*qCej*qCej*.015; p.y += qCej*qCej*.008;
          // pómulo / mejilla definida + masetero atrás
          const dMej = Math.hypot((p.x-.23)*1.0, (p.y+.032)*1.2, (p.z-sg*.108)*1.2);
          const qMej = Math.max(0, 1 - dMej/.086);
          p.z -= sg*qMej*qMej*.013;
          const dMas = Math.hypot((p.x-.045)*.9, (p.y+.065)*1.0, (p.z-sg*.138)*1.1);
          const qMas = Math.max(0, 1 - dMas/.118);
          p.z += sg*qMas*qMas*.022;
          // ala nasal suave junto al ollar
          const dAla = Math.hypot((p.x-.398)*1.7, (p.y+.076)*1.7, (p.z-sg*.062)*1.7);
          const qAla = Math.max(0, 1 - dAla/.046);
          p.z += sg*qAla*qAla*.010; p.y += qAla*qAla*.005;
        });
        // labio superior partido (philtrum vertical nítido y suave)
        const dPh = suave(.018, .0, az)*suave(.385, .445, p.x)*suave(-.068, -.126, p.y);
        p.x -= dPh*.013;
        if(p.y < -.124 && p.x > .380){
          const escote = suave(.022, .0, az)*suave(.388, .445, p.x);
          p.y += escote*.007;
          const lob = Math.exp(-(((az-.026)/.020)**2))*suave(.382, .440, p.x)*suave(-.105, -.150, p.y);
          p.x += lob*.005;
        }
      }
    });
    peluda(gCab, cabeza, true);

    /* ---- Mandíbula inferior fundida limpiamente en la mejilla (sin corte horizontal) + boca y lengua ---- */
    const quijada = new THREE.Group(); quijada.position.set(.05, -.072, 0); cabeza.add(quijada);
    peluda(loft([
      [-.07, -.002, .016, .016, .022, 2],
      [ .02, -.008, .052, .048, .086, 2.05], // metida limpiamente dentro del masetero
      [ .13, -.026, .046, .042, .074, 2.06],
      [ .23, -.046, .038, .034, .062, 2.08],
      [ .31, -.064, .030, .026, .052, 2.10],
      [ .356,-.074, .023, .020, .042, 2.12], // mentón suave y redondo
      [ .380,-.077, .012, .012, .022, 2.00],
      [ .388,-.078, .004, .004, .006, 2]
    ], { seg:26, sub:5, uvU:1.8, uvV:2.0, color:p => {
      const c = CANELA.clone();
      c.lerp(CLARO, .34*suave(.00, .20, p.x));
      c.lerp(CREMA, .84*suave(.16, .33, p.x));
      c.lerp(ROSA, .40*suave(.32, .382, p.x)*suave(-.095, -.062, p.y));
      return c;
    } }), quijada, true);

    const boca = new THREE.Mesh(loft([[.12,-.096,.007,.007,.036],[.22,-.114,.010,.010,.046],[.32,-.130,.009,.009,.040],[.378,-.136,.004,.004,.020]],{seg:16,sub:4}), mate("#451518",.60)); cabeza.add(boca);
    const lengua = new THREE.Mesh(loft([[0,0,.008,.008,.024],[.085,.0,.012,.011,.033],[.17,-.010,.012,.011,.035],[.23,-.034,.010,.010,.027],[.26,-.060,.004,.004,.010]],{seg:16,sub:5}), mate("#d65d6e",.34)); lengua.position.set(.14,-.044,0); quijada.add(lengua);

    /* ---- Ollares en forma de coma proyectados sobre la superficie del hocico ---- */
    const proyCab = (pt, extra=.0015) => {
      const pos = gCab.attributes.position, nor = gCab.attributes.normal;
      let best = 0, bestD = 1e9;
      for(let i=0;i<pos.count;i++){
        const dx=pos.getX(i)-pt.x, dy=pos.getY(i)-pt.y, dz=pos.getZ(i)-pt.z, d=dx*dx+dy*dy+dz*dz;
        if(d<bestD){ bestD=d; best=i; }
      }
      return V(pos.getX(best)+nor.getX(best)*extra, pos.getY(best)+nor.getY(best)*extra, pos.getZ(best)+nor.getZ(best)*extra);
    };
    const mOllar = mate("#4a2020", .36);
    const mBordeOllar = mate("#c88a82", .72);
    [-1,1].forEach(s => {
      // curva fina en coma: extremo inferior-interno algo más ancho, cola fina hacia arriba-atrás
      const ptsC = [
        V(.443, -.097, s*.017),
        V(.436, -.091, s*.031),
        V(.423, -.081, s*.045),
        V(.407, -.074, s*.054)
      ].map((p, idx) => proyCab(p, idx===0 ? .0016 : .0011));
      const cComa = new THREE.CatmullRomCurve3(ptsC);
      const gComa = new THREE.TubeGeometry(cComa, 16, .0060, 10, false);
      const pos = gComa.attributes.position;
      for(let i=0;i<pos.count;i++){
        const ring = Math.floor(i/11), t = ring/16, cen = cComa.getPoint(t);
        const esc = mez(1.25, .24, Math.pow(t, .75));
        pos.setXYZ(i, cen.x+(pos.getX(i)-cen.x)*esc*.68, cen.y+(pos.getY(i)-cen.y)*esc*.95, cen.z+(pos.getZ(i)-cen.z)*esc*.65);
      }
      gComa.computeVertexNormals();
      cabeza.add(new THREE.Mesh(gComa, mOllar));
      // ala nasal delicada abrazando la coma por arriba
      const ptsA = [
        V(.443, -.087, s*.020),
        V(.433, -.080, s*.036),
        V(.416, -.070, s*.050)
      ].map(p => proyCab(p, .0012));
      cabeza.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 12, .0042, 8, false), mBordeOllar));
    });

    /* ---- Ojos realistas: pequeños, hundidos en órbita, iris ámbar oscuro, pupila horizontal, párpados del color del pelo ---- */
    const texOjo = lienzo(1024, 512, (x,w,h)=>{
      x.fillStyle="#b8a18b"; x.fillRect(0,0,w,h);
      const cx=w*.25, cy=h*.5, r=176;
      const bg = x.createRadialGradient(cx,cy,r*.78,cx,cy,r*1.55);
      bg.addColorStop(0,"#c7b49e"); bg.addColorStop(.55,"#9b826c"); bg.addColorStop(1,"#5b4232");
      x.fillStyle=bg; x.fillRect(0,0,w,h);
      const g = x.createRadialGradient(cx,cy,26,cx,cy,r);
      g.addColorStop(0,"#442108"); g.addColorStop(.32,"#9a5718"); g.addColorStop(.64,"#743d10"); g.addColorStop(.86,"#3c1b06"); g.addColorStop(1,"#180a03");
      x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r,0,Math.PI*2); x.fill();
      for(let i=0;i<150;i++){
        const a=i/150*Math.PI*2, rr1=42+rnd(i,30)*24, rr2=r-10-rnd(i,31)*18;
        x.strokeStyle = i%3 ? "rgba(210,136,52,.25)" : "rgba(32,12,2,.32)";
        x.lineWidth = 1.6 + rnd(i,32)*1.6;
        x.beginPath(); x.moveTo(cx+Math.cos(a)*rr1,cy+Math.sin(a)*rr1*.82); x.lineTo(cx+Math.cos(a)*rr2,cy+Math.sin(a)*rr2); x.stroke();
      }
      const brI = x.createRadialGradient(cx,cy+52,8,cx,cy+44,96);
      brI.addColorStop(0,"rgba(218,144,54,.32)"); brI.addColorStop(1,"rgba(218,144,54,0)");
      x.fillStyle=brI; x.beginPath(); x.arc(cx,cy,r-14,0,Math.PI*2); x.fill();
      // pupila horizontal ovina
      x.fillStyle="#090604"; x.beginPath();
      const rw=86, rh=31;
      x.moveTo(cx-rw+rh,cy-rh); x.arcTo(cx+rw,cy-rh,cx+rw,cy,rh); x.arcTo(cx+rw,cy+rh,cx,cy+rh,rh);
      x.arcTo(cx-rw,cy+rh,cx-rw,cy,rh); x.arcTo(cx-rw,cy-rh,cx,cy-rh,rh); x.fill();
    });
    texOjo.encoding = THREE.sRGBEncoding;

    const mOjo = new THREE.MeshStandardMaterial({ map:texOjo, roughness:.05, metalness:.04 });
    const mPar = new THREE.MeshStandardMaterial({ color:K("#9a5630"), map:texPelo, bumpMap:texPeloB, bumpScale:.0014, roughness:.94, side:THREE.DoubleSide });
    const mRimPar = mate("#2b170d", .72);
    const mMuc = mate("#a91d1f", .28);
    const ojos = [-1,1].map(s => {
      const g = new THREE.Group();
      g.position.set(.136, .045, s*.116);
      g.rotation.set(0, s>0 ? .56 : Math.PI-.56, 0);
      cabeza.add(g);
      const R = .048;
      const bola = new THREE.Mesh(new THREE.SphereGeometry(R, 30, 22), mOjo); g.add(bola);
      const br = new THREE.Mesh(new THREE.SphereGeometry(.0046, 10, 8), new THREE.MeshBasicMaterial({ color:0xfff9f0, transparent:true, opacity:.88 }));
      br.scale.set(1.15, .95, .3); br.position.set(-.010, .014, R*.97); g.add(br);
      const marco = new THREE.Mesh(new THREE.TorusGeometry(R*1.06, .010, 12, 28), mPar);
      marco.scale.set(1.18, .90, .62); marco.position.z = -.006; g.add(marco);
      const sup = new THREE.Mesh(new THREE.SphereGeometry(R*1.055, 26, 14, 0, Math.PI*2, 0, Math.PI/2), mPar); g.add(sup);
      const inf = new THREE.Mesh(new THREE.SphereGeometry(R*1.050, 26, 14, 0, Math.PI*2, Math.PI/2, Math.PI/2), mPar); g.add(inf);
      const bSup = new THREE.Mesh(new THREE.TorusGeometry(R*1.055, .0028, 6, 26, Math.PI*.92), mRimPar);
      bSup.rotation.x = Math.PI/2; bSup.rotation.z = Math.PI*.04; sup.add(bSup);
      const bInf = new THREE.Mesh(new THREE.TorusGeometry(R*1.050, .0022, 6, 26, Math.PI*.88), mRimPar);
      bInf.rotation.x = Math.PI/2; bInf.rotation.z = Math.PI*.06; inf.add(bInf);
      // conjuntiva inferior (mucosa FAMACHA visible en el borde interno del párpado inferior)
      const muc = new THREE.Mesh(new THREE.TorusGeometry(R*.97, .0074, 10, 24, Math.PI*.74), mMuc);
      muc.rotation.z = Math.PI + Math.PI*.13; muc.position.set(0, -.001, .006); g.add(muc);
      return { g, bola, sup, inf, muc };
    });

    /* ---- Orejas anchas, ahuecadas hacia adelante con interior rosado + arete amarillo ---- */
    const orejas = [-1,1].map(s => {
      const g = new THREE.Group(); g.position.set(-.072, .080, s*.118); cabeza.add(g);
      const geo = loft([
        [-.022,  .000, .015, .015, .022, 2],
        [ .032,  .004, .015, .012, .054, 2],
        [ .130,  .010, .011, .009, .108, 2.05],
        [ .235,  .004, .009, .008, .102, 2.05],
        [ .315, -.008, .007, .006, .062, 2],
        [ .358, -.018, .0035,.0035,.020, 2],
        [ .370, -.021, .002, .002, .004, 2]
      ], { seg:26, sub:5, uvU:1.6, uvV:1.8,
        color:(p, t, th) => {
          const c = CANELA.clone().lerp(OSCURO, .22*suave(.04, .34, p.x));
          if(Math.cos(th) < .05){
            const interior = suave(.022, .092, p.x)*suave(.35, .24, p.x)*suave(.108, .018, Math.abs(p.z))*suave(.05, -.35, Math.cos(th));
            c.lerp(K("#e29890"), .90*interior);
          }
          return c;
        },
        def:p => {
          p.y += p.z*p.z*2.3*suave(.0, .10, p.x);
          p.y -= Math.pow(Math.max(0, p.x-.12), 1.55)*.14;
        }
      });
      const m = new THREE.Mesh(geo, mPeloCara); m.castShadow = true; m.receiveShadow = false; g.add(m);
      g.rotation.order = "YXZ";
      if(s > 0){
        const sh = new THREE.Shape();
        sh.moveTo(-.034,-.058); sh.lineTo(.034,-.058); sh.lineTo(.034,.022); sh.lineTo(.013,.048); sh.lineTo(-.013,.048); sh.lineTo(-.034,.022); sh.closePath();
        const mAr = mate("#f2bc16", .42);
        const a = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.0065,bevelEnabled:true,bevelSize:.0028,bevelThickness:.0022,bevelSegments:2}), mAr);
        a.position.set(.215, -.044, .016); a.rotation.set(-.35, .15, 0); a.castShadow = true; g.add(a);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .018, 14), mAr);
        pin.position.set(.215, .004, .016); g.add(pin);
        g.userData.arete = a;
      }
      return g;
    });

    /* ---- Sombrero de paja natural apoyado en la coronilla ---- */
    const texPaja = lienzo(512, 256, (x,w,h)=>{
      x.fillStyle="#bc9b66"; x.fillRect(0,0,w,h);
      for(let j=0;j<h;j+=8) for(let i=0;i<w;i+=14){
        const o=(j/8)%2*7;
        const hue = 31 + rnd(i,j)*4.5, sat = 38 + rnd(i,j+9)*12, lig = 46 + rnd(i,j+3)*13;
        x.fillStyle=`hsl(${hue},${sat}%,${lig}%)`;
        x.fillRect(i+o,j,12.5,6.4);
        // finas hebras vegetales dentro de cada trenza
        x.fillStyle="rgba(255,236,204,.22)"; x.fillRect(i+o,j+1.1,12.2,1.2);
        x.fillStyle="rgba(102,62,24,.20)"; x.fillRect(i+o,j+3.7,12.2,1.1);
        x.fillStyle="rgba(72,42,16,.46)"; x.fillRect(i+o,j+6.2,14,1.8); x.fillRect(i+o+12.2,j,1.8,7);
      }
    });
    texPaja.encoding = THREE.sRGBEncoding; texPaja.repeat.set(4.5, 2.4);
    const mPaja = new THREE.MeshStandardMaterial({ map:texPaja, bumpMap:texPaja, bumpScale:.0055, roughness:.90, side:THREE.DoubleSide });
    const som = new THREE.Group(); som.position.set(-.042, .158, 0); som.rotation.z = .19; som.scale.set(.95, .92, .95); cabeza.add(som);
    const per = [[0,.210],[.068,.209],[.124,.194],[.158,.158],[.170,.100],[.180,.026],[.188,.004],[.224,-.005],[.282,-.012],[.342,-.015],[.380,-.009],[.386,-.002],[.378,.002],[.338,-.006],[.278,-.001]];
    const gSom = new THREE.LatheGeometry(new THREE.SplineCurve(per.map(p=>new THREE.Vector2(p[0],p[1]))).getPoints(56), 52);
    { const p=gSom.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i), r=Math.hypot(x,z); if(r>.19){ const a=Math.atan2(z,x); p.setY(i,p.getY(i)+(r-.19)*(.12*Math.cos(2*a+.2)*-1-.035)); } } gSom.computeVertexNormals(); }
    const ala = new THREE.Mesh(gSom, mPaja); ala.castShadow = true; ala.receiveShadow = false; som.add(ala);
    const cinta = new THREE.Mesh(new THREE.CylinderGeometry(.175,.188,.054,52,1,true), mate("#204628",.88,{side:THREE.DoubleSide})); cinta.position.y=.038; som.add(cinta);

    /* ---- Pañoleta roja ceñida al cuello con pliegues, nudo textil y puntas dobladas ---- */
    const texTela = lienzo(256, 256, (x,w,h)=>{
      x.fillStyle="#c82028"; x.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=4){ x.fillStyle="rgba(255,255,255,.04)"; x.fillRect(i,0,1,h); x.fillRect(0,i,w,1); }
      for(let i=0;i<240;i++){ x.strokeStyle=i%2?"rgba(70,5,8,.08)":"rgba(255,150,150,.06)"; x.lineWidth=1.5; x.beginPath(); x.moveTo(0,rnd(i)*h); x.lineTo(w,rnd(i)*h+(rnd(i,2)-.5)*28); x.stroke(); }
    });
    texTela.encoding = THREE.sRGBEncoding; texTela.repeat.set(3, 2);
    const mRojo = new THREE.MeshStandardMaterial({ color:K("#b81b22"), map:texTela, bumpMap:texTela, bumpScale:.0032, vertexColors:true, roughness:.85, side:THREE.DoubleSide });
    const pan = new THREE.Group(); pan.position.set(.148, .240, 0); pan.rotation.z = -1.04; cuello.add(pan);
    { const P=[], C=[], T=[], I=[], n=72, m=16;
      for(let i=0;i<=n;i++){
        const a=i/n*Math.PI*2;
        for(let j=0;j<=m;j++){
          const b=j/m*Math.PI*2;
          const pl = Math.sin(b*3 + Math.sin(a*2)*.9)*.0085 + Math.sin(a*7 + b*2)*.0045 + Math.sin(a*13 - b)*.0022;
          const rr = .033 + pl;
          const rx = .182 + Math.cos(b)*rr, rz = .150 + Math.cos(b)*rr;
          const cx = rx*Math.cos(a), cz = rz*Math.sin(a);
          const y = Math.sin(b)*(.056 + Math.sin(a*3)*.007) + Math.sin(a*5 + b*2)*.005;
          P.push(cx, y, cz); T.push(i/n*4, j/m*2);
          const ao = lim(.84 + pl*19, .60, 1.05); C.push(ao, ao*.95, ao*.95);
        }
      }
      for(let i=0;i<n;i++) for(let j=0;j<m;j++){ const a=i*(m+1)+j, b=a+m+1; I.push(a,b,a+1, b,b+1,a+1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P,3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C,3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T,2));
      g.setIndex(I); g.computeVertexNormals();
      const k = new THREE.Mesh(g, mRojo); k.rotation.z = .16; k.castShadow = true; k.receiveShadow = false; pan.add(k);
    }
    const pico = new THREE.Group(); pico.position.set(.175, .210, 0); cuello.add(pico);
    { const gN = new THREE.TorusGeometry(.032, .019, 12, 24), p = gN.attributes.position, C = [];
      for(let i=0;i<p.count;i++){
        let x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const pl = Math.sin(y*80 + x*60)*.004;
        p.setXYZ(i, x*.95 + pl, y*.78, z*.65 + pl);
        const ao = lim(.84 + pl*26, .62, 1.04); C.push(ao, ao*.94, ao*.94);
      }
      gN.setAttribute("color", new THREE.Float32BufferAttribute(C,3)); gN.computeVertexNormals();
      const nudo = new THREE.Mesh(gN, mRojo); nudo.position.set(.145, -.056, 0); nudo.rotation.set(.2, Math.PI/2, .12); nudo.castShadow = true; pico.add(nudo);
    }
    [-1, 1].forEach(s => {
      const P=[], C=[], T=[], I=[], nu=16, nv=14;
      for(let j=0;j<=nv;j++){
        const v=j/nv, ancho=(.026 + Math.sin(v*Math.PI)*.046)*(1 - v*.56);
        for(let i=0;i<=nu;i++){
          const u=i/nu*2-1;
          const pl = Math.sin(u*4.6 + v*2.6)*.011*(.35 + .65*Math.sin(v*Math.PI));
          const x = .144 + v*.028 - v*v*.042 + Math.abs(u)*.012 + pl;
          const y = -.062 - v*(s>0 ? .240 : .210) - Math.abs(u)*.012;
          const z = s*(.016 + v*.072) + u*ancho;
          P.push(x, y, z); T.push(i/nu, j/nv*1.5);
          const ao = lim(.86 + pl*24 - (1-v)*.10, .60, 1.06); C.push(ao, ao*.94, ao*.94);
        }
      }
      for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){ const a=j*(nu+1)+i, b=a+nu+1; I.push(a,a+1,b, b,a+1,b+1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P,3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C,3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T,2));
      g.setIndex(I); g.computeVertexNormals();
      const k = new THREE.Mesh(g, mRojo); k.castShadow = true; k.receiveShadow = false; pico.add(k);
    });
    { const P=[], C=[], T=[], I=[], n=20, m=10;
      for(let j=0;j<=m;j++){ const t=j/m; for(let i=0;i<=n;i++){
        const s=i/n*2-1, an=s*(1-t)*1.16, r=1.00+t*.05;
        const pl = Math.sin(s*8.5 + t*3.5)*.008*(1-t*.4);
        P.push(Math.cos(an)*.160*r - .015 + pl, -.01 - t*.18 - Math.cos(an)*.048*(1-t), Math.sin(an)*.146*r);
        T.push(i/n*2, t*1.5);
        const ao = lim(.84 + pl*24, .64, 1.04); C.push(ao, ao*.94, ao*.94);
      } }
      for(let j=0;j<m;j++) for(let i=0;i<n;i++){ const a=j*(n+1)+i, b=a+n+1; I.push(a,a+1,b, b,a+1,b+1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P,3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C,3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T,2));
      g.setIndex(I); g.computeVertexNormals();
      const k = new THREE.Mesh(g, mRojo); k.castShadow = true; pico.add(k);
    }

    /* ---- Papada (edema submandibular) ---- */
    const gPap = new THREE.SphereGeometry(.104, 28, 20);
    { const p=gPap.attributes.position, C=[]; for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i); p.setXYZ(i, x*1.22, y*.92 - Math.max(0,-y)*.18, z*.92); const c=CANELA.clone().lerp(CLARO,.38*suave(.04,-.08,y)); C.push(c.r,c.g,c.b); } gPap.setAttribute("color", new THREE.Float32BufferAttribute(C,3)); gPap.computeVertexNormals(); }
    const papada = new THREE.Mesh(gPap, mPeloCara); papada.position.set(.095, -.155, 0); papada.castShadow = true; papada.visible = false; cabeza.add(papada);

    /* ---- Patas anatómicas: separadas al ancho del pecho, rodilla suave, cañas más oscuras y pezuña hendida ---- */
    const mCasco = mate("#2b1f18", .40);
    const colPata = (x0, z0, yOff) => p => {
      const yW = p.y + yOff;
      const ladoInt = Math.sign(z0) * p.z < 0 ? 1 : 0;
      const c = CANELA.clone();
      // arriba se funde con el manto exacto del tronco/cadera/paleta
      const cC = mantoCuerpo(x0 + p.x, Math.max(.82, yW), z0 + p.z);
      c.lerp(cC, suave(.76, 1.02, yW));
      // parte interna de la pata un poco más clara, caña y cuartilla más oscuras como en la foto
      if(ladoInt) c.lerp(CLARO, .26*suave(.45, .85, yW));
      c.lerp(OSCURO, .48*suave(.62, .12, yW));
      return c;
    };
    const patas = [[.46,.198,1,0],[.46,-.198,1,.5],[-.57,.175,0,.75],[-.57,-.175,0,.25]].map(([x,z,del,fase]) => {
      const cad = new THREE.Group(); cad.position.set(x, .90, z); cuerpo.add(cad);
      const sg = Math.sign(z);
      const sup = del ? loft([
        [ .00,  .23, .018, .018, .018, 2],
        [-.010, .15, .086, .104, .062, 2.02],
        [-.012, .04, .086, .114, .068, 2.02],
        [-.018,-.07, .072, .106, .065, 2.02], // codo suave integrado al pecho sin escalón
        [ .000,-.18, .066, .072, .058, 2.02], // antebrazo
        [ .010,-.30, .048, .050, .044, 2.00], // antebrazo bajo
        [ .014,-.385,.042, .042, .039, 2.02], // rodilla suave sin anillo marcado
        [ .014,-.412,.038, .038, .035, 2.00], // cruza suavemente el pivote
        [ .014,-.436,.024, .024, .022, 2]
      ], { seg:24, sub:5, uvU:1.8, uvV:-2.8, color:colPata(x, z, .90),
        def:p => { p.z -= sg * .042 * suave(-.14, .14, p.y); } })
      : loft([
        [ .04,  .21, .024, .024, .024, 2],
        [ .04,  .14, .174, .178, .096, 2.02], // muslo superior integrado
        [ .042, .02, .186, .192, .112, 2.04], // muslo musculoso y babilla
        [-.006,-.12, .124, .142, .086, 2.02], // pierna
        [-.064,-.25, .068, .086, .056, 2.05], // tendón de Aquiles
        [-.104,-.385,.048, .072, .045, 2.14], // corvejón anguloso
        [-.098,-.43, .026, .026, .026, 2]
      ], { seg:24, sub:5, uvU:1.8, uvV:-2.8, color:colPata(x, z, .90) });
      peluda(sup, cad);

      const rx = del ? .014 : -.098;
      const rod = new THREE.Group(); rod.position.set(rx, -.40, 0); cad.add(rod);
      const inf = del ? loft([
        [ .000,  .034, .022, .022, .020, 2],
        [ .001,  .012, .038, .037, .035, 2.00], // entra suave dentro de sup
        [ .001, -.008, .040, .039, .036, 2.02], // mismo radio y tangente que rodilla
        [ .000, -.075, .034, .035, .030, 2.02], // caña fina
        [ .000, -.220, .032, .034, .028, 2.02],
        [ .004, -.305, .040, .043, .035, 2.06], // menudillo
        [ .019, -.355, .032, .033, .029, 2.04], // cuartilla inclinada
        [ .033, -.398, .036, .035, .033, 2.06], // corona
        [ .035, -.412, .016, .016, .016, 2]
      ], { seg:22, sub:5, uvU:1.4, uvV:-2.8, color:colPata(x+rx, z, .50) })
      : loft([
        [ .000,  .034, .025, .025, .025, 2],
        [-.002,  .002, .047, .058, .042, 2.12], // corvejón
        [ .004, -.080, .037, .041, .031, 2.02], // caña trasera fina
        [ .018, -.225, .034, .037, .029, 2.02],
        [ .024, -.310, .041, .044, .036, 2.08], // menudillo
        [ .039, -.358, .032, .033, .029, 2.04], // cuartilla inclinada
        [ .053, -.398, .036, .035, .033, 2.06], // corona
        [ .055, -.412, .016, .016, .016, 2]
      ], { seg:22, sub:5, uvU:1.4, uvV:-2.8, color:colPata(x+rx, z, .50) });
      peluda(inf, rod);

      [-1, 1].forEach(q => {
        const esp = new THREE.Mesh(new THREE.ConeGeometry(.008, .023, 8), mCasco);
        esp.position.set((del ? -.026 : -.006), -.315, q*.019); esp.rotation.z = -.42; rod.add(esp);
      });

      const mano = new THREE.Group(); mano.position.set(del ? .033 : .053, -.40, 0); rod.add(mano);
      [-1, 1].forEach(q => {
        const gC = loft([
          [ .000,  .012, .030, .028, .016, 2.1],
          [ .010, -.026, .036, .032, .018, 2.2],
          [ .023, -.072, .045, .036, .020, 2.3],
          [ .026, -.094, .046, .035, .019, 2.4],
          [ .025, -.100, .005, .005, .004, 2]
        ], { seg:16, sub:3, def:p => { if(Math.sign(p.z) === -q) p.z *= .42; } });
        const c = new THREE.Mesh(gC, mCasco); c.position.z = q*.0185; c.castShadow = true; mano.add(c);
      });
      return { cad, rod, mano, del, fase, lado:Math.sign(z), z };
    });

    /* ---- Cola larga y delgada que cuelga ---- */
    const cola = new THREE.Group(); cola.position.set(-.83, 1.22, 0); cuerpo.add(cola);
    peluda(loft([
      [ .032,  .022, .030, .030, .030, 2],
      [-.010, -.018, .040, .042, .042, 2],
      [-.038, -.125, .030, .031, .032, 2],
      [-.044, -.255, .023, .024, .025, 2],
      [-.038, -.385, .017, .018, .018, 2],
      [-.030, -.475, .010, .011, .011, 2],
      [-.027, -.505, .003, .003, .003, 2]
    ], { seg:16, sub:5, uvU:1.2, uvV:-2.4, color:p => mantoCuerpo(-.83+p.x, Math.max(.82, 1.22+p.y), p.z).lerp(OSCURO, .28*suave(-.15, -.48, p.y)) }), cola);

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
    const vaso = new THREE.CatmullRomCurve3([V(.40,1.0,.02),V(.30,1.16,.05),V(-.05,1.22,.06),V(-.45,1.20,.08),V(-.70,1.05,.05),V(-.50,.80,.10),V(-.10,.72,.16),V(.22,.76,.12),V(.55,.95,.04),V(.75,1.34,.0),V(.88,1.66,.02),V(.82,1.54,.05),V(.61,1.16,.05)], true);
    dentro.add(new THREE.Mesh(new THREE.TubeGeometry(vaso,160,.021,10,true), new THREE.MeshStandardMaterial({ color:K("#ff8d8d"), transparent:true, opacity:.32, roughness:.2, depthWrite:false })));
    const NG = 150, globulos = new THREE.InstancedMesh(new THREE.SphereGeometry(.0165,10,8), vis("#e0202c",1,.45), NG); dentro.add(globulos); const mt = new THREE.Matrix4(), qt = new THREE.Quaternion();

    const E = { t:0, fResp:0, fCor:0, fPaso:0, x:0, xm:0, rumbo:0, giro:0, vel:0, salto:0, vsalto:0, echada:0, jadeo:0, caida:0, alegre:0, bebe:0, bebeM:0, parp:2, pcierre:0, mx:0, my:0, cx:0, cy:0, dentro:0, palpa:0, orejaT:1, oreja:0, sq:0,
                fc:80, fr:25, h:0, d:.1, hto:30 };
    const setSalud = c => { E.fc=c.fc; E.fr=c.fr; E.h=c.h; E.d=c.d; E.hto=c.hto; };

    function actualizar(dt, manual=0){
      E.t += dt; const t = E.t, ap = (k, v, r=4) => { E[k] += (v-E[k])*(1-Math.exp(-dt*r)); };
      ap("jadeo", E.h > .6 ? 1 : 0, 2.2); ap("caida", lim(E.d*.95 + E.h*.16, 0, .85), 1.6); ap("echada", E.quiereEchada ? 1 : 0, 1.7); ap("dentro", E.quiereDentro ? 1 : 0, 5);
      ap("bebeM", E.bebe > 0 ? 1 : 0, 3.6); if(E.bebe > 0) E.bebe -= dt; ap("palpa", E.quierePalpa ? 1 : 0, 6); ap("cx", E.mx, 5); ap("cy", E.my, 5); ap("alegre", E.quiereAlegre ? 1 : 0, 3);
      E.fResp += dt*E.fr/60*Math.PI*2; const res = Math.sin(E.fResp), prof = .010 + E.jadeo*.014;
      tronco.scale.set(1, 1+res*prof*.7, 1+res*prof*1.7);
      const energia = Math.max(.38, 1-.45*E.d-.22*Math.min(1,E.h)); const dx = E.xm-E.x; const quiere = Math.abs(dx) > .02 ? Math.sign(dx) : 0;
      ap("vel", quiere*Math.min(1,Math.abs(dx)*2.2)*.95*energia, 5); E.x += E.vel*dt; const v = Math.abs(E.vel);
      const rum = quiere ? (quiere > 0 ? .28 : Math.PI-.28) : (Math.cos(E.rumbo) >= 0 ? E.repR ?? .42 : Math.PI-.42); ap("rumbo", rum, 4.2);
      E.fPaso += dt*(1.1+v*5.6)*(v>.03?1:0); const zanc = Math.min(1,v/.55)*.50*(1-E.echada);
      if(E.salto > 0 || E.vsalto !== 0){ E.vsalto -= 9.2*dt; E.salto += E.vsalto*dt; if(E.salto <= 0){ E.salto=0; if(E.vsalto<-1) E.sq=.10; E.vsalto=0; } }
      ap("sq", 0, 7);
      if(E.quiereAlegre && E.salto===0 && E.vsalto===0 && E.echada<.1 && Math.sin(t*2.1)>.985) E.vsalto = 2.5*energia;
      const ec = E.echada, bob = Math.abs(Math.sin(E.fPaso*Math.PI*2))*.018*zanc*2;
      raiz.position.set(E.x, 0, 0); raiz.rotation.y = -E.rumbo + E.giro + manual;
      cuerpo.position.y = E.salto - ec*.555 + bob - E.sq*.35; cuerpo.rotation.z = E.vsalto*.045 + ec*.03; cuerpo.rotation.x = Math.sin(t*.9)*.006 + ec*.10; cuerpo.scale.set(1+E.sq*.5,1-E.sq,1+E.sq*.5);
      patas.forEach(p=>{ const f=((E.fPaso+p.fase)%1), s=Math.sin(f*Math.PI*2), alza=Math.max(0,Math.cos(f*Math.PI*2));
        let a=s*zanc, b=p.del ? -alza*zanc*1.5 : alza*zanc*-.7+zanc*.1, c=0; const aire=Math.min(1,E.salto*3.2); a+=aire*(p.del?.75:-.55); b+=aire*(p.del?-1.25:-.15);
        const A=p.del?1.30:1.10, B=p.del?-2.62:-1.55+1.84; a=mez(a,A,ec); b=mez(b,B,ec); c=mez(-(a+b)*.35,p.del?-.1:.2,ec);
        p.cad.rotation.z=a; p.rod.rotation.z=b; p.mano.rotation.z=c; p.cad.rotation.x=ec*p.lado*(p.del?-.10:-.26); p.cad.position.y=.90+ec*(p.del?-.02:-.01); p.cad.position.z=p.z+ec*p.lado*.02; });
      const cae=E.caida, beb=E.bebeM, mir=1-beb*.9, lado=Math.cos(raiz.rotation.y)>=0?1:-1;
      cuello.rotation.z = -cae*.62 - beb*1.62 + Math.sin(t*.8)*.016 + Math.sin(E.fPaso*Math.PI*4)*.035*zanc*2 + E.cy*.10*mir + ec*.12 + E.salto*.25;
      cabeza.rotation.z = cae*.20 + beb*.72 + E.cy*.30*mir + Math.sin(t*.63+1)*.02 + E.jadeo*(.12+res*.022) + (beb>.6?Math.sin(t*9)*.035:0) + E.palpa*.16;
      E.lad = E.lad === undefined ? lado : E.lad + (lado-E.lad)*(1-Math.exp(-dt*5)); const gy = -E.lad*(.52+.80*lim(E.cx,-1,1))*mir;
      cuello.rotation.y = gy*.44; cabeza.rotation.y = gy*.56 + Math.sin(t*.37)*.04; cabeza.rotation.x = gy*.08 + Math.sin(t*.5)*.015;
      quijada.rotation.z = .035 - (E.jadeo*(.28+.08*res) + (beb>.6?Math.max(0,Math.sin(t*9))*.10:0) + E.alegre*.07);
      lengua.visible = E.jadeo>.15; lengua.scale.set(.55+.5*E.jadeo,1,1);
      ojos.forEach(o=>{ o.bola.rotation.y = -Math.sign(o.g.position.z)*lim(E.cx,-1,1)*.18; o.bola.rotation.x = -E.cy*.10; });
      E.parp -= dt; if(E.parp<0){ E.pcierre=1; E.parp=2.2+Math.random()*3.4; } E.pcierre=Math.max(0,E.pcierre-dt*6.5); const cie=Math.sin(E.pcierre*Math.PI);
      const caido = lim(E.d*.95+E.h*.10-.20,0,.55);
      ojos.forEach(o=>{ o.sup.rotation.x = mez(-.56+caido*.74, .54, cie); o.inf.rotation.x = mez(.44, -.36, cie); o.muc.position.y = 0; });
      E.orejaT -= dt; if(E.orejaT<0){ E.oreja=1; E.orejaT=1.5+Math.random()*3; } E.oreja=Math.max(0,E.oreja-dt*3); const sac=Math.sin(E.oreja*Math.PI*3)*E.oreja*.28;
      // orejas abiertas hacia los lados con la concavidad rosada orientada suavemente hacia adelante
      orejas.forEach((g,i)=>{ const s=i?1:-1; g.rotation.y = -s*(1.30 - .10*E.alegre); g.rotation.z = -.24 - cae*.56 - E.jadeo*.14 + (i?sac:-sac*.4) + E.salto*.95 + E.alegre*.10; g.rotation.x = s*.42; if(g.userData.arete) g.userData.arete.rotation.z = Math.sin(t*2.3)*.05+sac*.8; });
      cola.rotation.x = Math.sin(t*(3.6+E.alegre*8))*(.06+E.alegre*.35)*(1-E.d*.75);
      cola.rotation.z = .02 - E.alegre*.12 - E.salto*.25;
      if(papada.visible){ const w=1+Math.sin(t*3.1)*.022, q=E.palpa*.24*(1+.25*Math.sin(t*6)); papada.scale.set(1.12*w*(1+q*.45),(.96-q)*w,.94*w*(1+q*.55)); papada.position.y=-.155+q*.045; }
      pico.rotation.z = .02 + Math.sin(t*1.5)*.02 + v*.09 + cae*.36 + beb*1.1;
      // interior
      uD.value = E.dentro; const trans = E.dentro > .02;
      if(mPelo.transparent !== trans){
        [mPelo, mPeloCara].forEach(mm => { mm.transparent = trans; mm.depthWrite = !trans; mm.needsUpdate = true; });
      }
      dentro.visible = trans;
      if(trans){ E.fCor += dt*E.fc/60; const u=E.fCor%1, lat=Math.exp(-Math.pow((u-.08)*13,2))+.55*Math.exp(-Math.pow((u-.27)*13,2)); corazon.scale.setScalar(1+lat*.20); corazon.children[0].material.emissiveIntensity=.30+lat*.55;
        pulmones.forEach(p=>p.scale.set(1+res*(.03+.03*E.jadeo),1+res*(.05+.05*E.jadeo),1+res*(.08+.06*E.jadeo)));
        const vivos=Math.round(NG*lim(E.hto/40,.08,1)); globulos.count=vivos; for(let i=0;i<vivos;i++){ const s=((i/vivos)+E.fCor*.020)%1, p=vaso.getPointAt(s); p.x+=(rnd(i)-.5)*.018; p.y+=(rnd(i,1)-.5)*.018; p.z+=(rnd(i,2)-.5)*.018; mt.compose(p,qt,V(1,1,1)); globulos.setMatrixAt(i,mt); } globulos.instanceMatrix.needsUpdate=true;
        const ng=Math.round(lim((35-E.hto)/25,0,1)*gusanos.length); gusanos.forEach((g,i)=>{ g.visible=i<ng; g.rotation.y=t*.8+i; g.rotation.x=Math.sin(t*2.4+i)*.5; });
      }
    }
    const _v = new THREE.Vector3();
    const punto = n => { const m={ ojo:[cabeza,.136,.045,.165], papada:[cabeza,.10,-.19,.08], pecho:[cuerpo,.42,.92,.31], centro:[cuerpo,0,1,0], corazon:[cuerpo,.42,.88,.10], pulmones:[cuerpo,.16,1.14,.16], rumen:[cuerpo,-.42,.98,.05], abomaso:[cuerpo,-.02,.70,.15], rinon:[cuerpo,-.47,1.27,.13], cabeza:[cabeza,.12,.02,0] }[n]; raiz.updateMatrixWorld(true); return m[0].localToWorld(_v.set(m[1],m[2],m[3]).clone()); };
    return { raiz, E, setSalud, actualizar, punto, papada, mMuc, saltar(){ if(E.salto===0 && E.echada<.2) E.vsalto = 3.0*Math.max(.35,1-.55*E.d-.25*Math.min(1,E.h)); }, colorMucosa(h){ mMuc.color.copy(K(h)); } };
  }
  return { crear, K };
})();
