'use strict';
// Store degli impegni: i dati vivono nel file `eventi.json` del repo GitHub.
//  - Lettura: per tutti, senza login (API GitHub, sempre l'ultima versione).
//  - Scrittura: serve una "chiave" (token GitHub fine-grained con Contents: Read and write
//    solo su questo repo), salvata nel localStorage del browser e mai nel codice.
// Il "Caffè con Giorgio" NON è nei dati: è fisso nel codice, quindi non si può cancellare.
(function () {
  const REPO = 'UomoLepre/ilmioenrico';
  const FILE = 'eventi.json';
  const BRANCH = 'main';
  const API = `https://api.github.com/repos/${REPO}/contents/${FILE}`;
  const LS_TOKEN = 'enrico-token';
  const TIPI_OK = ['cena', 'aperitivo', 'giochi', 'palestra', 'cinema', 'calcetto', 'ferie', 'malato', 'custom', 'marghe'];

  const Store = { modo: 'repo', eventi: {}, aggiornatoAlle: null, errore: null, onChange() {} };

  const err = (codice) => Object.assign(new Error(codice), { codice });
  const token = () => { try { return localStorage.getItem(LS_TOKEN) || ''; } catch (e) { return ''; } };

  // base64 sicuro per UTF-8 (emoji incluse)
  const codifica = (txt) => {
    let bin = '';
    new TextEncoder().encode(txt).forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  };
  const decodifica = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

  // Tiene solo impegni validi: i dati arrivano da un file pubblico, non ci si fida.
  function pulisciEv(ev) {
    if (!ev || typeof ev !== 'object') return null;
    const { data, tipo, da, a, titolo, settimanale } = ev;
    if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return null;
    if (!TIPI_OK.includes(tipo)) return null;
    if (!Number.isInteger(da) || !Number.isInteger(a) || da < 0 || a > 24 || a <= da) return null;
    return { data, tipo, da, a, titolo: typeof titolo === 'string' ? titolo.slice(0, 60) : '', settimanale: settimanale === true };
  }
  function pulisci(obj) {
    const out = {};
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
    for (const [id, ev] of Object.entries(obj)) {
      if (!/^[A-Za-z0-9-]{1,40}$/.test(id)) continue;
      const ok = pulisciEv(ev);
      if (ok) out[id] = ok;
    }
    return out;
  }
  const descrivi = (ev) => `${ev.tipo} ${ev.data} ${ev.da}-${ev.a}${ev.titolo ? ' "' + ev.titolo + '"' : ''}${ev.settimanale ? ' (ogni settimana)' : ''}`;

  // ---- Lettura pubblica ----
  async function leggiPubblico() {
    try {
      const r = await fetch(`${API}?ref=${BRANCH}&t=${Date.now()}`, { headers: { Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' });
      if (r.status === 404) return {};
      if (r.ok) return pulisci(JSON.parse(await r.text()));
    } catch (e) { /* si prova il fallback */ }
    // Fallback (es. limite di richieste dell'API): il file servito da Pages, può essere indietro di qualche minuto.
    const r2 = await fetch(`${FILE}?v=${Date.now()}`, { cache: 'no-store' });
    if (!r2.ok) throw err('RETE');
    return pulisci(await r2.json());
  }

  Store.ricarica = async function () {
    try {
      Store.eventi = await leggiPubblico();
      Store.aggiornatoAlle = new Date();
      Store.errore = null;
    } catch (e) {
      Store.errore = 'Non riesco a leggere i dati dal repo';
    }
    Store.onChange();
  };

  Store.init = async function (cb) {
    Store.onChange = cb;
    await Store.ricarica();
    setInterval(() => { if (!document.hidden) Store.ricarica(); }, 5 * 60 * 1000);
  };

  // ---- Chiave ----
  Store.haChiave = () => !!token();
  Store.esci = () => { try { localStorage.removeItem(LS_TOKEN); } catch (e) { /* niente */ } };
  Store.impostaChiave = async function (tok) {
    tok = (tok || '').trim();
    if (!tok) throw err('CHIAVE_NON_VALIDA');
    let r;
    try {
      r = await fetch(`https://api.github.com/repos/${REPO}`, { headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + tok }, cache: 'no-store' });
    } catch (e) { throw err('RETE'); }
    if (r.status === 401 || r.status === 404) throw err('CHIAVE_NON_VALIDA');
    if (!r.ok) throw err('RETE');
    const j = await r.json();
    if (j.permissions && j.permissions.push === false) throw err('NO_PERMESSI');
    localStorage.setItem(LS_TOKEN, tok);
  };

  // ---- Scrittura: rilegge il file, applica la modifica, fa commit. Riprova se qualcuno ha scritto nel frattempo ----
  async function scrivi(applica) {
    const tok = token();
    if (!tok) throw err('NO_CHIAVE');
    const auth = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + tok };
    for (let tentativo = 0; tentativo < 3; tentativo++) {
      let r;
      try { r = await fetch(`${API}?ref=${BRANCH}&t=${Date.now()}`, { headers: auth, cache: 'no-store' }); } catch (e) { throw err('RETE'); }
      let sha, dati = {};
      if (r.status === 401) throw err('CHIAVE_NON_VALIDA');
      if (r.status === 403) throw err('NO_PERMESSI');
      if (r.ok) {
        const j = await r.json();
        sha = j.sha;
        try { dati = pulisci(JSON.parse(decodifica(j.content))); } catch (e) { dati = {}; }
      } else if (r.status !== 404) throw err('RETE');

      const messaggio = applica(dati);
      const body = { message: messaggio, content: codifica(JSON.stringify(dati, null, 2) + '\n'), branch: BRANCH };
      if (sha) body.sha = sha;

      let p;
      try { p = await fetch(API, { method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch (e) { throw err('RETE'); }
      if (p.ok) {
        Store.eventi = dati;
        Store.aggiornatoAlle = new Date();
        Store.errore = null;
        Store.onChange();
        return;
      }
      if (p.status === 401) throw err('CHIAVE_NON_VALIDA');
      if (p.status === 403) throw err('NO_PERMESSI');
      if (p.status !== 409 && p.status !== 422) throw err('RETE');
      // 409/422: file cambiato nel frattempo → si rilegge e si riprova
    }
    throw err('CONFLITTO');
  }

  Store.salva = async function (id, ev) {
    id = id || 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const pulito = pulisciEv(ev);
    if (!pulito) throw err('DATI_NON_VALIDI');
    await scrivi((dati) => {
      const nuovo = !dati[id];
      dati[id] = pulito;
      return `${nuovo ? '📅 Aggiunto' : '✏️ Modificato'}: ${descrivi(pulito)}`;
    });
    return id;
  };

  Store.elimina = async function (id) {
    await scrivi((dati) => {
      const vecchio = dati[id];
      delete dati[id];
      return `🗑️ Eliminato: ${vecchio ? descrivi(vecchio) : id}`;
    });
  };

  window.Store = Store;
})();
