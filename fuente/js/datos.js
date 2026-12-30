/* ====== MODELO FISIOLÓGICO (cada constante sale de una fuente: ver CIFRAS; coincide con la Tabla 3 del informe) ====== */
const M = { FC0:75, FR0:25, HTO_REF:36, kAnemia:0.49, kFC:0.19, kFR:0.72, kCor:0.36, pCO2:42.6, dCO2:6.1, THI0:20.4, dTHI:7.7, alivio:0 };
const H_OJO = (25.6 - M.THI0) / M.dTHI; // THI 25,6: estrés severo extremo (Marai et al., 2007)
const thi = (t, hr) => t - (0.31 - 0.31 * hr / 100) * (t - 14.4);
const thiCat = x => x < 22.2 ? "sin estrés" : x < 23.3 ? "moderado" : x < 25.6 ? "severo" : "severo extremo";
const grado = h => h >= 28 ? 1 : h >= 23 ? 2 : h >= 18 ? 3 : h >= 13 ? 4 : 5;
function cuerpo({hto, t, hr, alivio}){
  const T = thi(t, hr);
  let h = Math.min(1.5, Math.max(0, (T - M.THI0) / M.dTHI));
  const hBruto = h;
  if(alivio) h *= M.alivio;
  const d = Math.max(0, 1 - hto / M.HTO_REF);
  return { T, h, hBruto, d, hb: hto / 3, o2: Math.min(100, hto / M.HTO_REF * 100),
    fc: M.FC0 * (1 + M.kAnemia * d) * (1 + M.kFC * h), fcCalor: M.FC0 * (1 + M.kFC * h),
    fr: M.FR0 * (1 + M.kFR * h), cor: 100 * (1 + M.kCor * h), co2: M.pCO2 - M.dCO2 * h, g: grado(hto) };
}
const gradoAparente = (c, alivio) => (!alivio && c.h >= H_OJO && c.g > 1) ? c.g - 1 : c.g;
const tienePapada = hto => grado(hto) === 5;
const n = (x, d=0) => x.toFixed(d).replace(".", ",");

const COL = ["", "#a91d1f", "#cf4b48", "#e58d88", "#f3c3bd", "#fbf0ec"];
const NOM = ["", "Rojo", "Rojo rosado", "Rosado", "Rosado pálido", "Blanco"];
const RANGO = ["", "28 % o más", "23 a 27 %", "18 a 22 %", "13 a 17 %", "12 % o menos"];
const CASOS = {
  A: {hto:30, t:22, hr:80, alivio:false},
  B: {hto:16, t:33, hr:70, alivio:false},
  C: {hto:10, t:30, hr:75, alivio:true}
};
const TABLA3 = {A:{T:21.53,h:0.1466,d:0.1667,fc:83.38,fr:27.64,co2:41.7,g:1},B:{T:31.27,h:1.4117,d:0.5556,fc:121.01,fr:50.41,co2:34,g:4},C:{T:28.79,h:0,d:0.7222,fc:101.54,fr:25,co2:42.6,g:5}};

/* ====== NIVELES ====== */
const NIVELES = [
  { caso:"A", amb:"manana", media:null, poster:"vineta_1", titulo:"Control de la mañana", lugar:"6:30 · Corral de El Oro",
    historia:"Terminaron las lluvias y en el hato puede haber <em>Haemonchus contortus</em>, un gusano que chupa sangre en el abomaso. Hoy toca revisar a Doña Lana antes de soltarla al potrero.",
    saludo:"¡Buenos días! Amanecí con hambre. Revísame con calma y decide qué hacemos conmigo." },
  { caso:"B", amb:"sol", media:null, poster:"vineta_2", titulo:"Mediodía en el corral", lugar:"12:15 · Después del arreo",
    historia:"El hato acaba de llegar caminando bajo el sol. Doña Lana jadea y el productor tiene prisa: «Mírele el ojo rapidito y terminamos». Tú decides cómo y dónde la revisas.",
    saludo:"Uf… vengo del arreo y el sol quema. ¿Me vas a revisar aquí mismo?" },
  { caso:"C", amb:"ramada", media:null, poster:"vineta_3", titulo:"No se quiere levantar", lugar:"17:00 · Bajo la ramada",
    historia:"Doña Lana lleva toda la tarde echada en la sombra y no fue a comer con las demás. El productor notó algo raro debajo de su mandíbula.",
    saludo:"No tengo fuerzas para pararme… Revísame completa, por favor." }
];
const DECISIONES = [
  { id:"refugio", ico:"hoja", txt:"No desparasitar", sub:"Queda en refugio y se revisa en el próximo control" },
  { id:"tratar", ico:"dosis", txt:"Desparasitar solo a Doña Lana", sub:"Tratamiento selectivo y se vuelve a revisar en el próximo control" },
  { id:"vet", ico:"esteto", txt:"Tratarla y llamar ya al veterinario", sub:"Es una emergencia: consulte al médico veterinario" },
  { id:"masiva", ico:"hato", txt:"Desparasitar a todo el hato", sub:"La misma dosis para todas, estén sanas o no" }
];
function correcta(g){ return g <= 2 ? "refugio" : g === 5 ? "vet" : g === 4 ? "tratar" : null; }

/* Puntaje por proceso: 100 por nivel */
function puntuar(st, eleccion){
  const g = grado(st.hto), it = [];
  it.push(["Viste el ojo sin que el calor lo alterara", st.ojo && st.ojo.h < H_OJO ? 25 : 0, 25]);
  const dif = st.ojo ? Math.abs(st.ojo.g - g) : 9;
  it.push(["Anotaste el grado que de verdad tiene", dif === 0 ? 25 : dif === 1 ? 10 : 0, 25]);
  it.push(["Escuchaste el corazón", st.fc ? 10 : 0, 10]);
  it.push(["Palpaste bajo la mandíbula", st.papada !== null && st.papada !== undefined ? 10 : 0, 10]);
  const ok = correcta(g), par = (g === 4 && eleccion === "vet") || (g === 5 && eleccion === "tratar");
  it.push(["Tomaste la decisión de manejo adecuada", eleccion === ok ? 30 : par ? 15 : 0, 30]);
  return { items:it, total:it.reduce((a,x) => a+x[1], 0), ok:eleccion === ok, parcial:par };
}

const DESENLACE = {
  A:{ refugio:["Bien hecho: no necesitaba tratamiento","Doña Lana vuelve al potrero. Los pocos parásitos que lleva siguen siendo sensibles al medicamento: eso es el <strong>refugio</strong>, y retrasa la resistencia en todo el hato."],
      tratar:["Gastaste una dosis que no hacía falta","Estaba sana. Tratar animales sin anemia elimina los parásitos sensibles y deja vivos a los resistentes."],
      vet:["Falsa alarma","Doña Lana está sana. Llamar al veterinario nunca sobra si dudas, pero sus signos no mostraban una emergencia."],
      masiva:["El hato entero perdió su refugio","Con todas tratadas, solo sobreviven los gusanos resistentes. En los próximos controles el medicamento servirá cada vez menos."] },
  B:{ tratar:["¡No te dejaste engañar por el calor!","Era una anemia de grado 4 disfrazada de grado 3. La tratas a tiempo, solo a ella, y la vuelves a revisar en el próximo control."],
      refugio:["El calor te mintió","Bajo el sol el ojo se veía más rojo de lo que era. La dejaste sin tratar con una anemia de grado 4, y el gusano sigue chupándole sangre."],
      vet:["Prudente, aunque no era una emergencia","Acertaste en tratarla. En grado 4 y sin papada basta con el tratamiento selectivo y volver a revisarla. Si empeora, consulte al médico veterinario."],
      masiva:["Ayudaste a una y perjudicaste al hato","Doña Lana sí necesitaba tratamiento, pero tratar a todas acaba con el refugio y acelera la resistencia."] },
  C:{ vet:["Actuaste a tiempo","Ojo blanco y papada: anemia de grado 5 con pérdida de proteínas. El tratamiento detiene al gusano y el médico veterinario atiende la emergencia."],
      tratar:["Bien, pero le faltó ayuda","El tratamiento detiene al gusano, pero no repone la sangre ni las proteínas que ya perdió. Con grado 5 y papada, consulte al médico veterinario de inmediato."],
      refugio:["Doña Lana está en peligro","Tiene anemia de grado 5 y papada. Sin tratamiento puede morir. Consulte al médico veterinario de inmediato."],
      masiva:["Se perdió tiempo valioso","Mientras tratabas a todo el hato, Doña Lana seguía grave. Ella necesitaba tratamiento y al médico veterinario; las sanas, no."] }
};

/* ====== FUENTES: cada cifra con su cita ====== */
const REF = {
  marai:["Marai et al. (2007)","Marai, I. F. M., El-Darawany, A. A., Fadiel, A., & Abdel-Hafez, M. A. M. (2007). Physiological traits as affected by heat stress in sheep—A review. <em>Small Ruminant Research</em>, <em>71</em>(1–3), 1–12. doi:10.1016/j.smallrumres.2006.10.003"],
  rouatbi:["Rouatbi et al. (2016)","Rouatbi, M., Gharbi, M., Rjeibi, M. R., Ben Salem, I., Akkari, H., Lassoued, N., & Rekik, M. (2016). Effect of the infection with the nematode <em>Haemonchus contortus</em> (Strongylida: Trichostrongylidae) on the haematological, biochemical, clinical and reproductive traits in rams. <em>Onderstepoort Journal of Veterinary Research</em>, <em>83</em>(1), a1129. doi:10.4102/ojvr.v83i1.1129"],
  vanwyk:["van Wyk y Bath (2002)","van Wyk, J. A., & Bath, G. F. (2002). The FAMACHA system for managing haemonchosis in sheep and goats by clinically identifying individual animals for treatment. <em>Veterinary Research</em>, <em>33</em>(5), 509–529. doi:10.1051/vetres:2002036"],
  vit26:["Vitonera Rogel et al. (2026)","Vitonera Rogel, R. A., Guzmán Heras, L. E., & Jiménez González, M. X. (2026). <em>Fisiología animal aplicada a la producción agropecuaria</em> (Tabla 1.2; Caps. 14–18). Grupo Editorial BLR. ISBN 978-9907-802-99-3"],
  merck:["Merck Veterinary Manual (2024)","Merck Veterinary Manual. (2024). <em>Hematology reference ranges</em>. merckvetmanual.com/reference-values-and-conversion-tables/reference-guides/hematology-reference-ranges"],
  woj13:["Wojtas et al. (2013)","Wojtas, K., Cwynar, P., Kołacz, R., & Kupczynski, R. (2013). Effect of heat stress on acid-base balance in Polish Merino sheep. <em>Archives Animal Breeding</em>, <em>56</em>, 917–923. doi:10.7482/0003-9438-56-092"],
  woj14:["Wojtas et al. (2014)","Wojtas, K., Cwynar, P., & Kołacz, R. (2014). Effect of thermal stress on physiological and blood parameters in Merino sheep. <em>Bulletin of the Veterinary Institute in Pulawy</em>, <em>58</em>(2), 283–288. doi:10.2478/bvip-2014-0043"],
  klein:["Klein (2020)","Klein, B. G. (2020). <em>Cunningham's textbook of veterinary physiology</em> (6.ª ed.). Elsevier. ISBN 978-0-323-55227-1"],
  abdisa:["Abdisa (2017)","Abdisa, T. (2017). Review on practical guidance of veterinary clinical diagnostic approach. <em>International Journal of Veterinary Science and Research</em>, <em>3</em>(1), 30–49. doi:10.17352/ijvsr.000020"],
  mostello:["Mostello et al. (1991)","Mostello, D., Chalk, C., Khoury, J., Mack, C. E., Siddiqi, T. A., & Clark, K. E. (1991). Chronic anemia in pregnant ewes: Maternal and fetal effects. <em>American Journal of Physiology-Regulatory, Integrative and Comparative Physiology</em>, <em>261</em>(5), R1075–R1083. doi:10.1152/ajpregu.1991.261.5.R1075"],
  kahwage:["Kahwage et al. (2017)","Kahwage, P. R., Esteves, S. N., Jacinto, M. A. C., Barioni Junior, W., Pezzopane, J. R. M., de Andrade Pantoja, M. H., Bosi, C., Miguel, M. C. V., Mahlmeister, K., & Garcia, A. R. (2017). High systemic and testicular thermolytic efficiency during heat tolerance test reflects better semen quality in rams of tropical breeds. <em>International Journal of Biometeorology</em>, <em>61</em>(10), 1819–1829. doi:10.1007/s00484-017-1367-4"],
  carvalho:["de Carvalho et al. (2023)","de Carvalho, M. B., Santana, D. A. D., dos Santos, C. R., Weber, S. H., Carvalho, D. R., & Sotomaior, C. S. (2023). Validation of targeted selective treatment (TST) methodology for gastrointestinal parasites of adult sheep in different physiological states. <em>Veterinary Parasitology</em>, <em>323</em>, 110022. doi:10.1016/j.vetpar.2023.110022"],
  wilson:["Wilson (2022)","Wilson, C. (2022). <em>Grass, goats, and… uninvited guests! Small ruminant (goat and sheep) parasitology and diagnostics</em> (Publicación 4H-876). Virginia Cooperative Extension. aaec.vt.edu/content/dam/pubs_ext_vt_edu/4-H/4h-876/4H-998.pdf"],
  petersson:["Petersson (2016)","Petersson, K. (2016, febrero). <em>Do's and don'ts of FAMACHA© scoring</em>. American Consortium for Small Ruminant Parasite Control. wormx.info/dosdonts"]
};
const cita = k => "<button type='button' class='cita' data-ref='" + k + "'>" + REF[k][0] + "</button>";
const CIFRAS = [
  ["Hematocrito normal del ovino: 27 a 45 % (se usa 36, el punto medio)","vit26"],["Frecuencia cardíaca en reposo: 60 a 90 lpm (se usa 75, el punto medio)","vit26"],["Frecuencia respiratoria en reposo: 12 a 25 rpm (se usa 25, el límite superior)","vit26"],
  ["Hemoglobina normal: 9 a 15 g/dL","merck"],["Hemoglobina ≈ hematocrito ÷ 3, porque los glóbulos rojos del ovino tienen de 31 a 34 g/dL","merck"],
  ["Rangos de hematocrito por grado FAMACHA© (1 a 5)","wilson"],["Tratar los grados 4 y 5, y dejar sin tratar los grados 1 y 2","vanwyk"],["El ojo se revisa con luz natural directa, no en la penumbra","petersson"],
  ["Con el hematocrito de 28,1 a 14,0 %, el corazón pasó de 99 a 116 lpm: de ahí sale el factor 0,49","mostello"],
  ["THI = T − (0,31 − 0,31 × HR) × (T − 14,4) y sus umbrales 22,2 · 23,3 · 25,6","marai"],
  ["Carga de calor: h = 0 a 20,95 °C y 74,24 % de humedad (THI 20,4), y h = 1 a 30,65 °C y 50,50 % (THI 28,1)","woj14"],
  ["Con calor, la frecuencia cardíaca sube 19 % (90,23 → 107,79 lpm)","woj14"],["Con calor, la frecuencia respiratoria sube 72 % (56,21 → 96,43 rpm)","woj14"],["Temperatura rectal estable en 39,36 °C con y sin calor","woj14"],
  ["pCO₂ baja 6,1 mmHg con calor (42,64 → 36,49 mmHg)","woj13"],["Bicarbonato baja con calor (26,24 → 23,59 mmol/L)","woj13"],["Cortisol sube 36 % con calor (5,88 → 7,97 ng/dL)","woj13"],
  ["Al volver del sol, una hora de sombra devolvió la respiración y el corazón a sus valores iniciales (h = 0)","kahwage"],["Con calor, los vasos de la piel se dilatan para perder calor","vit26"],["El calor ambiental y el ejercicio congestionan (enrojecen) las mucosas","abdisa"],
  ["Caída de hematocrito, hemoglobina y albúmina por <em>H. contortus</em>","rouatbi"],["La pérdida de proteínas baja la presión oncótica y causa la papada","vit26"],["Las ovejas con papada tenían un hematocrito distinto al de las que no la tenían","carvalho"]
];
const SUPUESTOS = [
  "Que el ojo se vea exactamente <strong>un grado</strong> más rojo es una regla del juego. No encontramos un estudio que mida cuánto cambia el color con el calor. Se aplica al sol y desde un THI de 25,6.",
  "La papada se muestra solo en el grado 5. En la finca puede aparecer con otros valores.",
  "En un ensayo con carneros infectados, la frecuencia cardíaca no cambió aunque el hematocrito bajó a 18 % (Rouatbi et al., 2016). Un corazón tranquilo no descarta la anemia.",
  "El factor de la anemia viene de ovejas gestantes, y el del calor, de ovejas Merino. Usarlos en la Pelibuey es una aproximación.",
  "El simulador limita h a 1,5. Por encima de 1 va más allá del calor medido en el ensayo.",
  "En la sombra, el juego supone que la pCO₂ y el cortisol se recuperan junto con la respiración."
];

/* ====== ICONOS PROPIOS ====== */
const _i = (d, e="") => `<svg viewBox="0 0 32 32" fill="none" stroke="#06263c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${e}>${d}</svg>`;
const ICONOS = window.ICONOS = {
  sombra:_i('<path d="M16 15v13" /><path d="M16 5c-7 0-12 4.500-13 10 3-2 5-2 6.500 0 1.500-2 5-2 6.500 0 1.500-2 5-2 6.500 0 1.500-2 3.500-2 6.500 0C28 9.500 23 5 16 5z" fill="#58c26a"/>', 'class="linea"'),
  sol:_i('<circle cx="16" cy="16" r="6" fill="#ffd23e"/><path d="M16 3v3M16 26v3M3 16h3M26 16h3M6.800 6.800l2.100 2.100M23.100 23.100l2.100 2.100M6.800 25.200l2.100-2.100M23.100 8.900l2.100-2.100"/>', 'class="linea"'),
  agua:_i('<path d="M16 4c5 6.500 8 10.200 8 14.500a8 8 0 0 1-16 0C8 14.200 11 10.500 16 4z" fill="#fff"/><path d="M12 19c0 2.300 1.500 4 3.600 4.300"/>'),
  ojo:_i('<path d="M3 16c4-6.500 8.500-9.500 13-9.500S25 9.500 29 16c-4 6.500-8.500 9.500-13 9.500S7 22.500 3 16z" fill="#fff"/><circle cx="16" cy="16" r="5.600" fill="#eba52c"/><path d="M13.500 16h5" stroke-width="3.400"/>'),
  mano:_i('<path d="M10 17V8a2 2 0 0 1 4 0v6V6a2 2 0 0 1 4 0v8V7.500a2 2 0 0 1 4 0V19c0 5-3 9-8 9-4 0-6-2-8-6l-2.500-5a2 2 0 0 1 3.500-2z" fill="#ffd9bd"/>'),
  esteto:_i('<path d="M8 4v7a6 6 0 0 0 12 0V4"/><path d="M6 4h4M18 4h4"/><path d="M14 17v4a6 6 0 0 0 12 0v-3"/><circle cx="26" cy="15.500" r="2.800" fill="#ff6a5c"/>', 'class="linea"'),
  decidir:_i('<rect x="6" y="5" width="20" height="24" rx="3" fill="#fff"/><path d="M12 5V3.500h8V5"/><path d="M11 14l2.500 2.500L18 12M11 22h10"/>'),
  hoja:_i('<path d="M6 26C5 13 13 5 27 5c0 14-8 22-20 20" fill="#7fd06d"/><path d="M6 27c3-7 7-11 13-14"/>', 'class="linea"'),
  dosis:_i('<path d="M11 12h10v14a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z" fill="#fff"/><path d="M11 19h10v7a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z" fill="#ff6a5c"/><path d="M13 12V8h6v4M10 8h12M16 8V3"/>', 'class="linea"'),
  hato:_i('<g fill="#fff"><ellipse cx="11" cy="13" rx="7" ry="4.500"/><ellipse cx="21" cy="20" rx="7" ry="4.500"/></g><path d="M7 17v4M14 17v3M17 24v4M25 24v4M4 11l-1.500 2M14 18.500 12.500 21"/>', 'class="linea"'),
  dentro:_i('<path d="M16 27S5 20.500 5 12.800A5.800 5.800 0 0 1 16 10a5.800 5.800 0 0 1 11 2.800C27 20.500 16 27 16 27z" fill="#ff6a5c"/><path d="M8 16h4l2-4 3 7 2-3h5" stroke="#fff"/>', 'class="linea"'),
  flecha:_i('<path d="M5 16h21M18 8l8 8-8 8"/>', 'class="linea"'), otra:_i('<path d="M26 16a10 10 0 1 1-3-7.200"/><path d="M26 4v6h-6"/>', 'class="linea"'), libro:_i('<path d="M16 8c-3-2.500-7-3-12-3v20c5 0 9 .5 12 3 3-2.500 7-3 12-3V5c-5 0-9 .5-12 3z" fill="#fff"/><path d="M16 8v20"/>')
};
