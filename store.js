'use strict';
// Store degli impegni: Firebase Realtime Database se configurato, altrimenti localStorage.
// Il "Caffè con Giorgio" NON è nel database: è fisso nel codice, quindi non si può cancellare.
(function () {
  const LS = 'enrico-eventi';
  const FB_VERSION = '10.12.2';
  const Store = { modo: 'locale', eventi: {}, onChange() {} };
  let fb = null;

  const leggiLocale = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } };
  const scriviLocale = () => localStorage.setItem(LS, JSON.stringify(Store.eventi));

  function usaLocale() {
    Store.modo = 'locale';
    fb = null;
    Store.eventi = leggiLocale();
    Store.onChange();
  }

  Store.init = async function (cb) {
    Store.onChange = cb;
    const cfg = window.FIREBASE_CONFIG;
    if (cfg && cfg.databaseURL) {
      try {
        const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
        const app = await import(base + 'firebase-app.js');
        const db = await import(base + 'firebase-database.js');
        const d = db.getDatabase(app.initializeApp(cfg));
        const r = db.ref(d, 'eventi');
        fb = { db, d, r };
        Store.modo = 'cloud';
        db.onValue(r, (snap) => { Store.eventi = snap.val() || {}; Store.onChange(); },
          (err) => { console.error('Firebase:', err); usaLocale(); });
        return;
      } catch (e) { console.error('Firebase non disponibile:', e); }
    }
    usaLocale();
  };

  Store.salva = async function (id, ev) {
    if (fb) {
      id = id || fb.db.push(fb.r).key;
      await fb.db.set(fb.db.ref(fb.d, 'eventi/' + id), ev);
    } else {
      id = id || 'l' + Date.now().toString(36);
      Store.eventi[id] = ev;
      scriviLocale();
      Store.onChange();
    }
    return id;
  };

  Store.elimina = async function (id) {
    if (fb) {
      await fb.db.remove(fb.db.ref(fb.d, 'eventi/' + id));
    } else {
      delete Store.eventi[id];
      scriviLocale();
      Store.onChange();
    }
  };

  window.Store = Store;
})();
