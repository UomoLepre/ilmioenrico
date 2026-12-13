# Il mio Enrico 💛

Calendario di disponibilità di Enrico — sito statico (HTML/CSS/JS, nessuna build).

- 💼 Lun–Ven 9:00–18:00: al lavoro
- 🌿 Fuori orario di lavoro e nel weekend: disponibile
- ☕ Ogni sabato mattina (9:00–12:00): **caffè con Giorgio** — intoccabile, ogni tentativo di rimuoverlo scatena un easter egg
- ＋ Si possono aggiungere impegni (cena, ferie, calcetto… e l'«Appuntamento con Marghe» 💀)

Online: https://uomolepre.github.io/ilmioenrico/

## Prova in locale
`python3 -m http.server` e apri http://localhost:8000

## Condividere le modifiche con tutti (Firebase, gratis)
Senza configurazione le modifiche restano nel browser di chi le fa ("modalità locale").
Per condividerle:
1. Crea un progetto su https://console.firebase.google.com e aggiungi una **web app**.
2. Build → **Realtime Database** → crea database (europe-west1, modalità bloccata).
3. Scheda **Regole**: incolla il contenuto di `database.rules.json` e pubblica.
4. Copia `firebaseConfig` (con `databaseURL`) in `config.js` come `window.FIREBASE_CONFIG = {...}`.

Nota: non c'è login, quindi chi ha il link può modificare il calendario. Le regole limitano però cosa si può scrivere.
