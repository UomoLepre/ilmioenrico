'use strict';

// ---- Regole di disponibilità ----
const ORA_INIZIO_LAVORO = 9;
const ORA_FINE_LAVORO = 18;
const CAFFE_INIZIO = 9;   // sabato mattina
const CAFFE_FINE = 12;
const ORA_MIN = 7, ORA_MAX = 23; // fasce mostrate in vista settimana
const PX_ORA = 34;

const GIORNI = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const FRASI = [
  'Il sabato mattina è sacro: cornetto, caffè e due chiacchiere con Giorgio ☕🥐',
  'Niente lavoro, niente pensieri: solo caffè e buona compagnia 💛',
  'Un caffè con un amico vale più di mille riunioni ✨',
  'Enrico + Giorgio + caffè = la miglior formula del weekend 🧪☕',
  'Il caffè sa di più quando lo si beve insieme 🫶'
];
const EMOJI_FX = ['☕', '🥐', '💛', '✨', '🍪', '💖'];

// Tipi di impegno. `giorno: true` = occupa tutta la giornata e sostituisce il lavoro.
const TIPI = {
  cena:      { e: '🍕', n: 'Cena', s: 'a cena' },
  aperitivo: { e: '🍻', n: 'Aperitivo', s: 'a un aperitivo' },
  giochi:    { e: '🎮', n: 'Serata giochi', s: 'a giocare' },
  palestra:  { e: '🏋️', n: 'Palestra', s: 'in palestra' },
  cinema:    { e: '🎬', n: 'Cinema', s: 'al cinema' },
  calcetto:  { e: '⚽', n: 'Calcetto', s: 'a calcetto' },
  ferie:     { e: '🏖️', n: 'Ferie', s: 'in ferie', giorno: true },
  malato:    { e: '🤒', n: 'Malato', s: 'a letto malato', giorno: true },
  custom:    { e: '📝', n: 'Altro impegno', s: 'impegnato' },
  marghe:    { e: '💀', n: 'Appuntamento con Marghe', s: null }
};

const FRASI_MARGHE = [
  'Il caffè con Giorgio non ti avrebbe mai fatto questo. 💀',
  'Ultimo avviso: dopo di questo, niente sarà più come prima. ⛈️',
  'Il cielo si fa scuro… porta un ombrello e tanta pazienza. 🌧️',
  'Lo segno in calendario, ma con l\'inchiostro nero. 🖤',
  'Sei proprio sicuro? Le zanzare ti aspettano. 🦟',
  'Qui non c\'è cornetto che tenga. 🥐❌'
];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let vista = 'sett';
let riferimento = new Date();

// ---- Utilità data ----
const inizioGiorno = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
function lunediDi(d) {
  const x = inizioGiorno(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
const stessoGiorno = (a, b) => a.toDateString() === b.toDateString();
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

// ---- Impegni extra (dallo Store) ----
const eventoAttivoIl = (ev, g) => ev.settimanale
  ? ymd(g) >= ev.data && daYmd(ev.data).getDay() === g.getDay()
  : ymd(g) === ev.data;

// Il caffè del sabato è intoccabile: nessun impegno può coprirlo (anche se scritto a mano nel database).
function copreCaffe(ev, dow) {
  if (dow !== 6) return false;
  const t = TIPI[ev.tipo];
  return !!(t && t.giorno) || (ev.da < CAFFE_FINE && ev.a > CAFFE_INIZIO);
}

function eventiDelGiorno(g) {
  return Object.entries(Store.eventi)
    .map(([id, ev]) => ({ id, ...ev }))
    .filter((ev) => TIPI[ev.tipo] && eventoAttivoIl(ev, g) && !copreCaffe(ev, g.getDay()))
    .sort((a, b) => a.da - b.da);
}

const titoloEvento = (ev) => ev.tipo === 'marghe' ? TIPI.marghe.n : (ev.titolo || TIPI[ev.tipo].n);

function statoAlle(d) {
  const g = d.getDay(), h = d.getHours() + d.getMinutes() / 60;
  if (g === 6 && h >= CAFFE_INIZIO && h < CAFFE_FINE) {
    return { classe: 'caffe', testo: '☕ Enrico adesso è al caffè con Giorgio! Non disturbare 💛' };
  }
  for (const ev of eventiDelGiorno(d)) {
    const t = TIPI[ev.tipo];
    if (t.giorno || (h >= ev.da && h < ev.a)) {
      if (ev.tipo === 'marghe') return { classe: 'marghe', testo: '💀 Enrico è all\'appuntamento con Marghe… pregate per lui' };
      return { classe: 'evento', testo: `${t.e} Enrico adesso è ${t.s}${ev.titolo ? ' (' + ev.titolo + ')' : ''}!` };
    }
  }
  if (g >= 1 && g <= 5 && h >= ORA_INIZIO_LAVORO && h < ORA_FINE_LAVORO) {
    return { classe: 'lavoro', testo: '💼 Enrico adesso è al lavoro (si riposa alle 18!)' };
  }
  return { classe: 'libero', testo: '🟢 Enrico adesso è disponibile!' };
}

function prossimoCaffe(adesso) {
  const d = inizioGiorno(adesso);
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
  d.setHours(CAFFE_INIZIO, 0, 0, 0);
  if (adesso >= new Date(d.getFullYear(), d.getMonth(), d.getDate(), CAFFE_FINE)) d.setDate(d.getDate() + 7);
  return d;
}

// ---- Intestazione: stato live + countdown ----
function aggiornaStato() {
  const ora = new Date();
  const st = statoAlle(ora);
  const el = $('stato');
  el.className = 'stato ' + st.classe;
  el.textContent = st.testo;

  const inCaffe = st.classe === 'caffe';
  $('banner').hidden = !inCaffe;
  if (inCaffe && !aggiornaStato.festeggiato) { aggiornaStato.festeggiato = true; coriandoli(90); }

  const cd = $('countdown');
  if (inCaffe) { cd.textContent = 'Il caffè è in corso… goditelo! ☕'; return; }
  const diff = prossimoCaffe(ora) - ora;
  const g = Math.floor(diff / 864e5), h = Math.floor(diff % 864e5 / 36e5), m = Math.floor(diff % 36e5 / 6e4);
  const parti = [];
  if (g) parti.push(`${g} ${g === 1 ? 'giorno' : 'giorni'}`);
  parti.push(`${h} ${h === 1 ? 'ora' : 'ore'}`, `${m} ${m === 1 ? 'minuto' : 'minuti'}`);
  cd.textContent = `Mancano ${parti.join(', ')} al prossimo caffè con Giorgio ☕`;
}

// ---- Vista settimana ----
function blocchiGiorno(g) {
  const dow = g.getDay();
  const b = [];
  const aggiungi = (da, a, tipo, testo) => { if (a > da) b.push({ da, a, tipo, testo }); };
  if (dow >= 1 && dow <= 5) {
    aggiungi(ORA_MIN, ORA_INIZIO_LAVORO, 'libero', '🌿 Libero');
    aggiungi(ORA_INIZIO_LAVORO, ORA_FINE_LAVORO, 'lavoro', '💼 Al lavoro');
    aggiungi(ORA_FINE_LAVORO, ORA_MAX, 'libero', '🌿 Disponibile');
  } else if (dow === 6) {
    aggiungi(ORA_MIN, CAFFE_INIZIO, 'libero', '🌿 Libero');
    aggiungi(CAFFE_INIZIO, CAFFE_FINE, 'caffe', 'Caffè con Giorgio');
    aggiungi(CAFFE_FINE, ORA_MAX, 'libero', '🌿 Disponibile');
  } else {
    aggiungi(ORA_MIN, ORA_MAX, 'libero', '🌿 Disponibile tutto il giorno');
  }
  return b;
}

function htmlBloccoEvento(ev, da, a) {
  const top = (Math.max(da, ORA_MIN) - ORA_MIN) * PX_ORA;
  const alt = (Math.min(a, ORA_MAX) - Math.max(da, ORA_MIN)) * PX_ORA - 2;
  if (alt <= 0) return '';
  const t = TIPI[ev.tipo];
  const extra = ev.tipo === 'marghe' ? '<span class="nuvola">⛈️</span>' : '';
  return `<div class="blocco evento tipo-${ev.tipo}" style="top:${top}px;height:${alt}px" data-id="${esc(ev.id)}" tabindex="0" role="button" title="Clicca per modificare">
    ${extra}<span>${t.e} ${esc(titoloEvento(ev))}${ev.settimanale ? ' 🔁' : ''}</span>
    <button type="button" class="x" data-rimuovi="${esc(ev.id)}" title="Rimuovi" aria-label="Rimuovi impegno">✕</button></div>`;
}

function disegnaSettimana() {
  const lun = lunediDi(riferimento);
  const dom = new Date(lun); dom.setDate(lun.getDate() + 6);
  $('titolo').textContent = `${lun.getDate()} ${lun.toLocaleDateString('it-IT', { month: 'long' })} – ${dom.getDate()} ${dom.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}`;

  let h = '<div class="sett"><div></div>';
  const giorni = [];
  for (let i = 0; i < 7; i++) {
    const g = new Date(lun); g.setDate(lun.getDate() + i); giorni.push(g);
    h += `<div class="intest ${stessoGiorno(g, new Date()) ? 'oggi' : ''}">${GIORNI[g.getDay()]}<small>${g.getDate()}/${g.getMonth() + 1}</small></div>`;
  }
  h += '<div class="ore">';
  for (let o = ORA_MIN; o < ORA_MAX; o++) h += `<div class="ora">${pad(o)}:00</div>`;
  h += '</div>';
  for (const g of giorni) {
    h += `<div class="giorno ${stessoGiorno(g, new Date()) ? 'oggi' : ''}" data-data="${ymd(g)}" style="height:${(ORA_MAX - ORA_MIN) * PX_ORA}px">`;
    const evs = eventiDelGiorno(g);
    const intero = evs.find((ev) => TIPI[ev.tipo].giorno);
    if (intero) {
      h += htmlBloccoEvento(intero, ORA_MIN, ORA_MAX);
    } else {
      for (const b of blocchiGiorno(g)) {
        const top = (b.da - ORA_MIN) * PX_ORA, alt = (b.a - b.da) * PX_ORA - 2;
        if (b.tipo === 'caffe') {
          h += `<div class="blocco caffe" style="top:${top}px;height:${alt}px" data-caffe="1" tabindex="0" role="button" aria-label="Caffè con Giorgio, sabato mattina">
            <div class="tazza"><span class="vapore"></span><span class="vapore v2"></span><span class="vapore v3"></span>☕</div>
            <div>${b.testo}</div><small>${pad(CAFFE_INIZIO)}:00 – ${pad(CAFFE_FINE)}:00</small>
            <div class="azioni"><button type="button" data-az="mod" title="Modifica" aria-label="Modifica il caffè">✏️</button><button type="button" data-az="del" title="Elimina" aria-label="Elimina il caffè">🗑️</button></div></div>`;
        } else {
          h += `<div class="blocco ${b.tipo}" style="top:${top}px;height:${alt}px">${b.testo}</div>`;
        }
      }
      for (const ev of evs) h += htmlBloccoEvento(ev, ev.da, ev.a);
    }
    h += '</div>';
  }
  $('cal').innerHTML = h + '</div>';
}

// ---- Vista mese ----
function disegnaMese() {
  const anno = riferimento.getFullYear(), mese = riferimento.getMonth();
  $('titolo').textContent = new Date(anno, mese, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  let h = '<div class="mese">';
  for (const n of ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']) h += `<div class="intest">${n}</div>`;
  const inizio = lunediDi(new Date(anno, mese, 1));
  for (let i = 0; i < 42; i++) {
    const g = new Date(inizio); g.setDate(inizio.getDate() + i);
    if (i >= 35 && g.getMonth() !== mese) break;
    const dow = g.getDay();
    const cls = ['cella'];
    let testo;
    if (g.getMonth() !== mese) cls.push('fuori');
    if (stessoGiorno(g, new Date())) cls.push('oggi');
    if (dow >= 1 && dow <= 5) { cls.push('lav'); testo = '💼 Lavoro 9–18<br>🌿 Libero dopo'; }
    else if (dow === 6) { cls.push('sab'); testo = 'Caffè con Giorgio'; }
    else testo = '🌿 Disponibile';

    const evs = eventiDelGiorno(g);
    if (evs.some((ev) => TIPI[ev.tipo].giorno)) {
      const i = cls.indexOf('lav');
      if (i >= 0) cls.splice(i, 1);
      cls.push('giorno-ev');
      testo = '';
    }
    if (evs.some((ev) => ev.tipo === 'marghe')) cls.push('marghe');
    const righe = evs.slice(0, 3).map((ev) => `<span class="ev-riga">${TIPI[ev.tipo].e} ${esc(titoloEvento(ev))} <button type="button" class="x" data-rimuovi="${esc(ev.id)}" title="Rimuovi" aria-label="Rimuovi impegno">✕</button></span>`).join('');
    const piu = evs.length > 3 ? `<span class="ev-riga">+${evs.length - 3} altri</span>` : '';
    h += `<div class="${cls.join(' ')}" data-data="${ymd(g)}" ${dow === 6 ? 'data-caffe="1"' : ''}><span class="n">${g.getDate()}</span><span class="e">${testo}</span>${righe}${piu}</div>`;
  }
  $('cal').innerHTML = h + '</div>';
}

function disegna() { (vista === 'sett' ? disegnaSettimana : disegnaMese)(); disegnaProssimi(); }

// ---- Pannello "Prossimi impegni": modifica / rimuovi sempre a portata di mano ----
function disegnaProssimi() {
  const oggi = inizioGiorno(new Date());
  const righe = [];
  for (let i = 0; i < 14; i++) {
    const g = new Date(oggi); g.setDate(oggi.getDate() + i);
    const etichetta = i === 0 ? 'Oggi' : i === 1 ? 'Domani' : `${GIORNI[g.getDay()]} ${g.getDate()}/${g.getMonth() + 1}`;
    const voci = eventiDelGiorno(g).map((ev) => ({ ev, da: ev.da }));
    if (g.getDay() === 6) voci.push({ caffe: true, da: CAFFE_INIZIO });
    voci.sort((x, y) => x.da - y.da);
    for (const v of voci) {
      if (v.caffe) {
        righe.push(`<li class="p-riga p-caffe"><span class="p-e">☕</span><span class="p-info"><strong>${etichetta}</strong> ${pad(CAFFE_INIZIO)}:00–${pad(CAFFE_FINE)}:00 · Caffè con Giorgio</span>
          <span class="p-az"><button type="button" data-p-caffe="1">✏️ Modifica</button><button type="button" class="pericolo" data-p-caffe="1">🗑️ Rimuovi</button></span></li>`);
      } else {
        const ev = v.ev, t = TIPI[ev.tipo];
        const quando = t.giorno ? 'tutto il giorno' : `${pad(ev.da)}:00–${pad(ev.a)}:00`;
        righe.push(`<li class="p-riga tipo-${ev.tipo}"><span class="p-e">${t.e}</span><span class="p-info"><strong>${etichetta}</strong> ${quando} · ${esc(titoloEvento(ev))}${ev.settimanale ? ' 🔁' : ''}</span>
          <span class="p-az"><button type="button" data-p-mod="${esc(ev.id)}">✏️ Modifica</button><button type="button" class="pericolo" data-p-del="${esc(ev.id)}">🗑️ Rimuovi</button></span></li>`);
      }
    }
  }
  $('lista-prossimi').innerHTML = righe.join('');
}

// Conferma senza il confirm() del browser
function conferma(testo, siFn) {
  mostraEgg(`<h3>${esc(testo)}</h3><div class="riga bottoni"><button id="c-si" class="pericolo">Sì, rimuovi</button><button data-chiudi class="primario">No, tienilo</button></div>`);
  $('c-si').onclick = () => { chiudiEgg(); siFn(); };
}
function rimuoviEvento(id) {
  const ev = Store.eventi[id];
  if (!ev) return;
  const serie = ev.settimanale ? ' (e tutte le sue ripetizioni settimanali)' : '';
  conferma(`Rimuovere «${titoloEvento(ev)}»${serie}?`, async () => {
    try { await Store.elimina(id); toast(Store.modo === 'cloud' ? '🗑️ Rimosso! Tutti lo vedono subito' : '🗑️ Rimosso su questo dispositivo'); }
    catch (err) { toast('⚠️ ' + messaggioErrore(err)); }
  });
}

// ---- Navigazione ----
function sposta(dir) {
  if (vista === 'sett') riferimento.setDate(riferimento.getDate() + 7 * dir);
  else riferimento = new Date(riferimento.getFullYear(), riferimento.getMonth() + dir, 1);
  disegna();
}
function impostaVista(v) {
  vista = v;
  $('v-sett').classList.toggle('attivo', v === 'sett');
  $('v-mese').classList.toggle('attivo', v === 'mese');
  disegna();
}
$('prev').onclick = () => sposta(-1);
$('next').onclick = () => sposta(1);
$('oggi').onclick = () => { riferimento = new Date(); disegna(); };
$('v-sett').onclick = () => impostaVista('sett');
$('v-mese').onclick = () => impostaVista('mese');

// ---- Modale caffè ----
function apriModale() {
  $('m-frase').textContent = FRASI[Math.floor(Math.random() * FRASI.length)];
  $('modale').hidden = false;
  $('m-chiudi').focus();
  pioggiaEmoji(60);
  coriandoli(120);
}
const chiudiModale = () => { $('modale').hidden = true; };
$('m-chiudi').onclick = chiudiModale;
$('m-sposta').onclick = () => { chiudiModale(); tentaCaffe(); };
$('m-rimuovi').onclick = () => { chiudiModale(); tentaCaffe(); };
$('modale').onclick = (e) => { if (e.target === $('modale')) chiudiModale(); };

// ---- Easter egg: il caffè non si tocca ----
let tentativi = 0;
let timerEgg = null;

function mostraEgg(html, opzioni = {}) {
  clearInterval(timerEgg);
  const box = $('egg-box');
  box.className = 'modale-box' + (opzioni.scuro ? ' scuro' : '');
  box.innerHTML = html;
  $('egg').hidden = false;
  box.querySelectorAll('[data-chiudi]').forEach((b) => { b.onclick = chiudiEgg; });
  if (opzioni.scuoti) scuoti();
}
function chiudiEgg() { clearInterval(timerEgg); $('egg').hidden = true; }
$('egg').addEventListener('click', (e) => { if (e.target === $('egg')) chiudiEgg(); });

function scuoti() {
  document.body.classList.add('scuoti');
  setTimeout(() => document.body.classList.remove('scuoti'), 700);
}
function rendiScappa(btn) {
  const sposta = (e) => {
    if (e && e.cancelable) e.preventDefault();
    const a = btn.parentElement;
    btn.style.left = Math.random() * Math.max(0, a.clientWidth - btn.offsetWidth) + 'px';
    btn.style.top = Math.random() * Math.max(0, a.clientHeight - btn.offsetHeight) + 'px';
  };
  ['pointerenter', 'pointerdown', 'focus', 'click'].forEach((ev) => btn.addEventListener(ev, sposta));
}

const EGG = [
  function scappa() {
    mostraEgg(`<h3>Eliminare il caffè con Giorgio? 🥺</h3>
      <div class="egg-area"><button id="e-si" class="pericolo scappa">Sì, elimina</button><button data-chiudi class="primario no-fisso">No, tienilo ☕</button></div>`);
    rendiScappa($('e-si'));
  },
  function progresso() {
    mostraEgg(`<h3>Eliminazione in corso…</h3>
      <div class="barra"><i id="e-b"></i></div><p id="e-t">0%</p>`);
    let p = 0, fermo = 0;
    timerEgg = setInterval(() => {
      if (p < 99) { p += p < 90 ? 3 : 1; $('e-b').style.width = p + '%'; $('e-t').textContent = p + '%'; return; }
      if (++fermo < 12) return;
      clearInterval(timerEgg);
      $('e-t').innerHTML = '❌ <strong>Annullato da Giorgio.</strong> Bel tentativo ☕';
      $('egg-box').insertAdjacentHTML('beforeend', '<button data-chiudi class="primario">Ok, scusa 😅</button>');
      $('egg-box').querySelector('[data-chiudi]').onclick = chiudiEgg;
      scuoti();
    }, 70);
  },
  function corte() {
    mostraEgg(`<div class="tazza grande">⚖️</div><h3>Richiesta respinta dalla Suprema Corte del Caffè</h3>
      <p>Sentenza n. 418: il caffè del sabato è patrimonio dell'umanità e non può essere cancellato.</p>
      <button data-chiudi class="primario">Mi inchino 🙇</button>`, { scuoti: true });
  },
  function teiera() {
    mostraEgg(`<pre class="errore">ERRORE 418
Sono una caffettiera ☕

Impossibile eliminare "Caffè con Giorgio":
risorsa protetta dall'amicizia.
(codice: AMICI_PER_SEMPRE)</pre>
      <button data-chiudi class="primario">Capito</button>`, { scuoti: true });
  },
  function moltiplica() {
    mostraEgg(`<div class="tazza grande">☕☕☕</div><h3>Hai provato a toglierne uno…</h3>
      <p>…e adesso ce ne sono <strong>100</strong>! 🎉</p>
      <button data-chiudi class="primario">Ops 😂</button>`);
    pioggiaEmoji(100, ['☕']);
  },
  function ciTieni() {
    mostraEgg(`<h3>Enrico, ma ci tieni o no? 🥺</h3><p>Giorgio ti guarda con occhi lucidi…</p>
      <div class="egg-area"><button data-chiudi class="primario grande-btn no-fisso" style="left:0">Sì, ci tengo 💛</button><button id="e-no" class="scappa">No</button></div>`);
    rendiScappa($('e-no'));
    coriandoli(60);
  }
];

function tentaCaffe() {
  const i = tentativi % EGG.length; // il 6° tentativo è sempre "ci tieni o no?"
  tentativi++;
  EGG[i]();
}
function slotDiGiorgio() {
  mostraEgg(`<div class="tazza grande">🚫☕</div><h3>Quello slot è di Giorgio</h3>
    <p>Il sabato dalle 9 alle 12 è suo da sempre e per sempre. Scegli un altro momento!</p>
    <button data-chiudi class="primario">Va bene 🫡</button>`, { scuoti: true });
}

// ---- Appuntamento con Marghe: brutto e cattivo ----
function trombone() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [[196, 0], [185, .45], [175, .9], [147, 1.35]].forEach(([f, t], i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, ac.currentTime + t);
      g.gain.exponentialRampToValueAtTime(.18, ac.currentTime + t + .05);
      g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + (i === 3 ? 1.2 : .42));
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 1.3);
    });
  } catch (e) { /* audio non disponibile */ }
}
function effettoMarghe() {
  document.body.classList.add('grigio');
  setTimeout(() => document.body.classList.remove('grigio'), 2200);
  pioggiaEmoji(70, ['🌧️', '💀', '🦟', '⛈️']);
  trombone();
}
function modaleMarghe(id) {
  const frase = FRASI_MARGHE[Math.floor(Math.random() * FRASI_MARGHE.length)];
  mostraEgg(`<div class="tazza grande">😈</div><h3>Sei proprio sicuro?</h3><p>${esc(frase)}</p>
    <div class="riga bottoni"><button id="e-mod">✏️ Modifica</button><button id="e-del" class="pericolo">🗑️ Rimuovi</button><button data-chiudi>Lo accetto…</button></div>`, { scuro: true });
  $('e-mod').onclick = () => { chiudiEgg(); if (Store.eventi[id]) apriForm({ id, ...Store.eventi[id] }); };
  $('e-del').onclick = () => { chiudiEgg(); rimuoviEvento(id); };
}

// ---- Form impegni ----
const ORE_OPZ = (da, a) => Array.from({ length: a - da + 1 }, (_, i) => `<option value="${da + i}">${pad(da + i)}:00</option>`).join('');
$('f-tipo').innerHTML = Object.entries(TIPI).map(([k, t]) => `<option value="${k}">${t.e} ${t.n}</option>`).join('');
$('f-da').innerHTML = ORE_OPZ(0, 23);
$('f-a').innerHTML = ORE_OPZ(1, 24);
let formId = null;

function aggiornaCampiForm() {
  const t = TIPI[$('f-tipo').value];
  $('f-ore').hidden = !!t.giorno;
  $('f-titolo').placeholder = $('f-tipo').value === 'marghe' ? '(il titolo è già abbastanza eloquente)' : $('f-tipo').value === 'custom' ? 'Cosa fa Enrico?' : 'Es. con i ragazzi';
  $('f-titolo').disabled = $('f-tipo').value === 'marghe';
}
$('f-tipo').onchange = aggiornaCampiForm;

function apriForm(p = {}) {
  formId = p.id || null;
  $('f-titolo-h').textContent = formId ? 'Modifica impegno' : 'Nuovo impegno';
  $('f-tipo').value = p.tipo || 'cena';
  $('f-titolo').value = p.titolo || '';
  $('f-data').value = p.data || ymd(new Date());
  const da = p.da != null ? p.da : 19;
  $('f-da').value = String(Math.min(da, 23));
  $('f-a').value = String(p.a != null ? p.a : Math.min(da + 2, 24));
  $('f-sett').checked = !!p.settimanale;
  $('f-elimina').hidden = !formId;
  $('f-err').hidden = true;
  aggiornaCampiForm();
  $('form-modale').hidden = false;
  $('f-tipo').focus();
}
const chiudiForm = () => { $('form-modale').hidden = true; };
$('f-annulla').onclick = chiudiForm;
$('form-modale').addEventListener('click', (e) => { if (e.target === $('form-modale')) chiudiForm(); });
$('aggiungi').onclick = () => apriForm({ data: ymd(new Date()) });

// ---- Messaggi ----
let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 4500);
}
function messaggioErrore(e) {
  console.error(e);
  if (e && e.codice === 'DATI_NON_VALIDI') return 'Dati non validi: controlla giorno e orari.';
  return 'Non sono riuscito a salvare: controlla la connessione e riprova.';
}

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const tipo = $('f-tipo').value;
  const t = TIPI[tipo];
  const ev = {
    data: $('f-data').value,
    tipo,
    da: t.giorno ? 0 : Number($('f-da').value),
    a: t.giorno ? 24 : Number($('f-a').value),
    titolo: tipo === 'marghe' ? '' : $('f-titolo').value.trim().slice(0, 60),
    settimanale: $('f-sett').checked
  };
  const errore = (m) => { $('f-err').textContent = m; $('f-err').hidden = false; };
  if (!ev.data) return errore('Scegli un giorno 📅');
  if (ev.a <= ev.da) return errore('L\'ora di fine deve essere dopo quella di inizio ⏰');
  if (tipo === 'custom' && !ev.titolo) return errore('Dai un nome all\'impegno ✏️');
  if (copreCaffe(ev, daYmd(ev.data).getDay())) { chiudiForm(); return slotDiGiorgio(); }

  const eraMarghe = formId && Store.eventi[formId] && Store.eventi[formId].tipo === 'marghe';
  const btn = $('f-salva');
  btn.disabled = true; btn.textContent = 'Salvo nel repo… ⏳';
  try {
    await Store.salva(formId, ev);
  } catch (err) {
    return errore(messaggioErrore(err));
  } finally {
    btn.disabled = false; btn.textContent = 'Salva';
  }
  chiudiForm();
  toast(Store.modo === 'cloud' ? '✅ Salvato! Tutti lo vedono subito' : '✅ Salvato su questo dispositivo');
  if (tipo === 'marghe' && !eraMarghe) effettoMarghe();
  // porta la vista sul giorno salvato
  riferimento = daYmd(ev.data);
  disegna();
};
$('f-elimina').onclick = async () => {
  if (!formId) return;
  const btn = $('f-elimina');
  btn.disabled = true; btn.textContent = 'Elimino… ⏳';
  try {
    await Store.elimina(formId);
    chiudiForm();
    toast(Store.modo === 'cloud' ? '🗑️ Eliminato! Tutti lo vedono subito' : '🗑️ Eliminato su questo dispositivo');
  } catch (err) {
    $('f-err').textContent = messaggioErrore(err);
    $('f-err').hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = 'Elimina';
  }
};

// ---- Click sul calendario ----
$('cal').addEventListener('click', (e) => {
  const x = e.target.closest('[data-rimuovi]');
  if (x) { e.stopPropagation(); rimuoviEvento(x.dataset.rimuovi); return; }
  if (e.target.closest('[data-az]')) { e.stopPropagation(); tentaCaffe(); return; }
  const evEl = e.target.closest('[data-id]');
  if (evEl) {
    const ev = Store.eventi[evEl.dataset.id];
    if (!ev) return;
    const id = evEl.dataset.id;
    if (ev.tipo === 'marghe') modaleMarghe(id);
    else if (Store.eventi[id]) apriForm({ id, ...Store.eventi[id] });
    return;
  }
  if (e.target.closest('[data-caffe]')) { apriModale(); return; }
  const g = e.target.closest('.giorno');
  if (g) {
    const y = e.clientY - g.getBoundingClientRect().top;
    apriForm({ data: g.dataset.data, da: ORA_MIN + Math.floor(y / PX_ORA) });
    return;
  }
  const c = e.target.closest('.cella[data-data]');
  if (c) apriForm({ data: c.dataset.data });
});
$('prossimi').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.pCaffe) return tentaCaffe();
  if (b.dataset.pDel) return rimuoviEvento(b.dataset.pDel);
  if (b.dataset.pMod && Store.eventi[b.dataset.pMod]) apriForm({ id: b.dataset.pMod, ...Store.eventi[b.dataset.pMod] });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { chiudiModale(); chiudiForm(); chiudiEgg(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-caffe], [data-id]')) { e.preventDefault(); e.target.click(); }
});

// ---- Effetti (canvas) ----
const canvas = $('fx'), ctx = canvas.getContext('2d');
let particelle = [], animando = false;
function ridimensiona() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', ridimensiona); ridimensiona();
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;

function avvia() { if (!animando) { animando = true; requestAnimationFrame(frame); } }
function coriandoli(n) {
  if (ridotto) return;
  const col = ['#ff8fab', '#ffd479', '#ff9f5a', '#c9f0dc', '#b8a1ff', '#7fd1ff'];
  for (let i = 0; i < n; i++) particelle.push({
    x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .4,
    vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, g: .35,
    s: 5 + Math.random() * 6, c: col[i % col.length], r: Math.random() * 6, vr: (Math.random() - .5) * .4, vita: 140 + Math.random() * 60
  });
  avvia();
}
function pioggiaEmoji(n, lista = EMOJI_FX) {
  if (ridotto) return;
  for (let i = 0; i < n; i++) particelle.push({
    e: lista[i % lista.length], x: Math.random() * innerWidth, y: -30 - Math.random() * 400,
    vx: (Math.random() - .5) * 1.5, vy: 2 + Math.random() * 3, g: .02, s: 22 + Math.random() * 18, r: 0, vr: (Math.random() - .5) * .1, vita: 400
  });
  avvia();
}
function frame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particelle = particelle.filter((p) => p.vita > 0 && p.y < innerHeight + 60);
  for (const p of particelle) {
    p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vita--;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
    if (p.e) { ctx.font = p.s + 'px serif'; ctx.fillText(p.e, 0, 0); }
    else { ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
    ctx.restore();
  }
  if (particelle.length) requestAnimationFrame(frame); else animando = false;
}

// ---- Cuoricini fluttuanti di sfondo ----
(function () {
  if (ridotto) return;
  const box = document.querySelector('.floaters');
  const em = ['💛', '☕', '✨', '🌿', '🥐'];
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('span');
    s.textContent = em[i % em.length];
    s.style.left = Math.random() * 100 + '%';
    s.style.fontSize = 14 + Math.random() * 18 + 'px';
    s.style.animationDuration = 14 + Math.random() * 16 + 's';
    s.style.animationDelay = -Math.random() * 20 + 's';
    box.appendChild(s);
  }
})();

// ---- Avvio ----
function aggiornaTutto() {
  disegna();
  aggiornaStato();
  $('modo').textContent = Store.modo === 'cloud'
    ? '☁️ Calendario condiviso: le modifiche le vedono tutti, subito'
    : `💾 Modalità locale: le modifiche restano su questo dispositivo${Store.errore ? ' (' + Store.errore + ')' : ''}`;
}
$('anno').textContent = new Date().getFullYear();
aggiornaTutto();
Store.init(aggiornaTutto);
setInterval(aggiornaStato, 30000);
