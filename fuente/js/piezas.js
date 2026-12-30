/* Piezas autónomas; el juego aporta n(), thiCat() y sinMov(). */
(() => {
  'use strict';
  let serie = 0;
  const estados = new WeakMap();
  const uid = () => `pz-svg-${++serie}`;
  const seguro = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const punto = (v, min, max, r = 76) => {
    const a = Math.PI * (1 - (v - min) / (max - min));
    return [100 + r * Math.cos(a), 102 - r * Math.sin(a)];
  };
  const arco = (a, b, min, max) => {
    const p = punto(a, min, max), q = punto(b, min, max);
    return `M${p.join(',')}A76,76 0 0 1 ${q.join(',')}`;
  };
  const marca = (v, min, max) => `M${punto(v,min,max,66).join(',')}L${punto(v,min,max,86).join(',')}`;

  function medidor(el, {tipo, valor = null, texto, nota = ''}) {
    let e = estados.get(el);
    if (!e) {
      const id = uid();
      el.classList.add('pz-medidor');
      el.setAttribute('role', 'img');
      el.innerHTML = `<div class="pz-titulo"></div>
        <svg class="pz-dial" viewBox="0 0 200 115" aria-hidden="true" focusable="false">
          <defs><linearGradient id="${id}-base" x2="0" y2="1"><stop stop-color="#eee7dc"/><stop offset="1" stop-color="#cfc3b2"/></linearGradient>
          <linearGradient id="${id}-metal" x2="1" y2="1"><stop stop-color="#a87e58"/><stop offset=".5" stop-color="#573822"/><stop offset="1" stop-color="#33251c"/></linearGradient></defs>
          <path class="pz-arco-base" d="M24 102A76 76 0 0 1 176 102" stroke="url(#${id}-base)"/>
          <g class="pz-zona-pulso"><path class="pz-franja-reposo" d="${arco(60,90,40,140)}"/>
            <path class="pz-marca" d="${marca(60,40,140)} ${marca(90,40,140)}"/></g>
          <g class="pz-zonas-calor">${[14,22.2,23.3,25.6].map((a,i) => `<path class="pz-tramo pz-tramo-${i}" d="${arco(a,[22.2,23.3,25.6,40][i],14,40)}"/>`).join('')}
            <path class="pz-marca" d="${[22.2,23.3,25.6].map(v => marca(v,14,40)).join(' ')}"/></g>
          <path class="pz-brillo-arco" d="M24 102A76 76 0 0 1 176 102"/>
          <g class="pz-aguja" style="transform:rotate(-90deg)"><path d="M100 37L104.5 99Q100 107 95.5 99Z" fill="url(#${id}-metal)"/><path d="M100 43V94" stroke="#fff3d8" stroke-opacity=".6" stroke-width="1.2"/></g>
          <circle class="pz-eje" cx="100" cy="102" r="8"/><circle class="pz-eje-luz" cx="98" cy="100" r="2"/>
        </svg>
        <div class="pz-limites" aria-hidden="true"><span></span><span></span></div>
        <div class="pz-reposo">reposo 60–90</div>
        <div class="pz-lectura"><strong class="pz-numero"></strong><span class="pz-unidad"></span></div>
        <p class="pz-nota"></p>
        <div class="pz-leyenda" aria-hidden="true"><span><i class="pz-tramo-0"></i>Sin estrés <b>&lt;22,2</b></span><span><i class="pz-tramo-1"></i>Moderado <b>22,2–23,3</b></span><span><i class="pz-tramo-2"></i>Severo <b>23,3–25,6</b></span><span><i class="pz-tramo-3"></i>Severo extremo <b>≥25,6</b></span></div>`;
      const buscar = s => el.querySelector(s);
      e = {titulo:buscar('.pz-titulo'), aguja:buscar('.pz-aguja'), numero:buscar('.pz-numero'),
        unidad:buscar('.pz-unidad'), nota:buscar('.pz-nota'), extremos:el.querySelectorAll('.pz-limites span'), raf:0};
      estados.set(el, e);
    }
    const corazon = tipo === 'corazon', min = corazon ? 40 : 14, max = corazon ? 140 : 40;
    const vacio = valor == null || !Number.isFinite(valor), titulo = corazon ? 'Corazón' : 'Calor (THI)';
    el.dataset.tipo = corazon ? 'corazon' : 'calor';
    el.classList.toggle('pz-vacio', vacio);
    e.titulo.textContent = titulo;
    e.extremos[0].textContent = min;
    e.extremos[1].textContent = max;
    e.numero.textContent = vacio ? 'sin revisar' : texto != null ? texto : n(valor, corazon ? 0 : 1);
    e.unidad.textContent = vacio ? '' : corazon ? 'lpm' : 'THI';
    e.nota.textContent = nota;
    e.nota.hidden = !nota;
    const lectura = vacio ? 'sin revisar.' : `${n(valor,corazon ? 0 : 1)}${corazon ? ' latidos por minuto' : ''}.`;
    const referencia = corazon ? 'En reposo, de 60 a 90.' : `${vacio ? '' : `Categoría: ${thiCat(valor)}. `}Umbrales: 22,2, 23,3 y 25,6.`;
    const extra = !vacio && texto != null && String(texto) !== n(valor,corazon ? 0 : 1) ? ` ${texto}.` : '';
    el.setAttribute('aria-label', `${titulo}: ${lectura}${extra} ${referencia}${nota ? ` ${nota}${/[.!?]$/.test(nota) ? '' : '.'}` : ''}`);
    cancelAnimationFrame(e.raf);
    const mover = () => { e.aguja.style.transform = `rotate(${vacio ? -90 : -90 + 180 * (Math.max(min,Math.min(max,valor))-min)/(max-min)}deg)`; };
    e.aguja.style.transition = sinMov() ? 'none' : '';
    if (sinMov()) mover(); else e.raf = requestAnimationFrame(mover);
    return el;
  }

  function carita(gesto) {
    const id = uid();
    const caras = {
      feliz:`<path d="M45 50Q52 45 59 49M69 49Q76 45 83 50"/><path d="M47 61Q53 54 59 61M69 61Q75 54 81 61" stroke-width="3.5"/><path d="M54 88Q64 99 74 88" stroke-width="3"/>`,
      pensativa:`<path d="M45 48Q52 44 59 47M69 51L82 53"/><g fill="#f4d1a0" stroke-width="1.4"><ellipse cx="53" cy="61" rx="6" ry="5"/><ellipse cx="75" cy="62" rx="6" ry="5"/></g><g fill="#302017" stroke="none"><circle cx="56" cy="61" r="3"/><circle cx="78" cy="62" r="3"/></g><path d="M57 92Q64 87 73 90" stroke-width="3"/>`,
      preocupada:`<path d="M45 51L58 46M70 46L83 51" stroke-width="3.4"/><g fill="#f5d5ab" stroke-width="1.5"><ellipse cx="53" cy="62" rx="6" ry="7"/><ellipse cx="75" cy="62" rx="6" ry="7"/></g><g fill="#302017" stroke="none"><ellipse cx="53" cy="63" rx="2.7" ry="4"/><ellipse cx="75" cy="63" rx="2.7" ry="4"/></g><path d="M55 94Q64 83 73 94" stroke-width="3"/>`
    };
    return `<svg class="pz-carita" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="56" height="56" aria-hidden="true" focusable="false">
      <defs><radialGradient id="${id}-pelo" cx=".35" cy=".3" r=".8"><stop stop-color="#c38850"/><stop offset=".55" stop-color="#a45d32"/><stop offset="1" stop-color="#6c3b24"/></radialGradient>
      <linearGradient id="${id}-paja" x2=".4" y2="1"><stop stop-color="#f8dfa0"/><stop offset=".55" stop-color="#dfb564"/><stop offset="1" stop-color="#b3823f"/></linearGradient>
      <linearGradient id="${id}-rojo" x2=".8" y2="1"><stop stop-color="#eb6150"/><stop offset=".5" stop-color="#bd302b"/><stop offset="1" stop-color="#822522"/></linearGradient></defs>
      <ellipse cx="64" cy="121" rx="33" ry="5" fill="#5b321c" opacity=".13"/>
      <path d="M43 47C29 42 13 44 3 54Q12 73 34 63L46 57M85 47C99 42 115 44 125 54Q116 73 94 63L82 57" fill="url(#${id}-pelo)" stroke="#78452c" stroke-width="2"/>
      <path d="M9 55Q23 48 37 53L27 61Q17 63 9 55M119 55Q105 48 91 53L101 61Q111 63 119 55" fill="#c98968"/>
      <path d="M45 96L41 115Q63 128 87 115L83 96" fill="url(#${id}-pelo)"/>
      <path d="M43 98Q64 113 85 98L88 107Q65 124 40 108Z" fill="url(#${id}-rojo)" stroke="#8c2925" stroke-width="1.5"/>
      <path d="M61 109Q47 110 46 125L60 120L65 111Q71 111 80 124L83 115L69 107" fill="url(#${id}-rojo)" stroke="#8c2925" stroke-width="1.5"/>
      <path d="M40 39Q64 27 88 39L88 66C87 88 77 105 64 105S41 88 40 66Z" fill="url(#${id}-pelo)" stroke="#724029" stroke-width="2"/>
      <path d="M62 46Q56 62 54 76M67 46Q72 61 74 75" fill="none" stroke="#e1ab70" stroke-opacity=".28" stroke-width="3"/>
      <path d="M52 76Q64 70 76 76Q82 98 64 101Q46 98 52 76" fill="#c18b5b"/>
      <g stroke="#39251c" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none">${caras[gesto] || caras.feliz}
        <path d="M58 78Q64 75 70 78L66 83H62Z" fill="#553527" stroke-width="1.4"/><path d="M64 83V87" stroke-width="1.7"/></g>
      <path d="M42 31L47 14Q64 5 81 14L88 31" fill="url(#${id}-paja)" stroke="#936c35" stroke-width="2"/>
      <path d="M45 23Q64 29 85 23L88 31Q65 38 42 31Z" fill="#62643b"/>
      <ellipse cx="64" cy="35" rx="52" ry="9" fill="url(#${id}-paja)" stroke="#936c35" stroke-width="2"/>
      <path d="M19 35Q64 45 109 35M50 17L52 22M57 14L59 24M66 14L67 24M75 16L77 23" fill="none" stroke="#a67e40" stroke-width="1.3" opacity=".65"/>
      <path d="M48 14Q62 9 75 13" fill="none" stroke="#fff0bd" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }

  function insignia(i, estado, {mini = false} = {}) {
    i = [0,1,2].includes(i) ? i : 0;
    estado = ['gris','ganada','oro'].includes(estado) ? estado : 'gris';
    const id = uid(), nombre = ['Buen ojo en la mañana','El calor no me engañó','Pedí ayuda a tiempo'][i];
    const estadoTexto = estado === 'gris' ? 'Repite el nivel para ganarla' : estado === 'oro' ? 'Oro' : 'Ganada';
    const ojo = `<path d="M38 91Q63 65 88 91Q63 117 38 91Z" fill="#fff8d9"/><circle cx="63" cy="91" r="10" fill="#a76d2d"/><ellipse cx="63" cy="91" rx="6" ry="3" fill="#513521"/><circle cx="59" cy="87" r="2.2" fill="#fff" stroke="none"/>`;
    const dibujos = [
      `<path d="M39 68H88M45 54L41 50M63 49V44M80 54L84 50"/><path d="M50 68a13 13 0 0 1 26 0" fill="#ef9336"/>${ojo}`,
      `<circle cx="94" cy="56" r="9" fill="#ee9233"/><path d="M94 41v-4M107 48l4-3M108 63l4 2"/><path d="M30 105Q64 76 98 102" stroke="#9b9953" stroke-width="8" opacity=".4"/><path d="M85 69V104" stroke-width="6"/><path d="M65 75Q48 65 61 55Q59 41 73 42Q84 30 95 44Q112 43 106 58Q114 71 98 76Z" fill="#69804b"/>${ojo}`,
      `<path d="M36 55V70a16 16 0 0 0 32 0V55M32 55h8M64 55h8" stroke-width="4.5"/><path d="M52 87v8q0 17 16 17q15 0 15-17V85" stroke-width="4"/><circle cx="83" cy="82" r="7" fill="#b95537"/><path d="M91 109Q103 104 103 94V77a3 3 0 0 0-6 0v9V73a3 3 0 0 0-6 0v13V76a3 3 0 0 0-6 0v16l-4-4q-5-3-6 2l7 13Z" fill="#dfb081" stroke-width="2.8"/>`
    ];
    return `<span class="pz-insignia pz-${estado}${mini ? ' pz-mini' : ''}" role="img" aria-label="${seguro(nombre)}. ${estadoTexto}.">
      <svg class="pz-tag" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 144" width="112" height="126" aria-hidden="true" focusable="false">
        <defs><linearGradient id="${id}-tag" x2=".7" y2="1"><stop stop-color="#fff0a6"/><stop offset=".48" stop-color="#ffd24a"/><stop offset="1" stop-color="#e7a627"/></linearGradient>
        <linearGradient id="${id}-borde" x2="1" y2="1"><stop stop-color="#a66b13"/><stop offset=".25" stop-color="#fff7c2"/><stop offset=".5" stop-color="#d29517"/><stop offset=".75" stop-color="#fff3a3"/><stop offset="1" stop-color="#ac6a11"/></linearGradient></defs>
        <ellipse cx="64" cy="136" rx="42" ry="5" fill="#603817" opacity=".13"/>
        <g class="pz-rayos" stroke="#d8a020" stroke-width="3" stroke-linecap="round"><path d="M7 46L2 41M19 19L14 12M46 9L44 2M82 9L84 2M109 19L114 12M121 46L126 41M9 92L2 94M119 92L126 94"/></g>
        <path class="pz-borde-tag" d="M47 17H81L110 46V121Q110 131 100 131H28Q18 131 18 121V46Z" fill="url(#${id}-tag)" stroke="${estado === 'oro' ? `url(#${id}-borde)` : '#aa741e'}" stroke-width="${estado === 'oro' ? 5 : 2.5}" stroke-linejoin="round"/>
        <path d="M47 23H79L103 48V120Q103 124 99 124H29Q25 124 25 120V48Z" fill="none" stroke="#fff5c1" stroke-opacity=".65" stroke-width="2"/>
        <circle cx="64" cy="34" r="8" fill="#9b691e"/><circle cx="64" cy="33" r="5.2" fill="#604324"/><path d="M59 31Q64 26 69 31" fill="none" stroke="#fff0ad" stroke-width="2"/>
        <circle cx="64" cy="86" r="34" fill="#fff4c4" opacity=".35"/>
        <g class="pz-dibujo-tag" stroke="#604124" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">${dibujos[i]}</g>
        <g class="pz-destellos" fill="#fff9d7" stroke="#b77c14" stroke-width=".8"><path d="M99 15l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/><path d="M22 104l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></g>
      </svg>${mini ? '' : `<span class="pz-nombre-insignia">${nombre}</span><span class="pz-estado-insignia">${estadoTexto}</span>`}</span>`;
  }

  function confeti(el) {
    if (sinMov()) return;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.querySelector(':scope > .pz-confeti')?.remove();
    const capa = document.createElement('span');
    capa.className = 'pz-confeti';
    capa.setAttribute('aria-hidden', 'true');
    const colores = ['#e6b834','#b65d3e','#708657','#c58b53','#fff1c2'];
    for (let i = 0; i < 22; i++) {
      const papel = document.createElement('i');
      papel.style.cssText = `left:${4+Math.random()*92}%;--pz-dx:${Math.random()*100-50}px;--pz-caida:${Math.min(el.clientHeight || 180,640)+40}px;--pz-giro:${Math.random()*540-270}deg;background:${colores[i%colores.length]};animation-delay:${Math.random()*120}ms;${i%3 === 0 ? 'border-radius:50%;width:7px;height:7px' : ''}`;
      capa.append(papel);
    }
    el.append(capa);
    setTimeout(() => capa.remove(), 1400);
  }

  function deslizar({icono = '', etiqueta, alConfirmar}) {
    let confirmado = false, puntero = null, inicioX = 0, inicioY = 0, origen = 0, avance = 0;
    const reducido = sinMov(), el = document.createElement(reducido ? 'button' : 'div');
    el.className = reducido ? 'agua pz-confirmar' : 'pz-deslizar';
    el.setAttribute('aria-label', `Confirmar: ${etiqueta}`);
    if (reducido) { el.type = 'button'; el.textContent = 'Confirmar'; }
    else {
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.innerHTML = `<span class="pz-decision"></span><div class="pz-pista" aria-hidden="true"><span class="pz-instruccion">Desliza para confirmar</span><span class="pz-instruccion pz-instruccion-tinta">Desliza para confirmar</span><span class="pz-recorrido"><span class="pz-avance"></span><span class="pz-manija">${icono || '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16h20M18 8l8 8-8 8"/></svg>'}</span></span></div>`;
      el.querySelector('.pz-decision').textContent = etiqueta;
    }
    const pista = el.querySelector('.pz-pista'), manija = el.querySelector('.pz-manija');
    const mover = p => { avance = Math.max(0,Math.min(1,p)); el.style.setProperty('--pz-p', avance); };
    const liberar = () => {
      const anterior = puntero;
      puntero = null;
      el.classList.remove('pz-arrastrando');
      if (anterior !== null && el.hasPointerCapture(anterior)) el.releasePointerCapture(anterior);
    };
    const confirmar = () => {
      if (confirmado) return;
      confirmado = true;
      if (!reducido) { liberar(); mover(1); el.querySelectorAll('.pz-instruccion').forEach(t => { t.textContent = 'Confirmado'; }); }
      else el.textContent = 'Confirmado';
      el.classList.add('pz-confirmado');
      el.setAttribute('aria-disabled', 'true');
      el.setAttribute('aria-label', `Confirmado: ${etiqueta}`);
      alConfirmar();
    };
    if (reducido) { el.addEventListener('click', confirmar); return el; }
    // La distancia se calcula al tocar; el porcentaje sigue válido al redimensionar.
    el.addEventListener('pointerdown', ev => {
      if (confirmado || puntero !== null || ev.button !== 0 || ev.isPrimary === false || !manija.contains(ev.target)) return;
      const viaje = Math.max(0,pista.clientWidth-72);
      origen = viaje ? Math.max(0,Math.min(1,(manija.getBoundingClientRect().left-pista.getBoundingClientRect().left-pista.clientLeft-8)/viaje)) : 0;
      puntero = ev.pointerId;
      inicioX = ev.clientX; inicioY = ev.clientY;
      el.classList.add('pz-arrastrando');
      mover(origen);
      el.focus({preventScroll:true});
      el.setPointerCapture(puntero);
    });
    el.addEventListener('pointermove', ev => {
      if (ev.pointerId !== puntero || confirmado) return;
      const dx = ev.clientX-inicioX, dy = ev.clientY-inicioY;
      if (Math.abs(dy)>12 && Math.abs(dy)>Math.abs(dx)) { liberar(); mover(0); return; }
      const viaje = Math.max(0,pista.clientWidth-72);
      mover(viaje ? origen+dx/viaje : 0);
    });
    el.addEventListener('pointerup', ev => {
      if (ev.pointerId !== puntero) return;
      const viaje = Math.max(0,pista.clientWidth-72);
      mover(viaje ? origen+(ev.clientX-inicioX)/viaje : 0);
      const aceptar = avance >= .85 && viaje > 0;
      liberar();
      if (aceptar) confirmar(); else mover(0);
    });
    const cancelar = ev => { if (ev.pointerId === puntero) { liberar(); mover(0); } };
    el.addEventListener('pointercancel', cancelar);
    el.addEventListener('lostpointercapture', cancelar);
    el.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') { ev.preventDefault(); confirmar(); }
    });
    el.addEventListener('click', ev => { if (ev.detail === 0) confirmar(); });
    return el;
  }

  Object.assign(window, {medidor, carita, insignia, confeti, deslizar});
})();
