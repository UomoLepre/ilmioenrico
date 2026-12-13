'use strict';
// Store degli impegni: Firebase Realtime Database (condiviso, tempo reale, modificabile da tutti).
// Se Firebase non è configurato o non risponde, ripiega su localStorage (solo questo dispositivo).
// Il "Caffè con Giorgio" NON è nel database: è fisso nel codice, quindi non si può cancellare.
(function () {
  const LS = 'enrico-eventi';
  const FB_VERSION = '10.12.2';
  const TIPI_OK = ['cena', 'aperitivo', 'giochi', 'palestra', 'cinema', 'calcetto', 'ferie', 'malato', 'custom', 'marghe'];

  const Store = { modo: 'locale', eventi: {}, aggiornatoAlle: null, errore: null, onChange() {} };
  let fb = null;

  const err = (codice) => Object.assign(new Error(codice), { codice });

  // Tiene solo impegni validi: i dati arrivano da un database pubblico, non ci si fida.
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
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || id.startsWith('__')) continue;
      const ok = pulisciEv(ev);
      if (ok) out[id] = ok;
    }
    return out;
  }

  const leggiLocale = () => { try { return pulisci(JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return {}; } };
  const scriviLocale = () => localStorage.setItem(LS, JSON.stringify(Store.eventi));

  function usaLocale(motivo) {
    Store.modo = 'locale';
    Store.errore = motivo || null;
    fb = null;
    Store.eventi = leggiLocale();
    Store.aggiornatoAlle = new Date();
    Store.onChange();
  }

  Store.init = async function (cb) {
    Store.onChange = cb;
    const cfg = window.FIREBASE_CONFIG;
    if (!(cfg && cfg.databaseURL)) { usaLocale(); return; }
    try {
      const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
      const app = await import(base + 'firebase-app.js');
      const db = await import(base + 'firebase-database.js');
      const d = db.getDatabase(app.initializeApp(cfg));
      const r = db.ref(d, 'eventi');
      fb = { db, d, r };
      Store.modo = 'cloud';
      db.onValue(r, (snap) => {
        Store.eventi = pulisci(snap.val());
        Store.aggiornatoAlle = new Date();
        Store.errore = null;
        Store.onChange();
      }, (e) => { console.error('Firebase:', e); usaLocale('Database condiviso non raggiungibile'); });
    } catch (e) {
      console.error('Firebase non disponibile:', e);
      usaLocale('Database condiviso non raggiungibile');
    }
  };

  Store.salva = async function (id, ev) {
    const pulito = pulisciEv(ev);
    if (!pulito) throw err('DATI_NON_VALIDI');
    id = id || 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    if (fb) {
      try { await fb.db.set(fb.db.ref(fb.d, 'eventi/' + id), pulito); } catch (e) { console.error(e); throw err('RETE'); }
    } else {
      Store.eventi[id] = pulito;
      scriviLocale();
      Store.onChange();
    }
    return id;
  };

  Store.elimina = async function (id) {
    if (fb) {
      try { await fb.db.remove(fb.db.ref(fb.d, 'eventi/' + id)); } catch (e) { console.error(e); throw err('RETE'); }
    } else {
      delete Store.eventi[id];
      scriviLocale();
      Store.onChange();
    }
  };

  window.Store = Store;
})();
