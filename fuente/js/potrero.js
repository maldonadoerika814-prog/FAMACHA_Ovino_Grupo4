/* ====== Mapa interactivo del potrero de El Oro (Ecuador) ====== */
function potrero({ paradas = [], actual = 0, desde } = {}) {
  const uid = "po" + (potrero._n = (potrero._n || 0) + 1) + "_";
  const quieto =
    typeof sinMov === "function"
      ? !!sinMov()
      : typeof matchMedia === "function" &&
        matchMedia("(prefers-reduced-motion:reduce)").matches;

  const esc = s =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const idxAct = Math.max(0, Math.min(2, Number(actual) || 0));
  const tieneDesde =
    desde !== undefined &&
    desde !== null &&
    Number(desde) !== idxAct &&
    Number(desde) >= 0 &&
    Number(desde) <= 2;
  const camina = !quieto && tieneDesde;
  const idxDes = tieneDesde ? Number(desde) : idxAct;

  /* Palmera costera con tronco anillado y copa animada sobre el tope */
  const palmera = (p, x, y, s = 1, inv = 1, ret = "0s") => {
    const tr = inv < 0 ? `translate(${x},${y}) scale(${-s},${s})` : `translate(${x},${y}) scale(${s})`;
    return `<g transform="${tr}">
<ellipse cx="3" cy="2" rx="18" ry="5" fill="#2c4f1d" opacity=".26"/>
<path d="M-3 2 Q-10 -28 -2 -62 L4 -62 Q-2 -28 4 2 Z" fill="url(#${p}tronco)"/>
<path d="M-5 -11 H3 M-6 -23 H2 M-6 -35 H1 M-5 -47 H2" stroke="#5b3b1e" stroke-width="1.2" opacity=".45"/>
<g transform="translate(1,-62)"><g class="po-palma-copa" style="--br:${ret}">
<path d="M0 0 C-14 -14 -32 -12 -44 0 C-29 -4 -14 -3 0 3 Z" fill="#2e7234"/>
<path d="M0 0 C14 -15 33 -13 45 1 C30 -4 14 -3 0 3 Z" fill="#3b893c"/>
<path d="M0 0 C-12 -22 -26 -24 -36 -14 C-22 -14 -11 -9 0 0 Z" fill="#4da146"/>
<path d="M0 0 C11 -22 26 -24 37 -14 C23 -14 11 -9 0 0 Z" fill="#5bb34c"/>
<path d="M0 0 C-20 -4 -33 7 -36 21 C-23 12 -11 6 0 2 Z" fill="#29662f"/>
<path d="M0 0 C20 -3 33 8 36 22 C23 12 11 6 0 2 Z" fill="#347a37"/>
<path d="M0 0 C-5 -20 4 -30 14 -26 C6 -18 3 -9 0 0 Z" fill="#70c257"/>
<circle cx="-3" cy="5" r="3.4" fill="#6b4420"/><circle cx="3" cy="6" r="3.2" fill="#7b5026"/><circle cx="0" cy="3" r="2.9" fill="#593617"/>
</g></g></g>`;
  };

  /* Mata de pasto con flores tropicales opcionales */
  const pasto = (x, y, s = 1, flor = "") =>
    `<g transform="translate(${x},${y}) scale(${s})"><path d="M-7 0 Q-9 -8 -12 -11 Q-6 -7 -4 0 M-2 0 Q-1 -11 0 -14 Q2 -9 2 0 M4 0 Q7 -9 11 -11 Q8 -5 6 0" fill="none" stroke="#3c7a2d" stroke-width="1.8" stroke-linecap="round"/>${flor ? `<circle cx="-8" cy="-10" r="2.2" fill="${flor}"/><circle cx="5" cy="-9" r="1.9" fill="${flor}"/>` : ""}</g>`;

  /* Cerca rústica de madera con postes y sombra proyectada */
  const cerca = (p, x1, y1, x2, y2, postes = 4) => {
    const dx = x2 - x1, dy = y2 - y1;
    let o = `<line x1="${x1}" y1="${y1 + 5}" x2="${x2}" y2="${y2 + 5}" stroke="#2f4a1c" stroke-width="5" opacity=".24" stroke-linecap="round"/>`;
    o += `<line x1="${x1}" y1="${y1 - 12}" x2="${x2}" y2="${y2 - 12}" stroke="#8d6238" stroke-width="3.2" stroke-linecap="round"/>`;
    o += `<line x1="${x1}" y1="${y1 - 5}" x2="${x2}" y2="${y2 - 5}" stroke="#78502b" stroke-width="3" stroke-linecap="round"/>`;
    for (let i = 0; i < postes; i++) {
      const t = postes === 1 ? 0 : i / (postes - 1);
      const px = +(x1 + dx * t).toFixed(1), py = +(y1 + dy * t).toFixed(1);
      o += `<rect x="${(px - 2.3).toFixed(1)}" y="${(py - 19).toFixed(1)}" width="4.6" height="21" rx="1.6" fill="url(#${p}mad)" stroke="#523318" stroke-width=".7"/>`;
    }
    return `<g>${o}</g>`;
  };

  /* Bebedero con agua fresca y brillo */
  const bebedero = (p, x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">
<ellipse cx="0" cy="11" rx="26" ry="7" fill="#2c491a" opacity=".28"/>
<path d="M-24 -2 L-21 10 Q0 14 21 10 L24 -2 Z" fill="url(#${p}piedra)" stroke="#5e5246" stroke-width="1"/>
<ellipse cx="0" cy="-2" rx="24" ry="7.5" fill="#9c9082" stroke="#5e5246" stroke-width="1"/>
<ellipse cx="0" cy="-2" rx="20" ry="5.4" fill="url(#${p}agua)"/>
<path d="M-11 -3 Q-2 -5 8 -2.5 M-6 .5 Q3 -.5 11 .5" fill="none" stroke="#e4f9ff" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
<path d="M-25 -7 V-2 M-25 -7 H-18" fill="none" stroke="#667178" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="-17.5" cy="-4.5" r="1.4" fill="#9de5ff"/>
</g>`;

  /* Ramada con techo de palma y sombra fresca */
  const ramada = (p, x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">
<ellipse cx="4" cy="19" rx="54" ry="15" fill="#203b17" opacity=".36"/>
<rect x="-39" y="-20" width="5.2" height="39" rx="1.8" fill="url(#${p}mad)"/>
<rect x="33" y="-20" width="5.2" height="39" rx="1.8" fill="url(#${p}mad)"/>
<rect x="-25" y="-17" width="4.2" height="30" rx="1.5" fill="#5e3d1e"/>
<rect x="20" y="-17" width="4.2" height="30" rx="1.5" fill="#5e3d1e"/>
<line x1="-42" y1="-16" x2="42" y2="-16" stroke="#5c3a1a" stroke-width="4" stroke-linecap="round"/>
<path d="M-52 -13 L-36 -44 Q0 -50 36 -44 L52 -13 Q0 -6 -52 -13 Z" fill="url(#${p}palma)" stroke="#6c4920" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M-44 -16 L-30 -42 M-32 -14 L-20 -44 M-18 -13 L-10 -45 M-4 -12 L0 -46 M10 -12 L10 -45 M24 -13 L21 -44 M37 -15 L31 -42" stroke="#785124" stroke-width="1.15" opacity=".48"/>
<path d="M-48 -14 Q-36 -9 -24 -13 Q-12 -8 0 -12 Q12 -8 24 -13 Q36 -9 48 -14" fill="none" stroke="#e4c27d" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>
</g>`;

  /* Oveja Pelibuey de fondo: pelo corto, cuerpo ovalado largo, cuello, cara alargada, patas finas y largas; nada de lana ni blanco */
  const oveja = (p, x, y, s, dir, tono, pasta, pd, pr, md, mr) => {
    const pelaje = tono === "osc" ? `url(#${p}pelOsc)` : tono === "cla" ? `url(#${p}pelCla)` : `url(#${p}pelMed)`;
    const pata = tono === "osc" ? "#562a14" : tono === "cla" ? "#a35526" : "#82401b";
    const pataF = tono === "osc" ? "#3e1d0d" : tono === "cla" ? "#773c18" : "#5e2d13";
    const borde = tono === "osc" ? "#331709" : "#4f2610";
    const luz = tono === "osc" ? "#aa6a3e" : tono === "cla" ? "#e5a364" : "#d08247";
    const hoc = tono === "osc" ? "#b6885b" : "#d6a979";
    const inv = dir < 0 ? `scale(${-s},${s})` : `scale(${s})`;
    const cab = pasta
      ? `<g class="po-cab-p" style="--pd:${pd};--pr:${pr}">
<path d="M7.5 -12.5 C12.5 -10 17.5 -3.5 20.2 2.8 C22.2 6.8 23.6 10.6 22.8 13 C22 14.3 19.4 13.8 18.2 12 C16.2 9.2 14.6 5.6 12.6 2.2 C10.6 -.8 8 -2.8 6.5 -4.2 Z" fill="${pelaje}"/>
<path d="M20.8 8.2 C22.3 10.4 23 12 22.6 13 C22 14 19.6 13.6 18.6 12.2 C19.3 10.5 20 9.2 20.8 8.2 Z" fill="${hoc}"/>
<path d="M8.5 -12.2 C13 -9.5 17.6 -3.5 20.2 2.8 C22.2 6.8 23.6 10.6 22.8 13 C22 14.3 19.4 13.8 18.2 12 C16.2 9.2 14.6 5.6 12.6 2.2 C11.2 -.2 9.4 -2 7.8 -3.4" fill="none" stroke="${borde}" stroke-width=".85" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M18.4 1.6 C15.8 -.2 12.6 -.4 10.8 1 C12.4 3 15.6 3.5 18.4 3 Z" fill="${pata}" stroke="${borde}" stroke-width=".65" stroke-linejoin="round"/>
<circle cx="19.6" cy="7" r="1" fill="#1c1008"/>
</g>`
      : `<g class="po-cab" style="--pd:${pd};--pr:${pr}">
<path d="M6 -14.2 C9.5 -18.2 12.2 -21.8 14.6 -23.2 C18.2 -23.6 22.4 -20.5 25 -17.2 C25.6 -15.8 24.2 -14.4 22.2 -14.8 C19.6 -15.3 17.2 -16 15.4 -15.6 C14 -12 12.6 -8.4 10.5 -5.2 L5.5 -8.5 Z" fill="${pelaje}"/>
<path d="M20.4 -20.2 C22.4 -18.8 24.2 -17.4 24.8 -16.4 C25.2 -15.4 23.9 -14.5 22.2 -14.9 C20.8 -15.3 19.8 -16.1 19.6 -17.2 C20 -18.3 20.3 -19.2 20.4 -20.2 Z" fill="${hoc}"/>
<path d="M6.8 -14.5 C9.8 -18.4 12.4 -21.8 14.6 -23.2 C18.2 -23.6 22.4 -20.5 25 -17.2 C25.6 -15.8 24.2 -14.4 22.2 -14.8 C19.6 -15.3 17.2 -16 15.4 -15.6 C14 -12.2 12.8 -8.8 11.2 -5.8" fill="none" stroke="${borde}" stroke-width=".85" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M14.4 -21 C11.2 -21.4 7.6 -20.2 5.6 -18.2 C7.6 -16.8 11 -17.4 14.2 -19.2 Z" fill="${pata}" stroke="${borde}" stroke-width=".65" stroke-linejoin="round"/>
<circle cx="19.2" cy="-18.7" r="1" fill="#1c1008"/>
</g>`;
    return `<g transform="translate(${x},${y}) ${inv}" class="po-ov${dir < 0 ? " po-ov-izq" : ""}"><g class="po-ov-mov" style="--md:${md};--mr:${mr}">
<ellipse cx="0" cy="14.2" rx="17.5" ry="3.6" fill="#2c491b" opacity=".25"/>
<path d="M-13.2 -3.5 L-9.4 -3 L-13.2 5.5 L-13.6 13.4 L-15.4 13.4 L-15.6 5.5 Z" fill="${pataF}" stroke="${borde}" stroke-width=".65" stroke-linejoin="round"/>
<path d="M4.2 -3 L7.4 -2.8 L6.6 5.5 L6.2 13.4 L4.4 13.4 L4.6 5.5 Z" fill="${pataF}" stroke="${borde}" stroke-width=".65" stroke-linejoin="round"/>
<path d="M-15.6 12.5 H-13.3 L-12.8 14.2 H-15.6 Z M4.2 12.5 H6.4 L6.9 14.2 H4.2 Z" fill="#261308"/>
<path d="M-16.2 -10.5 C-19.6 -8.5 -20.8 -4.4 -19.2 -1" fill="none" stroke="${pata}" stroke-width="2" stroke-linecap="round"/>
<path d="M-17 -9 C-17 -15.2 -9 -17.5 1.2 -16.8 C9.8 -16.2 13.8 -12.4 13 -6.2 C11.8 -.8 -7.2 -.2 -13.6 -3.5 C-16.4 -5 -17 -7 -17 -9 Z" fill="${pelaje}" stroke="${borde}" stroke-width=".9"/>
<path d="M-13.5 -13.2 C-7 -15.8 2 -15.8 9.6 -14 C6 -11.5 -5 -11.4 -13 -11.4 Z" fill="${luz}" opacity=".45"/>
<path d="M-12 -4.2 C-5 -1.4 5 -1.4 11.2 -4.5 C9.4 -1.2 -4 -.6 -12 -3.4 Z" fill="#3a1909" opacity=".38"/>
<path d="M-12 -6.5 C-9 -6 -7.2 -4.2 -7.8 -1.5 L-10.2 5.8 L-9 13.8 L-10.9 13.8 L-12.5 5.8 L-13.2 -3.8 Z" fill="${pata}"/>
<path d="M-13.2 -3.8 L-12.5 5.8 L-10.9 13.8 M-9 13.8 L-10.2 5.8 L-7.8 -1.5" fill="none" stroke="${borde}" stroke-width=".75" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M7.2 -5.8 C9.8 -5.4 11 -3.8 10.6 -1.2 L10.8 5.8 L12.2 13.8 L10.3 13.8 L8.8 5.8 L7.8 -2.8 Z" fill="${pata}"/>
<path d="M7.8 -2.8 L8.8 5.8 L10.3 13.8 M12.2 13.8 L10.8 5.8 L10.6 -1.2" fill="none" stroke="${borde}" stroke-width=".75" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M-11.1 12.8 H-8.8 L-8.3 14.5 H-11.1 Z M10.1 12.8 H12.4 L13 14.5 H10.1 Z" fill="#261308"/>
${cab}${pasta ? `<path d="M21 14.6 Q22.5 11.2 24 9.6 M23.5 14.6 Q25 11.6 26.5 10.6" fill="none" stroke="#3c7a2d" stroke-width="1.3" stroke-linecap="round"/>` : ""}
</g></g>`;
  };

  /* Doña Lana de perfil: Pelibuey café rojizo con luz/sombra, cuello erguido, cara alargada, hocico claro, oreja caída, sombrero de paja con cinta verde y pañuelo rojo */
  const donaLana = (p, dir = 1, escala = 1) => `<g transform="scale(${dir * escala},${escala})">
<ellipse cx="0" cy="2.2" rx="33" ry="6.5" fill="#283d14" opacity=".32"/>
<g class="po-lana-cuerpo">
<g class="po-pata-b"><path d="M-24 -36 L-16.8 -34 L-22.8 -17 L-23.6 -2 L-26.8 -2 L-27.5 -17 Z" fill="#773b1a" stroke="#4a230e" stroke-width=".9" stroke-linejoin="round"/><path d="M-27.2 -3.2 H-23.2 L-22.2 1 H-27.2 Z" fill="#2a150a"/></g>
<g class="po-pata-b"><path d="M7.5 -34 L13.8 -33 L11.2 -16 L10.2 -2 L7 -2 L7.6 -16 Z" fill="#773b1a" stroke="#4a230e" stroke-width=".9" stroke-linejoin="round"/><path d="M6.8 -3.2 H10.6 L11.6 1 H6.8 Z" fill="#2a150a"/></g>
<path class="po-lana-cola" d="M-32 -48.5 C-38 -45 -40 -37.5 -37.4 -31.2 C-35.2 -31.2 -33.8 -36.8 -30.8 -42.5 Z" fill="#9e5023" stroke="#532710" stroke-width=".95" stroke-linejoin="round"/>
<path d="M-33 -47.5 C-33 -56.5 -23 -59.5 -11 -58.5 C0 -57.5 9 -59.2 17 -56.8 C24.2 -54.5 26.8 -46 24.4 -36.5 C21.2 -28.8 10.8 -26.8 -3.2 -27.8 C-13.2 -28.4 -20.8 -29.8 -25.8 -34 C-31.2 -38.4 -33.8 -42.8 -33 -47.5 Z" fill="url(#${p}lana)" stroke="#542810" stroke-width="1.2"/>
<path d="M-28 -53.2 C-18.5 -57.5 -5 -56.5 13 -55.4 C7 -50.8 -11 -50.8 -26 -49.2 Z" fill="#f2b676" opacity=".48"/>
<path d="M-24 -35.2 C-15.5 -29.8 4.5 -27.8 20.8 -33.2 C17.2 -27.8 4 -26.8 -9 -28 C-18 -29 -23 -31.2 -26 -34.8 Z" fill="#5d280e" opacity=".48"/>
<g class="po-pata-a"><path d="M-23.8 -42 C-17.8 -41.5 -13.2 -37.5 -13.8 -30.2 L-17.6 -17.2 L-15.6 -2 L-19.2 -2 L-21.8 -17.2 L-24.2 -33.8 Z" fill="#ad5826"/><path d="M-24.2 -33.8 L-21.8 -17.2 L-19.2 -2 M-15.6 -2 L-17.6 -17.2 L-13.8 -30.2" fill="none" stroke="#542810" stroke-width=".95" stroke-linecap="round" stroke-linejoin="round"/><path d="M-19.6 -3.2 H-15.2 L-14 1.5 H-19.6 Z" fill="#291409"/></g>
<g class="po-pata-a"><path d="M11.6 -39.5 C16.6 -39 20.5 -35 19.2 -28.5 L19.8 -15.5 L22.2 -2 L18.6 -2 L16 -15.5 L13.4 -31.5 Z" fill="#b45e29"/><path d="M13.4 -31.5 L16 -15.5 L18.6 -2 M22.2 -2 L19.8 -15.5 L19.2 -28.5" fill="none" stroke="#542810" stroke-width=".95" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.2 -3.2 H22.6 L23.8 1.5 H18.2 Z" fill="#291409"/></g>
<path d="M9.5 -55.8 C13.5 -62.5 16.5 -69.5 19.8 -75 L28.8 -67.5 C26.6 -58.5 25 -48.5 22.8 -39.5 C16.8 -39.5 11.2 -46.5 9.5 -55.8 Z" fill="url(#${p}lanaCue)"/>
<path d="M10.4 -56.4 C14.2 -63 16.8 -69.8 19.8 -75 M28.8 -67.5 C26.8 -58.8 25.2 -49.5 23.4 -41" fill="none" stroke="#542810" stroke-width="1.15" stroke-linecap="round"/>
<path d="M13.2 -61.5 C18.5 -58.5 23.8 -56.5 27.6 -57.5 L26 -50.8 C21 -49.8 15.6 -51.8 11.8 -54.8 Z" fill="url(#${p}rojo)" stroke="#6e0e18" stroke-width="1" stroke-linejoin="round"/>
<path d="M14.2 -58.4 Q20.4 -55.5 26 -56" fill="none" stroke="#ff7c86" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>
<g class="po-panuelo-col"><path d="M25.5 -52.2 L33.2 -38.5 L27.2 -40.5 L23.2 -50.2 Z" fill="#dc2638" stroke="#6e0e18" stroke-width=".95" stroke-linejoin="round"/><path d="M23.4 -51.2 L21.2 -38 L17.2 -42 L20.8 -51.2 Z" fill="#ab1524" stroke="#6e0e18" stroke-width=".95" stroke-linejoin="round"/><ellipse cx="24.4" cy="-51.8" rx="3.2" ry="2.7" fill="#e63042" stroke="#6e0e18" stroke-width=".9"/></g>
<path d="M19.5 -76 C24.8 -78.2 31.2 -76.2 36.2 -72 C40.4 -68.6 44.5 -64.8 45.4 -61.8 C45.8 -59.2 43.2 -57.8 40.2 -58.8 C34.8 -60.2 29 -62.2 24 -63.8 C19.8 -65.2 17.5 -71 19.5 -76 Z" fill="url(#${p}lanaCue)" stroke="#542810" stroke-width="1.15" stroke-linejoin="round"/>
<path d="M32.5 -73.8 C36.5 -71.8 41.2 -67.8 44.2 -63.5 C45.2 -61.2 43.2 -58.6 39.8 -59.4 C36.2 -60.4 33.4 -62.2 32.5 -65.2 C32.8 -68.4 33 -71.2 32.5 -73.8 Z" fill="#e8c79d" opacity=".72"/>
<path d="M36.5 -70.6 C40 -67.6 44 -64.2 44.9 -61.6 C45.2 -59.6 43.1 -58.4 40.4 -59.2 C37.8 -60 36 -61.2 35.4 -63 C36.4 -65.6 36.8 -68.2 36.5 -70.6 Z" fill="#f5e6cf"/>
<path d="M43 -62.2 C42 -62 41.6 -61 42.4 -60.4" fill="none" stroke="#3a2012" stroke-width="1.35" stroke-linecap="round"/>
<path d="M43.6 -59.4 Q40.8 -59.3 38.4 -60.4" fill="none" stroke="#5a331d" stroke-width="1" stroke-linecap="round"/>
<ellipse cx="30.8" cy="-69.8" rx="2.6" ry="2.1" transform="rotate(14 30.8 -69.8)" fill="#fff8ec" stroke="#4f2710" stroke-width=".75"/>
<circle cx="31.2" cy="-69.8" r="1.6" fill="#1d1108"/><circle cx="31.8" cy="-70.4" r=".55" fill="#fff"/>
<path d="M18.2 -68.2 L20.8 -67.8 L21.4 -62.6 L17.2 -63 Z" fill="#ffc526" stroke="#6c4900" stroke-width=".85" stroke-linejoin="round"/>
<path d="M22.8 -72 C17.6 -72.8 11.2 -70.5 7.4 -66.2 C10.6 -64 16.4 -65.2 22.4 -68.6 Z" fill="#9c4f22" stroke="#532810" stroke-width="1" stroke-linejoin="round"/>
<path d="M20.4 -70 C16.4 -70 12.4 -68.8 10 -66.8 C13 -66 16.8 -66.8 20.4 -68.5 Z" fill="#d9a57c" opacity=".75"/>
<g transform="translate(25,-77.5) rotate(-10)"><ellipse cx="0" cy="2.2" rx="16.5" ry="4.2" fill="#9e6f24" stroke="#6e4b14" stroke-width="1"/><ellipse cx="0" cy="1.2" rx="16.2" ry="3.7" fill="url(#${p}paja)" stroke="#7a5418" stroke-width=".95"/><path d="M-9.2 .8 L-6.8 -9.5 Q0 -12.2 6.8 -9.5 L9.2 .8 Q0 2.8 -9.2 .8 Z" fill="url(#${p}paja)" stroke="#7a5418" stroke-width="1" stroke-linejoin="round"/><path d="M-8.7 -1.2 Q0 1.2 8.7 -1.2 L8 -4.8 Q0 -2.4 -8 -4.8 Z" fill="#1e623a" stroke="#123d24" stroke-width=".75"/><path d="M-5.2 -7.8 Q0 -9.4 5.2 -7.8 M-6.4 -5.8 Q0 -7.2 6.4 -5.8" fill="none" stroke="#fff4cb" stroke-width="1.1" stroke-linecap="round" opacity=".72"/></g>
</g></g>`;

  /* Hito del camino para cada parada */
  const hito = (x, y, est, esAct) => {
    const col = est === "hecha" ? "#2c8251" : est === "cerrada" ? "#8c9792" : "#d88a0c";
    const cen = est === "hecha" ? "#dff5e7" : est === "cerrada" ? "#dde3e0" : "#fff4cc";
    return `<g transform="translate(${x},${y})">${esAct ? `<circle r="15" fill="none" stroke="#ffe175" stroke-width="3" class="po-pulso"/>` : ""}<circle r="11.5" fill="${cen}" stroke="${col}" stroke-width="3"/><circle r="4.5" fill="${col}"/></g>`;
  };

  /* Ruta entre desde y actual sobre la curva S */
  const rutaCamino = (ori, des, s01, s12, s10, s21) => {
    if (ori === 0 && des === 1) return s01;
    if (ori === 1 && des === 2) return s12;
    if (ori === 0 && des === 2) return s01 + " " + s12.replace(/^M[^C]+/, "");
    if (ori === 1 && des === 0) return s10;
    if (ori === 2 && des === 1) return s21;
    return s21 + " " + s10.replace(/^M[^C]+/, "");
  };

  /* Doña Lana fija o recorriendo el camino en 2,2 s */
  const bloqueLana = (pref, idRuta, pts, dirFin, dirCam, escL) => {
    const pt = pts[idxAct];
    if (!camina) return `<g class="po-lana" transform="translate(${pt[0]},${pt[1]})">${donaLana(pref, dirFin, escL)}</g>`;
    return `<g class="po-lana po-caminando"><animateMotion dur="2.2s" begin="0.08s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.32 0.02 0.25 1"><mpath href="#${idRuta}"/></animateMotion>${donaLana(pref, dirCam, escL)}</g>`;
  };

  /* Degradados únicos por SVG e instancia */
  const defs = p => `<defs>
<linearGradient id="${p}cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#69bce4"/><stop offset="68%" stop-color="#bde5f0"/><stop offset="100%" stop-color="#f3eed2"/></linearGradient>
<linearGradient id="${p}cieloH" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#f5d9a8"/><stop offset="32%" stop-color="#7bc8ea"/><stop offset="68%" stop-color="#87d0ee"/><stop offset="100%" stop-color="#f4c48a"/></linearGradient>
<linearGradient id="${p}mar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#237ca8"/><stop offset="55%" stop-color="#3da1c7"/><stop offset="100%" stop-color="#74cad8"/></linearGradient>
<linearGradient id="${p}prado" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#89bd53"/><stop offset="48%" stop-color="#7db94d"/><stop offset="100%" stop-color="#5a9840"/></linearGradient>
<linearGradient id="${p}camino" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e3c089"/><stop offset="50%" stop-color="#cfa468"/><stop offset="100%" stop-color="#bd8f52"/></linearGradient>
<linearGradient id="${p}tronco" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#9e6d3d"/><stop offset="60%" stop-color="#7c5128"/><stop offset="100%" stop-color="#5d3a1a"/></linearGradient>
<linearGradient id="${p}mad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#a27241"/><stop offset="100%" stop-color="#6b4522"/></linearGradient>
<linearGradient id="${p}palma" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d8b068"/><stop offset="55%" stop-color="#b48640"/><stop offset="100%" stop-color="#875f28"/></linearGradient>
<linearGradient id="${p}piedra" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b3a799"/><stop offset="100%" stop-color="#7b7064"/></linearGradient>
<linearGradient id="${p}agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#48b3dc"/><stop offset="100%" stop-color="#8ee2f7"/></linearGradient>
<linearGradient id="${p}lana" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e39752"/><stop offset="28%" stop-color="#c97134"/><stop offset="68%" stop-color="#a24e20"/><stop offset="100%" stop-color="#6e3112"/></linearGradient>
<linearGradient id="${p}lanaCue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#df914d"/><stop offset="55%" stop-color="#be662c"/><stop offset="100%" stop-color="#8c421a"/></linearGradient>
<linearGradient id="${p}pelCla" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d88f50"/><stop offset="62%" stop-color="#b4632c"/><stop offset="100%" stop-color="#83421a"/></linearGradient>
<linearGradient id="${p}pelMed" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#be6b35"/><stop offset="62%" stop-color="#964a1f"/><stop offset="100%" stop-color="#693012"/></linearGradient>
<linearGradient id="${p}pelOsc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8d4d27"/><stop offset="62%" stop-color="#6a3417"/><stop offset="100%" stop-color="#48210d"/></linearGradient>
<linearGradient id="${p}paja" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fae49d"/><stop offset="55%" stop-color="#dfba63"/><stop offset="100%" stop-color="#b68532"/></linearGradient>
<linearGradient id="${p}rojo" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e52d3f"/><stop offset="100%" stop-color="#9d1322"/></linearGradient>
<radialGradient id="${p}luzMan" cx="16%" cy="86%" r="48%"><stop offset="0%" stop-color="#fff0a8" stop-opacity=".44"/><stop offset="100%" stop-color="#fff0a8" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}luzSol" cx="62%" cy="52%" r="40%"><stop offset="0%" stop-color="#fff9c4" stop-opacity=".46"/><stop offset="100%" stop-color="#fff9c4" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}luzTar" cx="22%" cy="22%" r="44%"><stop offset="0%" stop-color="#f7b35d" stop-opacity=".34"/><stop offset="100%" stop-color="#f7b35d" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}luzHM" cx="18%" cy="56%" r="32%"><stop offset="0%" stop-color="#fff0a8" stop-opacity=".42"/><stop offset="100%" stop-color="#fff0a8" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}luzHS" cx="50%" cy="62%" r="32%"><stop offset="0%" stop-color="#fff9c4" stop-opacity=".46"/><stop offset="100%" stop-color="#fff9c4" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}luzHT" cx="83%" cy="52%" r="32%"><stop offset="0%" stop-color="#f7b35d" stop-opacity=".40"/><stop offset="100%" stop-color="#f7b35d" stop-opacity="0"/></radialGradient>
</defs>`;

  const est = i => (paradas[i] && paradas[i].estado) || "cerrada";

  /* ====== SVG VERTICAL (celulares < 900 px) ====== */
  const pv = uid + "v";
  const ptsV = [[66, 456], [346, 306], [66, 192]];
  const v01 = "M66 456 C158 424 292 372 346 306";
  const v12 = "M346 306 C324 246 192 222 66 192";
  const v10 = "M346 306 C292 372 158 424 66 456";
  const v21 = "M66 192 C192 222 324 246 346 306";
  const rutaV = rutaCamino(idxDes, idxAct, v01, v12, v10, v21);
  const dirV = idxAct === 1 ? -1 : 1;
  const dirCamV = idxAct === 1 || (idxDes === 0 && idxAct === 2) ? 1 : -1;

  const svgV = `<svg class="po-svg po-svg-v" viewBox="0 0 412 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
${defs(pv)}
<rect width="412" height="106" fill="url(#${pv}cielo)"/>
<g fill="#fff" opacity=".72"><ellipse cx="92" cy="24" rx="28" ry="9"/><ellipse cx="112" cy="22" rx="18" ry="7"/><ellipse cx="308" cy="28" rx="34" ry="9"/><ellipse cx="286" cy="27" rx="18" ry="6"/></g>
<rect y="54" width="412" height="44" fill="url(#${pv}mar)"/>
<path d="M126 67 H168 M218 73 H276 M164 81 H228" stroke="#c8f0fb" stroke-width="1.6" stroke-linecap="round" opacity=".68"/>
<path d="M-8 66 Q58 34 146 58 Q194 69 242 64 Q316 32 420 56 V96 H-8 Z" fill="#528e67"/>
<path d="M-8 82 Q72 52 174 78 Q254 88 336 62 Q378 52 420 68 V104 H-8 Z" fill="#63a454"/>
<path d="M114 82 Q196 89 294 82" fill="none" stroke="#e5f8fb" stroke-width="2" stroke-linecap="round" opacity=".65"/>
<path d="M-8 92 Q122 76 236 90 Q332 98 420 84 V526 H-8 Z" fill="url(#${pv}prado)"/>
<path d="M-8 192 Q126 168 264 198 Q348 214 420 186 V345 Q280 374 148 342 Q64 324 -8 346 Z" fill="#88c250" opacity=".46"/>
<path d="M-8 348 Q128 326 276 356 Q356 372 420 350 V526 H-8 Z" fill="#66a646" opacity=".52"/>
<rect y="90" width="412" height="430" fill="url(#${pv}luzTar)"/><rect y="90" width="412" height="430" fill="url(#${pv}luzSol)"/><rect y="90" width="412" height="430" fill="url(#${pv}luzMan)"/>
${cerca(pv, 162, 108, 386, 106, 6)}
${palmera(pv, 34, 118, .88, 1, "0s")}${palmera(pv, 384, 114, .92, -1, "-2.1s")}${palmera(pv, 184, 104, .64, 1, "-1.2s")}${palmera(pv, 388, 382, .8, -1, "-3.4s")}
<path d="M56 526 C68 484 76 454 88 436 C160 414 288 368 326 286 C318 234 198 220 88 156 C66 142 70 122 112 112" fill="none" stroke="#8e6539" stroke-width="38" stroke-linecap="round" opacity=".55"/>
<path d="M56 526 C68 484 76 454 88 436 C160 414 288 368 326 286 C318 234 198 220 88 156 C66 142 70 122 112 112" fill="none" stroke="url(#${pv}camino)" stroke-width="31" stroke-linecap="round"/>
<path d="M58 522 C70 482 78 452 88 436 C160 414 288 368 326 286 C318 234 198 220 88 156" fill="none" stroke="#ecd2a2" stroke-width="11" stroke-dasharray="1 18" stroke-linecap="round" opacity=".55"/>
<path id="${pv}rut" d="${rutaV}" fill="none"/>
${ramada(pv, 90, 130, 1.02)}${bebedero(pv, 246, 224, .84)}
${cerca(pv, 304, 248, 398, 262, 4)}${cerca(pv, 310, 326, 398, 314, 4)}
${cerca(pv, 20, 394, 122, 382, 4)}${cerca(pv, 20, 474, 122, 488, 4)}
${pasto(146, 198, .9, "#e84c3d")}${pasto(244, 174, .85)}${pasto(346, 196, .95, "#ffd24c")}${pasto(64, 294, .9)}${pasto(174, 336, .95, "#e84c3d")}${pasto(262, 394, .85)}${pasto(148, 480, .95, "#ffd24c")}${pasto(352, 476, .9)}
${oveja(pv, 344, 194, .92, -1, "osc", true, "5.2s", "-1.1s", "9.6s", "-2.4s")}
${oveja(pv, 276, 188, .86, 1, "cla", true, "5.8s", "-2.9s", "8.8s", "-.9s")}
${oveja(pv, 48, 344, .94, 1, "med", false, "6.4s", "-2.2s", "8.4s", "-1.5s")}
${oveja(pv, 150, 352, .98, 1, "osc", true, "4.9s", "-.4s", "9.2s", "-3.4s")}
${oveja(pv, 224, 348, .92, -1, "cla", false, "7.2s", "-3.6s", "8.9s", "-2.1s")}
${hito(88, 436, est(0), idxAct === 0)}${hito(326, 286, est(1), idxAct === 1)}${hito(88, 156, est(2), idxAct === 2)}
${bloqueLana(pv, `${pv}rut`, ptsV, dirV, dirCamV, 1.02)}
</svg>`;

  /* ====== SVG HORIZONTAL (pantallas >= 900 px) ====== */
  const ph = uid + "h";
  const ptsH = [[185, 304], [500, 404], [815, 304]];
  const h01 = "M185 304 C295 274 375 402 500 404";
  const h12 = "M500 404 C625 406 705 288 815 304";
  const h10 = "M500 404 C375 402 295 274 185 304";
  const h21 = "M815 304 C705 288 625 406 500 404";
  const rutaH = rutaCamino(idxDes, idxAct, h01, h12, h10, h21);
  const dirCamH = idxAct >= idxDes ? 1 : -1;

  const svgH = `<svg class="po-svg po-svg-h" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
${defs(ph)}
<rect width="1000" height="142" fill="url(#${ph}cieloH)"/>
<g fill="#fff" opacity=".72"><ellipse cx="180" cy="36" rx="46" ry="12"/><ellipse cx="215" cy="33" rx="28" ry="9"/><ellipse cx="520" cy="30" rx="52" ry="13"/><ellipse cx="790" cy="40" rx="44" ry="11"/></g>
<rect y="74" width="1000" height="62" fill="url(#${ph}mar)"/>
<path d="M310 92 H385 M468 98 H562 M612 90 H680 M415 110 H515" stroke="#ccf2fc" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<path d="M-10 88 Q125 36 296 82 Q365 98 420 96 Q560 98 665 82 Q820 34 1010 74 V134 H-10 Z" fill="#4f8b65"/>
<path d="M-10 112 Q165 66 340 108 Q505 126 676 104 Q840 62 1010 98 V142 H-10 Z" fill="#63a454"/>
<path d="M315 114 Q496 125 685 112" fill="none" stroke="#e6f8fb" stroke-width="2.4" stroke-linecap="round" opacity=".68"/>
<path d="M-10 124 Q245 102 510 124 Q760 140 1010 112 V510 H-10 Z" fill="url(#${ph}prado)"/>
<path d="M-10 250 Q260 218 525 256 Q775 288 1010 238 V510 H-10 Z" fill="#6ca948" opacity=".48"/>
<rect y="110" width="1000" height="390" fill="url(#${ph}luzHM)"/><rect y="110" width="1000" height="390" fill="url(#${ph}luzHS)"/><rect y="110" width="1000" height="390" fill="url(#${ph}luzHT)"/>
${cerca(ph, 26, 166, 290, 158, 7)}${cerca(ph, 332, 160, 675, 162, 8)}${cerca(ph, 715, 160, 976, 152, 6)}
${palmera(ph, 54, 178, 1.15, 1, "0s")}${palmera(ph, 308, 164, .92, -1, "-1.5s")}${palmera(ph, 698, 164, .96, 1, "-2.8s")}${palmera(ph, 948, 180, 1.18, -1, "-.9s")}
<path d="M-12 342 C58 340 118 292 185 276 C295 250 375 372 500 374 C625 376 705 262 815 274 C895 282 955 256 1016 244" fill="none" stroke="#8e6539" stroke-width="46" stroke-linecap="round"/>
<path d="M-12 342 C58 340 118 292 185 276 C295 250 375 372 500 374 C625 376 705 262 815 274 C895 282 955 256 1016 244" fill="none" stroke="url(#${ph}camino)" stroke-width="38" stroke-linecap="round"/>
<path d="M-8 342 C58 340 118 292 185 276 C295 250 375 372 500 374 C625 376 705 262 815 274 C895 282 955 256 1010 244" fill="none" stroke="#ecd2a2" stroke-width="13" stroke-dasharray="1 22" stroke-linecap="round" opacity=".55"/>
<path id="${ph}rut" d="${rutaH}" fill="none"/>
${cerca(ph, 98, 226, 258, 214, 5)}${cerca(ph, 405, 314, 595, 314, 5)}${bebedero(ph, 618, 344, 1.05)}${ramada(ph, 825, 226, 1.38)}
${pasto(95, 310, 1.05, "#e84c3d")}${pasto(295, 326, 1)}${pasto(372, 434, 1.1, "#ffd24c")}${pasto(615, 434, 1.05, "#e84c3d")}${pasto(718, 216, .95)}${pasto(918, 324, 1.05, "#ffd24c")}
${oveja(ph, 70, 206, 1.06, 1, "cla", true, "5.1s", "-.7s", "8.5s", "-1.2s")}
${oveja(ph, 294, 214, 1.04, -1, "osc", false, "7.3s", "-2.4s", "9.1s", "-3.1s")}
${oveja(ph, 386, 424, 1.2, 1, "med", true, "4.8s", "-3.5s", "7.9s", "-.6s")}
${oveja(ph, 616, 426, 1.18, -1, "osc", false, "6.7s", "-1.9s", "8.8s", "-2.8s")}
${oveja(ph, 706, 224, 1.06, 1, "med", true, "5.5s", "-4.2s", "9.8s", "-1.6s")}
${oveja(ph, 932, 224, 1.1, -1, "cla", false, "6.2s", "-2.1s", "7.4s", "-3.7s")}
${hito(185, 276, est(0), idxAct === 0)}${hito(500, 374, est(1), idxAct === 1)}${hito(815, 274, est(2), idxAct === 2)}
${bloqueLana(ph, `${ph}rut`, ptsH, 1, dirCamH, 1.26)}
</svg>`;

  /* Iconos inline para estado de cada botón */
  const icoCandado = `<svg class="po-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="9" width="12" height="9" rx="2.2" fill="currentColor" fill-opacity=".14"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9"/><circle cx="10" cy="13.5" r="1.2" fill="currentColor" stroke="none"/></svg>`;
  const icoCheck = `<svg class="po-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5 8 14.5 16 6"/></svg>`;
  const icoPin = `<svg class="po-ico" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2a5.5 5.5 0 0 0-5.5 5.5C4.5 11.7 10 18 10 18s5.5-6.3 5.5-10.5A5.5 5.5 0 0 0 10 2zm0 7.4a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/></svg>`;

  /* Botones reales en orden de tabulación 1, 2, 3 */
  const items = [0, 1, 2].map(i => {
    const p = paradas[i] || { titulo: `Nivel ${i + 1}`, lugar: "", estado: "cerrada", puntos: 0, insignia: "", accion: "" };
    const estado = p.estado === "hecha" || p.estado === "abierta" ? p.estado : "cerrada";
    const cerrada = estado === "cerrada";
    const esAct = i === idxAct;
    const ptsTxt = typeof n === "function" ? n(Number(p.puntos) || 0, 0) : String(Number(p.puntos) || 0);

    const partes = [`Nivel ${i + 1}: ${p.titulo}, ${p.lugar}.`];
    if (estado === "hecha") partes.push(`${ptsTxt} puntos.`);
    if (cerrada) partes.push(p.accion || "Termina el anterior.");
    else if (p.accion) partes.push(p.accion);

    let meta = estado === "hecha"
      ? `<span class="po-pts">${icoCheck}${ptsTxt} puntos</span>`
      : cerrada
        ? `<span class="po-bloq">${icoCandado}Termina el anterior</span>`
        : `<span class="po-cta">${esc(p.accion || "Jugar")}</span>`;
    if (esAct && !cerrada) meta += `<span class="po-pin">${icoPin}Aquí</span>`;

    const ins = estado === "hecha" && p.insignia ? `<span class="po-insignia" aria-hidden="true">${p.insignia}</span>` : "";

    return `<li class="po-item po-n${i}"><button type="button" class="po-parada po-est-${estado}${esAct ? " po-actual" : ""}" data-nivel="${i}"${cerrada ? " disabled" : ""}${esAct ? ' aria-current="step"' : ""} aria-label="${esc(partes.join(" "))}"><span class="arete po-arete" aria-hidden="true">${i + 1}</span><span class="po-info"><span class="po-tit">${esc(p.titulo)}</span><span class="po-lug">${esc(p.lugar)}</span><span class="po-meta">${meta}${ins}</span></span></button></li>`;
  }).join("");

  return `<div class="po-mapa">${svgV}${svgH}<ol class="po-lista">${items}</ol></div>`;
}
