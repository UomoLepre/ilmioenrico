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

const $ = (id) => document.getElementById(id);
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

function tipoAlle(d) {
  const g = d.getDay(), h = d.getHours() + d.getMinutes() / 60;
  if (g === 6 && h >= CAFFE_INIZIO && h < CAFFE_FINE) return 'caffe';
  if (g >= 1 && g <= 5 && h >= ORA_INIZIO_LAVORO && h < ORA_FINE_LAVORO) return 'lavoro';
  return 'libero';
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
  const t = tipoAlle(ora);
  const el = $('stato');
  el.className = 'stato ' + t;
  el.textContent = {
    libero: '🟢 Enrico adesso è disponibile!',
    lavoro: '💼 Enrico adesso è al lavoro (si riposa alle 18!)',
    caffe: '☕ Enrico adesso è al caffè con Giorgio! Non disturbare 💛'
  }[t];

  $('banner').hidden = t !== 'caffe';
  if (t === 'caffe' && !aggiornaStato.festeggiato) { aggiornaStato.festeggiato = true; coriandoli(90); }

  const cd = $('countdown');
  if (t === 'caffe') { cd.textContent = 'Il caffè è in corso… goditelo! ☕'; return; }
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
    h += `<div class="giorno ${stessoGiorno(g, new Date()) ? 'oggi' : ''}" style="height:${(ORA_MAX - ORA_MIN) * PX_ORA}px">`;
    for (const b of blocchiGiorno(g)) {
      const top = (b.da - ORA_MIN) * PX_ORA, alt = (b.a - b.da) * PX_ORA - 2;
      if (b.tipo === 'caffe') {
        h += `<div class="blocco caffe" style="top:${top}px;height:${alt}px" data-caffe="1" tabindex="0" role="button" aria-label="Caffè con Giorgio, sabato mattina">
          <div class="tazza"><span class="vapore"></span><span class="vapore v2"></span><span class="vapore v3"></span>☕</div>
          <div>${b.testo}</div><small>${pad(CAFFE_INIZIO)}:00 – ${pad(CAFFE_FINE)}:00</small></div>`;
      } else {
        h += `<div class="blocco ${b.tipo}" style="top:${top}px;height:${alt}px">${b.testo}</div>`;
      }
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
    let testo = '🌿 Libero dopo le 18';
    if (g.getMonth() !== mese) cls.push('fuori');
    if (stessoGiorno(g, new Date())) cls.push('oggi');
    if (dow >= 1 && dow <= 5) { cls.push('lav'); testo = '💼 Lavoro 9–18<br>🌿 Libero dopo'; }
    else if (dow === 6) { cls.push('sab'); testo = 'Caffè con Giorgio'; }
    else testo = '🌿 Disponibile';
    h += `<div class="${cls.join(' ')}" ${dow === 6 ? 'data-caffe="1"' : ''}><span class="n">${g.getDate()}</span><span class="e">${testo}</span></div>`;
  }
  $('cal').innerHTML = h + '</div>';
}

function disegna() { (vista === 'sett' ? disegnaSettimana : disegnaMese)(); }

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
$('modale').onclick = (e) => { if (e.target === $('modale')) chiudiModale(); };
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') chiudiModale();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.caffe) { e.preventDefault(); apriModale(); }
});
$('cal').addEventListener('click', (e) => { if (e.target.closest('[data-caffe]')) apriModale(); });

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
function pioggiaEmoji(n) {
  if (ridotto) return;
  for (let i = 0; i < n; i++) particelle.push({
    e: EMOJI_FX[i % EMOJI_FX.length], x: Math.random() * innerWidth, y: -30 - Math.random() * 400,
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
$('anno').textContent = new Date().getFullYear();
disegna();
aggiornaStato();
setInterval(aggiornaStato, 30000);
