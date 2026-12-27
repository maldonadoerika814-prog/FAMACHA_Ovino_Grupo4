/* ====== UTILIDADES ====== */
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const espera = ms => new Promise(r => setTimeout(r, ms));
const _url = {};
function media(nom){
  if(_url[nom]) return _url[nom]; const e = document.getElementById("m-" + nom); if(!e) return "";
  const b = atob(e.textContent.trim()), u = new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i] = b.charCodeAt(i);
  return _url[nom] = URL.createObjectURL(new Blob([u], { type:e.dataset.mime }));
}
["manana","sol","ramada"].forEach(k => document.documentElement.style.setProperty("--f-" + k, "url(" + media("fondo_" + k) + ")"));
const sinMov = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function clips(raiz){ $$("video[data-clip]", raiz).forEach(v => { if(v.dataset.poster) v.poster = media(v.dataset.poster); if(!v.src) v.src = media(v.dataset.clip); if(!sinMov()) v.play().catch(()=>{}); }); }

/* ====== SONIDO (sintetizado, sin archivos) ====== */
const SON = { on:true, ctx:null, t1:0, t2:0, activo:false, fc:80, fr:25,
  ini(){ const A = window.AudioContext || window.webkitAudioContext; if(!A) return null; this.ctx = this.ctx || new A(); if(this.ctx.state === "suspended") this.ctx.resume().catch(()=>{}); return this.ctx; },
  tono(f1, f2, dur, amp, tipo="sine", ret=0){ const c = this.on && this.ini(); if(!c) return; const t = c.currentTime+ret, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+dur); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(amp,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+dur); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+dur+.02); },
  ruido(dur, amp, f){ const c = this.on && this.ini(); if(!c) return; const N = c.sampleRate*dur|0, b = c.createBuffer(1,N,c.sampleRate), d = b.getChannelData(0); for(let i=0;i<N;i++) d[i] = Math.random()*2-1; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = b; q.type = "bandpass"; q.frequency.value = f; q.Q.value = 1.4; g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(amp,t+dur*.3); g.gain.exponentialRampToValueAtTime(.0001,t+dur); s.connect(q); q.connect(g); g.connect(c.destination); s.start(); },
  latir(){ if(!this.activo) return; this.tono(74,36,.11,.38); this.tono(98,48,.09,.26,"sine",.145); this.t1 = setTimeout(() => this.latir(), 60000/this.fc); },
  soplar(){ if(!this.activo) return; this.ruido(.3,.05,1100); this.t2 = setTimeout(() => this.soplar(), 60000/this.fr); },
  auscultar(c){ this.parar(); this.fc = c.fc; this.fr = c.fr; this.activo = true; this.latir(); this.soplar(); }, parar(){ this.activo = false; clearTimeout(this.t1); clearTimeout(this.t2); },
  gota(){ this.tono(420,1150,.09,.07); }, bien(){ [523,659,784].forEach((f,i)=>this.tono(f,f,.22,.09,"triangle",i*.11)); }, mal(){ this.tono(220,150,.35,.09,"triangle"); }
};
document.addEventListener("pointerdown", e => { if(e.target.closest(".agua")) SON.gota(); });

/* ====== NAVEGACIÓN Y ACCESIBILIDAD ====== */
let tabActual = "inicio";
function ir(t, foco){
  if(!$("#p-" + t)) return; tabActual = t; SON.parar(); if(t !== "juega"){ $$(".marca", ESCENA.caja).forEach(x => x.remove()); ESCENA.caja.classList.remove("cerca"); if(J) J.ocupado = false; }
  $$(".tabs [role=tab]").forEach(b => { const s = b.dataset.tab === t; b.setAttribute("aria-selected", s); b.tabIndex = s ? 0 : -1; if(s && foco) b.focus(); });
  $$(".pant").forEach(p => { const s = p.id === "p-" + t; p.hidden = !s; p.classList.toggle("activa", s); $$("video", p).forEach(v => { if(!s) v.pause(); }); });
  scrollTo(0, 0); clips($("#p-" + t));
  if(t === "inicio"){ ESCENA.ambientar("manana"); ESCENA.montar($("#host-inicio"), "portada"); pose({}); salud({ ...CASOS.A }); }
  else if(t === "juega"){ if(J) reanudar(); else { ESCENA.montar(null); mapa(); } }
  else if(t === "casos"){ ESCENA.montar($("#host-casos"), "general"); simular(); }
  else ESCENA.montar(null);
  AGUA.mejorar();
}
$$(".tabs [role=tab]").forEach((b, i, L) => { b.onclick = () => ir(b.dataset.tab);
  b.onkeydown = e => { const d = { ArrowRight:1, ArrowLeft:-1 }[e.key]; if(d){ e.preventDefault(); ir(L[(i+d+L.length)%L.length].dataset.tab, true); } }; });
document.addEventListener("click", e => {
  const a = e.target.closest("[data-ir]"); if(a) return void setTimeout(() => ir(a.dataset.ir), a.classList.contains("agua") && !sinMov() ? 260 : 0);
  const r = e.target.closest("[data-ref]"); if(r){ if($("#dlg").open) $("#dlg").close(); ir("fuentes"); const li = $("#ref-" + r.dataset.ref); li.scrollIntoView({ block:"center" }); li.classList.add("resalta"); li.tabIndex = -1; li.focus({ preventScroll:true }); setTimeout(() => li.classList.remove("resalta"), 2600); }
});
let esc = 1; const letra = d => { esc = Math.min(1.4, Math.max(.85, +(esc+d).toFixed(2))); document.documentElement.style.setProperty("--esc", esc); };
$("#a-mas").onclick = () => letra(.1); $("#a-menos").onclick = () => letra(-.1);
$("#a-contraste").onclick = e => { const s = document.body.classList.toggle("contraste"); e.currentTarget.setAttribute("aria-pressed", s); };
$("#a-sonido").onclick = e => { SON.on = !SON.on; e.currentTarget.setAttribute("aria-pressed", SON.on); if(!SON.on) SON.parar(); };

/* ====== DOÑA LANA: estado visible ====== */
function salud(p){ const c = cuerpo(p); c.hto = p.hto; c.papada = tienePapada(p.hto); ESCENA.salud(c, p.hto, COL[gradoAparente(c, p.alivio)]); return c; }
function pose(x){ if(!ESCENA.ok) return; Object.assign(ESCENA.o.E, { quiereEchada:0, quiereDentro:0, quierePalpa:0, quiereAlegre:0, bebe:0, xm:0 }, x); }

/* ====== DIÁLOGO ====== */
function abrir(html, clase=""){ const d = $("#dlg"); d.className = clase; $(".dlg-c", d).innerHTML = html; if(!d.open) d.showModal(); d.scrollTop = 0; AGUA.mejorar(d); return d; }
$("#dlg").addEventListener("click", e => { if(e.target === e.currentTarget) e.currentTarget.close(); });

/* ====== JUEGA: mapa de niveles ====== */
const mejor = [0,0,0], hecho = [false,false,false]; let J = null;
function mapa(){
  J = null; $("#j-nivel").hidden = true; const m = $("#j-mapa"); m.hidden = false; document.body.classList.remove("jugando");
  const tot = mejor.reduce((a,b)=>a+b), hechos = hecho.filter(Boolean).length;
  m.innerHTML = "<h1>Tres turnos con Doña Lana</h1><p class='bajada'>Cada nivel vale 100 puntos y cuenta cómo la revisas, no solo lo que decides al final." + (hechos ? " <strong>Llevas " + tot + " de 300.</strong>" : "") + "</p><ol class='niveles'>" +
    NIVELES.map((v,i) => { const ab = i === 0 || hecho[i-1]; return "<li class='" + (ab ? "" : "cerrado") + "'><div class='n-foto'><img src='" + media(v.poster) + "' alt=''><span class='arete' aria-hidden='true'>" + (i+1) + "</span></div><div class='n-t'><h2>" + v.titulo + "</h2><p>" + v.lugar + (hecho[i] ? " · <strong>" + mejor[i] + " puntos</strong>" : "") + "</p>" +
      "<button class='agua' data-nivel='" + i + "'" + (ab ? "" : " disabled") + ">" + (!ab ? "Termina el anterior" : hecho[i] ? "Repetir nivel " + (i+1) : "Jugar nivel " + (i+1)) + "</button></div></li>"; }).join("") + "</ol>" + (hechos === 3 ? "<div class='centro'><button class='agua' id='ver-final'>Ver el final</button></div>" : "");
  $$("[data-nivel]", m).forEach(b => b.onclick = () => setTimeout(() => intro(+b.dataset.nivel), sinMov()?0:240));
  if($("#ver-final")) $("#ver-final").onclick = final;
  AGUA.mejorar(m);
}
function cuadroMedia(v, alt){ return v.media ? "<video data-clip='" + v.media + "' data-poster='" + v.poster + "' muted loop playsinline aria-label='" + alt + "'></video>" : "<img class='kb' src='" + media(v.poster) + "' alt='" + alt + "'>"; }
function intro(i){
  const v = NIVELES[i];
  const d = abrir("<div class='cine'>" + cuadroMedia(v, v.titulo) + "</div><div class='cine-t'><p class='lugar'>Nivel " + (i+1) + " · " + v.lugar + "</p><h2 id='dlg-t'>" + v.titulo + "</h2><p>" + v.historia + "</p><button class='agua' id='emp' data-ico='flecha'>Entrar al corral</button></div>", "ancha");
  clips(d); $("#emp").onclick = async () => { await espera(sinMov()?0:260); d.close(); empezar(i); };
}

/* ====== JUEGA: nivel ====== */
function empezar(i){
  const v = NIVELES[i], c = CASOS[v.caso];
  J = { i, v, ...c, ojo:null, fc:null, papada:null, bebio:false, fase:"revisa", ocupado:false };
  $("#j-mapa").hidden = true; $("#j-nivel").hidden = false; $("#j-res").hidden = true; $("#j-herr").hidden = false; document.body.classList.add("jugando");
  herramientas(); reanudar(); decir(v.saludo); $("#host-juega").focus({ preventScroll:true });
}
const ambDe = () => J.alivio ? "ramada" : cuerpo(J).T >= 25.6 ? "sol" : "manana";
function reanudar(){
  $("#j-mapa").hidden = true; $("#j-nivel").hidden = false;
  ESCENA.ambientar(ambDe()); ESCENA.montar($("#host-juega"), J.fase === "fin" ? "dentro" : "general");
  pose({ quiereEchada:J.hto <= 12 ? 1 : 0, quiereDentro:J.fase === "fin" ? 1 : 0 }); if(ESCENA.ok) ESCENA.o.E.echada = J.hto <= 12 ? 1 : 0;
  salud(J); marcas(); ficha();
}
function marcas(){ $$(".marca", ESCENA.caja).forEach(x => x.remove()); if(J.fase === "fin" || !ESCENA.ok) return;
  [["ojo","ojo",verOjo],["papada","mano",palpar],["pecho","esteto",auscultar]].forEach(([p,ico,f]) => { const b = document.createElement("button"); b.className = "marca"; b.dataset.p = p; b.tabIndex = -1; b.setAttribute("aria-hidden","true"); b.innerHTML = "<span>" + ICONOS[ico] + "</span>"; b.onclick = f; ESCENA.caja.appendChild(b); }); }
function herramientas(){
  $("#j-herr").innerHTML = [["sombra",J.alivio?"Sacar al sol":"Llevar a la sombra",J.alivio?"sol":"sombra"],["agua","Darle agua","agua"],["ojo","Revisar el ojo","ojo"],["palpar","Palpar mandíbula","mano"],["esteto","Oír el corazón","esteto"],["decidir","Decidir","decidir"]]
    .map(([id,t,ico]) => "<button class='agua" + (id === "decidir" ? " decide" : "") + "' id='h-" + id + "' data-ico='" + ico + "'" + (id === "decidir" ? " data-tono='sol'" : "") + ">" + t + "</button>").join("");
  $("#h-sombra").onclick = sombra; $("#h-agua").onclick = beber; $("#h-ojo").onclick = verOjo; $("#h-palpar").onclick = palpar; $("#h-esteto").onclick = auscultar; $("#h-decidir").onclick = decidir; AGUA.mejorar($("#j-herr"));
}
const decir = t => { $("#bocadillo").innerHTML = "<p>" + t + "</p>"; };
function ficha(){
  const c = cuerpo(J); $("#v-amb").textContent = (J.alivio ? "Sombra" : c.T >= 25.6 ? "Pleno sol" : "Mañana fresca") + " · " + J.t + " °C · " + J.hr + " % HR"; $("#v-pts").textContent = "Nivel " + (J.i+1) + " de 3";
  $("#f-sub").textContent = J.v.titulo; const vac = "<span class='vacio'>sin revisar</span>";
  const f = [["Estrés por calor", J.alivio ? "aliviado por la sombra" : "THI " + n(c.T,1) + ", " + thiCat(c.T)], ["Respiración", Math.round(c.fr) + " por minuto" + (c.h > .6 ? ", jadea" : "")],
    ["Ojo", J.ojo ? "<i class='muestra' style='background:" + COL[J.ojo.g] + "'></i>Grado " + J.ojo.g + (J.ojo.alivio ? ", en la sombra" : J.ojo.h > .6 ? ", al sol" : ", sin calor") : vac], ["Corazón", J.fc ? Math.round(J.fc) + " latidos por minuto" : vac], ["Bajo la mandíbula", J.papada === null ? vac : J.papada ? "hinchazón blanda" : "sin hinchazón"]];
  if(J.fase === "fin") f.push(["Hematocrito real", J.hto + " %, grado " + c.g]);
  $("#f-datos").innerHTML = f.map(([a,b]) => "<div class='" + (b === vac ? "" : "lleno") + "'><dt>" + a + "</dt><dd>" + b + "</dd></div>").join("");
}
const libre = () => J && !J.ocupado && J.fase === "revisa";

async function sombra(){
  if(!libre()) return; J.ocupado = true; SON.parar(); const k = $("#cortina"), va = !J.alivio, nv = J;
  if(ESCENA.ok && J.hto > 12) ESCENA.o.E.xm = 1.5;
  $("span", k).textContent = va ? "Un rato después, a la sombra…" : "De vuelta al sol…"; k.classList.add("ve"); await espera(sinMov() ? 500 : 1150); if(J !== nv) return k.classList.remove("ve");
  J.alivio = va; ESCENA.ambientar(ambDe()); const c = salud(J); if(ESCENA.ok){ if(J.hto > 12) ESCENA.o.E.x = -1.4; ESCENA.o.E.xm = 0; }
  AGUA.texto($("#h-sombra"), va ? "Sacar al sol" : "Llevar a la sombra", { ico:va ? "sol" : "sombra" });
  decir(va ? (cuerpo({ ...J, alivio:false }).h > .6 ? "Qué alivio… ya respiro mejor. Mi cuerpo dejó de luchar contra el calor. <strong>Ahora sí, mírame el ojo.</strong>" : "Aquí también estoy bien, aunque no hacía calor.") : (c.h > .6 ? "¡Otra vez el sol! Siento la cara caliente." : "El solcito de la mañana está rico."));
  ficha(); k.classList.remove("ve"); J.ocupado = false;
}
function beber(){ if(!libre()) return; if(ESCENA.ok) ESCENA.o.E.bebe = 3.4; ESCENA.plano("general"); J.bebio = true; decir("¡Agua fresca! Me ayuda a enfriarme, pero <strong>no me devuelve la sangre perdida</strong>."); }
async function enfocar(p, ms){ J.ocupado = true; const j = J; ESCENA.caja.classList.add("cerca"); ESCENA.plano(p); await espera(sinMov() ? 200 : ms); return J === j; }
function soltar(){ if(!J) return; ESCENA.plano("general"); ESCENA.caja.classList.remove("cerca"); if(ESCENA.ok) ESCENA.o.E.quierePalpa = 0; J.ocupado = false; }
async function palpar(){
  if(!libre()) return; if(ESCENA.ok) ESCENA.o.E.quierePalpa = 1; decir("Déjame levantar la cabeza…"); if(!await enfocar("papada", 2300)) return;
  J.papada = tienePapada(J.hto); decir(J.papada ? "¿Sientes esa bolsa blanda? Es líquido que se escapó de mis vasos: la llaman <strong>papada</strong>." : "Nada raro, ¿verdad? No hay líquido acumulado."); ficha(); await espera(900); soltar();
}
async function auscultar(){
  if(!libre()) return; const c = cuerpo(J); SON.auscultar(c); decir("Shhh… cuenta mis latidos."); if(!await enfocar("pecho", 3600)) return SON.parar(); SON.parar();
  J.fc = c.fc; decir("Son <strong>" + Math.round(c.fc) + " latidos por minuto</strong>. En reposo, lo normal es de 70 a 80." + (c.d > .3 ? " Mi corazón corre para repartir el poco oxígeno que llevo." : "")); ficha(); soltar();
}

/* Lupa: el ojo de la foto se tiñe píxel a píxel según el grado */
const LENTE = { img:null, base:null, masc:null };
async function cargarOjo(){
  if(LENTE.base) return; const im = new Image(); im.src = media("ojo"); await im.decode(); const W = 1000, H = Math.round(W*im.height/im.width), mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const a = mk(), x = a.getContext("2d", { willReadFrequently:true }); x.drawImage(im,0,0,W,H); LENTE.base = x.getImageData(0,0,W,H);
  const b = mk(), y = b.getContext("2d", { willReadFrequently:true }), k = W/1280; y.filter = "blur(" + 7*k + "px)"; y.fillStyle = "#fff"; y.beginPath();
  [[412,330],[424,392],[452,452],[492,512],[548,560],[612,592],[690,590],[762,556],[826,506],[876,446],[888,404],[872,392],[846,428],[800,440],[748,446],[700,462],[650,470],[592,468],[540,450],[498,424],[462,388],[436,346]].forEach(([px,py],i) => y[i?"lineTo":"moveTo"](px*k,py*k)); y.closePath(); y.fill();
  LENTE.masc = y.getImageData(0,0,W,H).data; LENTE.W = W; LENTE.H = H;
}
function pintarOjo(cv, g){
  const { base, masc, W, H } = LENTE; cv.width = W; cv.height = H; const x = cv.getContext("2d"), o = new ImageData(new Uint8ClampedArray(base.data), W, H), d = o.data, q = parseInt(COL[g].slice(1),16), R = q>>16, G = q>>8&255, B = q&255;
  for(let i=0;i<d.length;i+=4){ let a = masc[i+3]/255; if(a < .01) continue; const r = d[i], v = d[i+1], b = d[i+2]; const piel = Math.min(1, Math.max(0, (r-Math.max(v,b)-14)/38)), lum = (r*.3+v*.59+b*.11); const br = Math.max(0,(Math.min(r,v,b)-168)/87); a *= Math.max(piel, br*.6); const f = lum/152;
    const e = Math.pow(f, .72); d[i] = r+(Math.min(255,R*e+br*70)-r)*a; d[i+1] = v+(Math.min(255,G*e+br*80)-v)*a; d[i+2] = b+(Math.min(255,B*e+br*80)-b)*a; }
  x.putImageData(o,0,0);
}
async function verOjo(){
  if(!libre()) return; decir("Baja mi párpado con cuidado."); if(!await enfocar("ojo", 1150)) return; soltar();
  const c = cuerpo(J), g = gradoAparente(c, J.alivio); let sel = J.ojo ? J.ojo.g : 0;
  const d = abrir("<h2 id='dlg-t'>¿Qué color ves en la mucosa?</h2><div class='lupa'><canvas id='cv-ojo' role='img' aria-label='Ojo de Doña Lana. La mucosa se ve de color " + NOM[g].toLowerCase() + "'></canvas><span class='chapa'>" + (J.alivio ? "En la sombra" : c.h > .6 ? "A pleno sol" : "Mañana fresca") + "</span></div><div class='grados' role='radiogroup' aria-label='Grado FAMACHA'>" +
    [1,2,3,4,5].map(k => "<label style='--c:" + COL[k] + "'><input type='radio' name='gr' value='" + k + "'" + (sel === k ? " checked" : "") + "><i></i><b>" + k + "</b><span>" + NOM[k] + "</span></label>").join("") + "</div><p class='nota'>Compara la franja húmeda bajo el ojo con los cinco colores. En el campo se usa la tarjeta oficial FAMACHA©.</p><div class='centro'><button class='agua' id='anotar' disabled>Elige un grado</button></div>", "ojo");
  await cargarOjo(); pintarOjo($("#cv-ojo"), g); const bt = $("#anotar"), pon = () => { bt.disabled = false; AGUA.texto(bt, "Anotar grado " + sel); }; if(sel) pon();
  $$("input[name=gr]", d).forEach(r => r.onchange = () => { sel = +r.value; pon(); });
  bt.onclick = () => { J.ojo = { g:sel, h:c.h, alivio:J.alivio }; d.close(); ficha(); decir("Anotado: <strong>grado " + sel + ", " + NOM[sel].toLowerCase() + "</strong>." + (c.h >= .6 ? " Aunque… con este calor, ¿confías en ese color?" : " ¿Qué más quieres revisar?")); };
}
function decidir(){
  if(!libre()) return; if(!J.ojo){ decir("Todavía no me has visto el ojo. Empieza por ahí."); return verOjo(); }
  const falta = [!J.fc && "oír el corazón", J.papada === null && "palpar la mandíbula"].filter(Boolean);
  const d = abrir("<h2 id='dlg-t'>¿Qué haces con Doña Lana?</h2><p>" + (falta.length ? "Aún puedes volver y " + falta.join(" y ") + "." : "Ya tienes la ficha completa.") + "</p><div class='opciones'>" + DECISIONES.map(o => "<button class='agua placa' data-d='" + o.id + "' data-ico='" + o.ico + "' data-sub='" + o.sub + "'>" + o.txt + "</button>").join("") + "</div><div class='centro'><button class='lisa' id='volver'>Seguir revisando</button></div>");
  $("#volver").onclick = () => d.close(); $$("[data-d]", d).forEach(b => b.onclick = async () => { await espera(sinMov()?0:320); d.close(); resolver(b.dataset.d); });
}
function queePasa(c, hto){
  const f = [];
  f.push(["Sangre", "Hematocrito de " + hto + " % y unos " + n(c.hb,1) + " g/dL de hemoglobina. Puede transportar cerca del " + n(c.o2) + " % del oxígeno que llevaría con un hematocrito de 35 %.", hto < 27 ? "rouatbi" : "vit26"]);
  f.push(["Corazón", n(c.fc) + " latidos por minuto. " + (c.d > .3 ? "Late más rápido para compensar la falta de glóbulos rojos" + (c.h > .6 ? "; solo por calor serían " + n(c.fcCalor) + "." : ".") : "Cerca de lo normal."), c.h > .6 ? "woj14" : "vit26"]);
  f.push(["Respiración y ácido-base", c.h > .6 ? "Jadea a " + n(c.fr) + " por minuto y pierde CO₂: la pCO₂ baja a " + n(c.co2,1) + " mmHg (alcalosis respiratoria). El riñón compensa eliminando bicarbonato." : "Respira a " + n(c.fr) + " por minuto y conserva su CO₂ (" + n(c.co2,1) + " mmHg).", "woj13"]);
  f.push(["Estrés", c.h > .6 ? "El cortisol está " + n(c.cor-100) + " % por encima de lo normal por el calor." : "Sin calor que combatir, el cortisol se queda cerca de lo normal.", "woj13"]);
  if(c.d > .3) f.push(["Riñón", "Detecta la falta de oxígeno y libera eritropoyetina para que la médula ósea fabrique más glóbulos rojos.", "vit26"]);
  if(tienePapada(hto)) f.push(["Papada", "Al perder albúmina baja la presión oncótica, y el líquido sale de los vasos hacia la mandíbula.", "klein"]);
  return "<dl class='cuerpo'>" + f.map(([a,b,r]) => "<div><dt>" + a + "</dt><dd>" + b + " <span class='org'>" + (/Riñón|Papada/.test(a) ? "Fuente: " : "Calculado con el modelo, a partir de ") + cita(r) + "</span></dd></div>").join("") + "</dl>";
}
function resolver(id){
  const p = puntuar(J, id), t = DESENLACE[J.v.caso][id], c = cuerpo(J); J.fase = "fin"; const i = J.i; mejor[i] = Math.max(mejor[i], p.total); hecho[i] = true; SON[p.ok ? "bien" : "mal"]();
  $("#j-herr").hidden = true; marcas(); ficha(); pose({ quiereEchada:J.hto <= 12 || (id === "refugio" && J.v.caso === "B") ? 1 : 0, quiereDentro:1, quiereAlegre:p.ok && J.hto > 12 ? 1 : 0 }); ESCENA.plano("dentro");
  decir(p.ok ? (J.hto <= 12 ? "Gracias… por fin viene ayuda." : "¡Gracias! Mírame por dentro.") : "Mira lo que pasa dentro de mí…"); $("#v-pts").textContent = p.total + " de 100 puntos";
  const r = $("#j-res"); r.hidden = false;
  r.innerHTML = "<div class='r-cab " + (p.ok ? "ok" : p.parcial ? "medio" : "no") + "'><span class='arete' aria-hidden='true'>" + p.total + "</span><div><h2>" + t[0] + "</h2><p>" + t[1] + "</p></div></div><h3>Qué pasa en su cuerpo</h3>" + queePasa(c, J.hto) +
    "<h3>Tu puntaje: " + p.total + " de 100</h3><ul class='pts'>" + p.items.map(([a,b,m]) => "<li class='" + (b === m ? "si" : b ? "me" : "no") + "'><span>" + a + "</span><b>" + b + " / " + m + "</b></li>").join("") + "</ul><div class='r-bot'>" +
    (i < 2 ? "<button class='agua' id='r-sig' data-ico='flecha'>Siguiente nivel</button>" : "<button class='agua' id='r-sig' data-ico='flecha'>Ver el final</button>") + "<button class='agua' id='r-rep' data-ico='otra' data-tono='menta'>Repetir</button></div>";
  $("#r-sig").onclick = () => setTimeout(() => { mapa(); ESCENA.montar(null); i < 2 ? intro(i+1) : final(); }, sinMov()?0:260); $("#r-rep").onclick = () => setTimeout(() => empezar(i), sinMov()?0:260);
  AGUA.mejorar(r); setTimeout(() => { r.focus({ preventScroll:true }); if(innerWidth < 900) $("#p-juega").scrollIntoView(); }, 60);
}
function final(){
  const t = mejor.reduce((a,b)=>a+b), msg = t >= 270 ? "Ojo clínico de campo" : t >= 180 ? "Vas por buen camino" : "Doña Lana necesita que practiques";
  const d = abrir("<div class='cine'>" + cuadroMedia({ media:"clip_final", poster:"vineta_final" }, "Doña Lana salta feliz en el pasto") + "</div><div class='cine-t'><p class='lugar'>" + t + " de 300 puntos</p><h2 id='dlg-t'>" + msg + "</h2><p>Primero sombra, después el ojo. Trata solo a la que lo necesita y conserva el refugio del hato. Si hay ojo blanco o papada, consulte al médico veterinario.</p><button class='agua' id='fin-ok' data-ico='otra'>Volver a los niveles</button></div>", "ancha");
  clips(d); if(t >= 180) SON.bien(); $("#fin-ok").onclick = () => setTimeout(() => { d.close(); mapa(); }, sinMov()?0:240);
}
$("#j-salir").onclick = () => { SON.parar(); ESCENA.montar(null); mapa(); };
/* caminar y saltar: flechas, espacio o tocar el corral */
const anda = dx => { if(libre() && ESCENA.ok && J.hto > 12) ESCENA.o.E.xm = Math.max(-1, Math.min(1, ESCENA.o.E.xm + dx)); else if(J && J.hto <= 12) decir("No puedo… estoy muy débil."); };
$("#host-juega").addEventListener("keydown", e => { if(e.target !== e.currentTarget) return; if(e.key === "ArrowLeft" || e.key === "ArrowRight"){ e.preventDefault(); anda(e.key === "ArrowLeft" ? -.5 : .5); } if(e.key === " "){ e.preventDefault(); if(libre() && ESCENA.ok) ESCENA.o.saltar(); } });
{ let x0 = 0, t0 = 0; const h = $("#host-juega"); h.addEventListener("pointerdown", e => { x0 = e.clientX; t0 = e.timeStamp; });
  h.addEventListener("pointerup", e => { if(e.target.closest("button") || Math.abs(e.clientX-x0) > 8 || e.timeStamp-t0 > 400 || !libre() || !ESCENA.ok) return; const b = h.getBoundingClientRect(), p = ESCENA.proyecta("centro"), dx = e.clientX-b.left-p.x; if(Math.abs(dx) < b.width*.14) return J.hto > 12 ? ESCENA.o.saltar() : decir("No puedo… estoy muy débil."); anda(Math.sign(dx)*.6); }); }

/* ====== CASOS ====== */
const S = { ...CASOS.B, caso:"B" };
function simular(){
  $("#s-t").value = S.t; $("#s-hr").value = S.hr; $("#s-hto").value = S.hto; $("#s-som").checked = S.alivio; $("#o-t").textContent = S.t + " °C"; $("#o-hr").textContent = S.hr + " %"; $("#o-hto").textContent = S.hto + " %";
  const c = salud(S), g = gradoAparente(c, S.alivio); ESCENA.ambientar(S.alivio ? "ramada" : c.T >= 25.6 ? "sol" : "manana"); pose({ quiereEchada:S.hto <= 12 ? 1 : 0, quiereDentro:$("#s-den").checked ? 1 : 0 });
  $("#s-out").innerHTML = [["THI", n(c.T,2), thiCat(c.T)],["Corazón", n(c.fc) + " lpm", "solo por calor: " + n(c.fcCalor)],["Respiración", n(c.fr) + " rpm", "pCO₂ " + n(c.co2,1) + " mmHg"],["Hemoglobina", n(c.hb,1) + " g/dL", "transporta " + n(c.o2) + " % del O₂ de referencia"],["Grado real", c.g, NOM[c.g].toLowerCase()],["El ojo se ve", g, g !== c.g ? "el calor lo disfraza" : NOM[g].toLowerCase()],["Cortisol", "+" + n(c.cor-100) + " %", "sobre lo normal"],["Papada", tienePapada(S.hto) ? "Sí" : "No", tienePapada(S.hto) ? "consulte al médico veterinario" : "sin edema visible"]]
    .map(([a,b,d]) => "<div><dt>" + a + "</dt><dd><b>" + b + "</b><span>" + d + "</span></dd></div>").join("");
  const th = "33"; $("#paso-t").textContent = "Paso a paso" + (S.caso ? ": caso " + S.caso : ": tus valores"); const t = S.t, hr = S.hr/100;
  $("#c-pasos").innerHTML = ["THI = " + t + " − (0,31 − 0,31 × " + n(hr,2) + ") × (" + t + " − 14,4) = <b>" + n(c.T,2) + "</b> (" + thiCat(c.T) + ")", "h = (" + n(c.T,2) + " − 20,4) ÷ 7,7 = " + n(c.hBruto,4) + (S.alivio ? "; en la sombra × 0,035 = <b>" + n(c.h,4) + "</b>" : " → <b>" + n(c.h,4) + "</b>") + (c.hBruto === 0 || c.hBruto === 1.5 ? " (limitado entre 0 y 1,5)" : ""),
    "d = 1 − " + S.hto + " ÷ 35 = <b>" + n(c.d,4) + "</b>" + (S.hto > 35 ? " (mínimo 0)" : ""), "FC = 75 × (1 + 0,56 × " + n(c.d,4) + ") × (1 + 0,19 × " + n(c.h,4) + ") = <b>" + n(c.fc,2) + " lpm</b>", "FR = 25 × (1 + 0,72 × " + n(c.h,4) + ") = <b>" + n(c.fr,2) + " rpm</b>", "pCO₂ = 42,6 − 6,1 × " + n(c.h,4) + " = <b>" + n(c.co2,1) + " mmHg</b>",
    "Hematocrito de " + S.hto + " % → <b>grado " + c.g + "</b>" + (g !== c.g ? "; con calor se ve como grado " + g : "")].map(x => "<li>" + x + "</li>").join("");
}
[["t","t"],["hr","hr"],["hto","hto"]].forEach(([i,k]) => $("#s-" + i).oninput = e => { S[k] = +e.target.value; S.caso = ""; simular(); });
$("#s-som").onchange = e => { S.alivio = e.target.checked; S.caso = ""; simular(); }; $("#s-den").onchange = simular;
$$("[data-caso]").forEach(b => b.onclick = () => { Object.assign(S, CASOS[b.dataset.caso], { caso:b.dataset.caso }); simular(); });
$("#c-tabla").innerHTML = ["A","B","C"].map(k => { const p = CASOS[k], c = cuerpo(p); return "<tr><th scope='row'>" + k + "</th>" + [p.hto + " %", p.t + " °C · " + p.hr + " %", p.alivio ? "Sombra" : "Sol", n(c.T,2), n(c.h,4), n(c.d,4), n(c.fc,2), n(c.fr,2), n(c.co2,1), c.g, gradoAparente(c,p.alivio), tienePapada(p.hto) ? "Sí" : "No"].map(x => "<td>" + x + "</td>").join("") + "</tr>"; }).join("");

/* ====== FUENTES Y CRÉDITOS ====== */
$("#fu-cifras").innerHTML = CIFRAS.map(([a,r]) => "<tr><td>" + a + "</td><td>" + cita(r) + "</td></tr>").join(""); $("#fu-sup").innerHTML = SUPUESTOS.map(x => "<li>" + x + "</li>").join("");
$("#fu-ref").innerHTML = Object.entries(REF).sort((a,b) => a[1][1].localeCompare(b[1][1],"es")).map(([k,v]) => "<li id='ref-" + k + "'>" + v[1] + "</li>").join("");
const K7 = { s:0, id:0, g:[[0,60,"La emergencia: el gusano, la finca y por qué el calor engaña"],[60,150,"La fisiología: sangre, corazón, respiración y estrés"],[150,360,"Juego en vivo: nivel 2 completo, del sol a la sombra"],[360,420,"Qué gana la finca: tratar solo a la que lo necesita"],[420,600,"Preguntas del curso"]],
  ver(){ const r = this.s < 420 ? 420-this.s : 600-this.s; $("#k-t").textContent = (r/60|0) + ":" + String(r%60).padStart(2,"0"); $("#k-g").textContent = (this.g.find(x => this.s >= x[0] && this.s < x[1]) || [0,0,"Tiempo cumplido"])[2]; } };
$("#k-ini").onclick = e => { if(K7.id){ clearInterval(K7.id); K7.id = 0; e.target.textContent = "Seguir"; } else { e.target.textContent = "Pausar"; K7.id = setInterval(() => { K7.s = Math.min(600, K7.s+1); K7.ver(); }, 1000); } };
$("#k-rei").onclick = () => { clearInterval(K7.id); K7.id = 0; K7.s = 0; K7.ver(); $("#k-ini").textContent = "Iniciar"; }; K7.ver();

/* ====== APRENDE ====== */
const tubo = h => "<svg viewBox='0 0 120 220' role='img' aria-label='Tubo con " + h + " % de glóbulos rojos'><defs><clipPath id='tb'><path d='M36 14h48v164a24 24 0 0 1-48 0z'/></clipPath></defs><g clip-path='url(#tb)'><rect x='30' y='30' width='60' height='180' fill='#f7dc8f'/><rect class='rojos' x='30' width='60' height='200' y='" + (202-172*h/100) + "' fill='" + (h<13?"#d9797a":h<23?"#c94a4c":"#a91d1f") + "'/></g><path d='M36 14v164a24 24 0 0 0 48 0V14M28 14h64' fill='none' stroke='currentColor' stroke-width='4' stroke-linecap='round'/></svg>";
const LEC = [
  { t:"La sangre lleva el oxígeno", p:"El hematocrito es la parte de la sangre ocupada por glóbulos rojos. En una oveja adulta va de 27 a 45 % " + "@vit26" + ". El gusano <em>Haemonchus contortus</em> chupa sangre en el abomaso y lo hace bajar " + "@rouatbi" + ". El riñón nota que falta oxígeno y libera eritropoyetina para fabricar más.",
    r:["Hematocrito",8,40,30," %"], v:h => { const c = cuerpo({hto:h,t:20,hr:60,alivio:true}); return tubo(h) + "<div class='lec-d'><i class='muestra g' style='background:" + COL[c.g] + "'></i><b>Grado " + c.g + ": " + NOM[c.g].toLowerCase() + "</b><span>Hemoglobina: unos " + n(c.hb,1) + " g/dL</span><span>" + (c.g <= 2 ? "Sin anemia importante" : c.g === 3 ? "Zona de duda: evalúe al hato" : c.g === 4 ? "Anemia: necesita tratamiento" : "Emergencia: consulte al médico veterinario") + "</span></div>"; },
    q:["¿Qué libera el riñón cuando falta oxígeno?",["Eritropoyetina","Cortisol","Insulina"],0,"Estimula a la médula ósea para que produzca glóbulos rojos."] },
  { t:"El corazón compensa", p:"Con menos hemoglobina, cada litro de sangre lleva menos oxígeno. El corazón late más rápido para repartirlo: es la taquicardia compensatoria. En reposo, lo normal es de 70 a 80 latidos por minuto @vit26.",
    r:["Hematocrito",8,40,16," %"], v:h => { const c = cuerpo({hto:h,t:20,hr:60,alivio:true}); return "<div class='cora' style='--v:" + (60/c.fc).toFixed(3) + "s'><svg viewBox='0 0 100 92' aria-hidden='true'><path d='M50 88S6 60 6 30A23 23 0 0 1 50 20a23 23 0 0 1 44 10c0 30-44 58-44 58z' fill='#c8202c'/><path d='M22 26a11 11 0 0 1 12-9' stroke='#fff' stroke-width='6' stroke-linecap='round' fill='none' opacity='.55'/></svg></div><div class='lec-d'><b>" + Math.round(c.fc) + " latidos por minuto</b><span>" + (c.fc > 95 ? "Trabaja de más por la anemia" : "Trabaja tranquilo") + "</span></div>"; },
    q:["Una oveja en la sombra tiene 105 latidos por minuto. ¿Qué sospechas?",["Que está dormida","Una anemia","Que tomó mucha agua"],1,"Sin calor ni arreo, una frecuencia alta puede ser compensación por falta de glóbulos rojos."] },
  { t:"Jadear cambia la sangre", p:"Para enfriarse, la oveja jadea. Al respirar tan rápido pierde CO₂ y la sangre se vuelve más alcalina: alcalosis respiratoria. El riñón compensa eliminando bicarbonato, que baja de 26,2 a 23,6 mmol/L @woj13.",
    r:["Temperatura, con 70 % de humedad",16,40,33," °C"], v:t => { const c = cuerpo({hto:35,t,hr:70,alivio:false}); return "<div class='pulmon' style='--v:" + (60/c.fr).toFixed(3) + "s'><svg viewBox='0 0 120 110' aria-hidden='true'><path d='M60 8v34' stroke='#7a4a4a' stroke-width='8' stroke-linecap='round'/><path d='M52 38C30 26 8 60 10 92c1 12 14 12 24 8 12-4 18-8 18-22z' fill='#ef8f9b'/><path d='M68 38c22-12 44 22 42 54-1 12-14 12-24 8-12-4-18-8-18-22z' fill='#ef8f9b'/></svg></div><div class='lec-d'><b>" + Math.round(c.fr) + " respiraciones por minuto</b><span>pCO₂ en sangre: " + n(c.co2,1) + " mmHg</span><span>THI " + n(c.T,1) + ": " + thiCat(c.T) + "</span></div>"; },
    q:["¿Qué pierde la oveja al jadear?",["Glóbulos rojos","CO₂","Proteínas"],1,"Por eso baja la pCO₂ y aparece la alcalosis respiratoria."] },
  { t:"El calor te miente", p:"Con sol o después de un arreo, el cuerpo manda sangre a la superficie para enfriarse. La mucosa del ojo se ve más roja y puede esconder una anemia. En la sombra ventilada ese efecto se va, pero <strong>la sombra no cura la anemia</strong>: solo deja ver la verdad.",
    b:true, v:s => "<div class='dos'><canvas class='mini-ojo' data-g='" + (s ? 4 : 3) + "' role='img' aria-label='Ojo de color " + (s ? "rosado pálido" : "rosado") + "'></canvas></div><div class='lec-d'><b>" + (s ? "En la sombra: grado 4" : "Al sol: parece grado 3") + "</b><span>Es la misma oveja, con hematocrito de 16 %</span></div>",
    q:["El hato llega del arreo a mediodía. ¿Qué haces primero?",["Reviso el ojo ahí mismo","Las llevo a la sombra","Desparasito a todas"],1,"Primero sombra ventilada y calma. Después, el ojo."] },
  { t:"Tratar solo a la que lo necesita", p:"Con FAMACHA© se tratan los grados 4 y 5, y los grados 1 y 2 quedan sin tratar @vanwyk. Sus parásitos siguen siendo sensibles al medicamento: eso es el refugio, y retrasa la resistencia. Si además hay <strong>papada</strong>, la oveja perdió proteínas y el líquido se escapa de los vasos. Es una emergencia.",
    fijo:"<table class='gr-t'><tbody>" + [1,2,3,4,5].map(g => "<tr><td><i class='muestra' style='background:" + COL[g] + "'></i>" + g + "</td><td>" + RANGO[g] + "</td><td>" + ["","No tratar","No tratar","Evaluar al hato y consultar","Tratar solo a esa oveja","Tratar y llamar al veterinario"][g] + "</td></tr>").join("") + "</tbody></table>",
    q:["¿Por qué no se desparasita a las ovejas sanas?",["Para conservar el refugio","Porque les sube la fiebre","Porque el sol las cura"],0,"Los parásitos sensibles que quedan diluyen a los resistentes."] }
];
const conCitas = s => s.replace(/\s@(\w+)/g, (_, k) => " <span class='nc'>(" + cita(k) + ")</span>");
$("#lecciones").innerHTML = LEC.map((l,i) => "<article class='lec'><div class='lec-t'><h2>" + l.t + "</h2><p>" + conCitas(l.p) + "</p><div class='preg'><h3>" + l.q[0] + "</h3><div class='resp'>" + l.q[1].map((o,k) => "<button class='agua chica' data-l='" + i + "' data-k='" + k + "'>" + o + "</button>").join("") + "</div><p class='dev' aria-live='polite'></p></div></div><div class='lec-v'>" +
  (l.fijo || "<div class='lec-w' id='w" + i + "'></div>" + (l.b ? "<label class='mov'><input type='checkbox' id='r" + i + "'> Llevarla a la sombra</label>" : "<label for='r" + i + "'>" + l.r[0] + " <output id='ro" + i + "'></output></label><input id='r" + i + "' type='range' min='" + l.r[1] + "' max='" + l.r[2] + "' value='" + l.r[3] + "'>")) + "</div></article>").join("");
LEC.forEach((l,i) => { if(l.fijo) return; const r = $("#r" + i), f = async () => { const v = l.b ? r.checked : +r.value; $("#w" + i).innerHTML = l.v(v); if(!l.b) $("#ro" + i).textContent = v + l.r[4]; const m = $("#w" + i + " .mini-ojo"); if(m){ await cargarOjo(); pintarOjo(m, +m.dataset.g); } }; r.oninput = f; r.onchange = f; f(); });
$("#lecciones").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if(!b) return; const l = LEC[b.dataset.l], ok = +b.dataset.k === l.q[2], d = $(".dev", b.closest(".preg")); d.className = "dev " + (ok ? "ok" : "no"); d.textContent = (ok ? "¡Eso es! " : "No es esa. Prueba otra opción. ") + (ok ? l.q[3] : ""); SON[ok ? "bien" : "mal"](); });

/* ====== AUTOPRUEBA (#selftest) ====== */
function autoprueba(){
  const L = [], si = (t, x) => L.push((x ? "OK  " : "FALLA ") + t);
  Object.entries(TABLA3).forEach(([k,e]) => { const c = cuerpo(CASOS[k]); [["T",2],["h",4],["d",4],["fc",2],["fr",2],["co2",1],["g",0]].forEach(([p,dg]) => si("Caso " + k + " " + p + " = " + c[p].toFixed(dg), +c[p].toFixed(dg) === e[p])); });
  const st = (k, o={}) => ({ ...CASOS[k], ojo:{ g:grado(CASOS[k].hto), h:.05 }, fc:90, papada:false, ...o });
  si("Nivel 1 perfecto = 100", puntuar(st("A"),"refugio").total === 100); si("Nivel 2 perfecto = 100", puntuar(st("B"),"tratar").total === 100); si("Nivel 3 perfecto = 100", puntuar(st("C"),"vet").total === 100);
  si("Nivel 2 engañado por el sol = 30", puntuar(st("B",{ ojo:{ g:3, h:1.41 } }),"refugio").total === 30); si("Masiva nunca suma decisión", ["A","B","C"].every(k => puntuar(st(k),"masiva").total === 70));
  si("Al sol el caso B se ve grado 3", gradoAparente(cuerpo(CASOS.B),false) === 3); si("En sombra se ve grado 4", gradoAparente(cuerpo({ ...CASOS.B, alivio:true }),true) === 4);
  si("Todas las citas existen", $$("[data-ref]").every(b => REF[b.dataset.ref])); const s = $("#selftest"); s.hidden = false; s.textContent = L.join("\n"); console.log(L.filter(x => x.startsWith("FALLA")).length + " fallas de " + L.length + "\n" + L.filter(x => x.startsWith("FALLA")).join("\n"));
}

/* ====== ARRANQUE ====== */
ir("inicio"); if(location.hash === "#selftest") autoprueba();
