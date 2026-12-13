# Il mio Enrico 💛

Calendario di disponibilità di Enrico — sito statico (HTML/CSS/JS, nessuna build).

- 💼 Lun–Ven 9:00–18:00: al lavoro
- 🌿 Fuori orario di lavoro e nel weekend: disponibile
- ☕ Ogni sabato mattina (9:00–12:00): **caffè con Giorgio** — intoccabile, ogni tentativo di rimuoverlo scatena un easter egg
- ＋ Si possono aggiungere impegni (cena, ferie, calcetto… e l'«Appuntamento con Marghe» 💀)

Online: https://uomolepre.github.io/ilmioenrico/

## Prova in locale
`python3 -m http.server` e apri http://localhost:8000


## Come funzionano le modifiche
Gli impegni stanno in un **Firebase Realtime Database** (gratis). **Chiunque** può aggiungere, modificare ed eliminare impegni, senza login: tutti vedono le modifiche subito, anche senza refresh.

- Le regole (`database.rules.json`) accettano solo impegni validi: tipo ammesso, orari 0–24, titolo max 60 caratteri, nessun campo extra.
- Il **Caffè con Giorgio** non è nel database: è fisso nel codice, quindi nessuno può toglierlo (e ogni tentativo scatena un easter egg).
- La config in `config.js` non è un segreto: la sicurezza sta nelle regole.
- Se il database non risponde, il sito ripiega sulla «modalità locale» (modifiche solo su quel dispositivo).

Aggiornare le regole: `npx firebase-tools deploy --only database` (progetto in `.firebaserc`).
