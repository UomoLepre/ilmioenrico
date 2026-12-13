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
Gli impegni stanno nel file `eventi.json` di questo repo.
- **Guardare**: tutti, senza login. Il sito legge il file dall'API di GitHub, quindi dopo un refresh (o col pulsante 🔄) si vede sempre l'ultima versione.
- **Modificare**: serve la *chiave*. Ogni salvataggio fa un commit su `eventi.json` (es. «📅 Aggiunto: cena 2026-12-18 19-21»). Se due persone salvano insieme, il sito rilegge il file e riprova, senza sovrascrivere l'altro.

### Creare la chiave (una volta sola)
1. Da loggato come **UomoLepre** vai su https://github.com/settings/personal-access-tokens/new
2. Nome a piacere, scegli la scadenza.
3. *Repository access* → *Only select repositories* → `ilmioenrico`.
4. *Permissions → Repository → Contents* → **Read and write**.
5. *Generate token*, copialo, poi sul sito premi «🔑 Modalità modifica» (in fondo) e incollalo.

La chiave resta solo nel browser di chi la inserisce (mai nel codice né nel repo). Chi non la ha può solo guardare. Se la chiave viene condivisa, chi la ha può modificare `eventi.json`: revocala da GitHub quando vuoi.
