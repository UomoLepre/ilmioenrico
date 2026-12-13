// Configurazione Firebase (Realtime Database) per condividere il calendario tra tutti.
// Finché è `null` il sito funziona in "modalità locale" (le modifiche restano solo sul dispositivo).
// Per attivare la condivisione, sostituisci null con l'oggetto firebaseConfig della tua web app, es.:
//
// window.FIREBASE_CONFIG = {
//   apiKey: "...",
//   authDomain: "TUO-PROGETTO.firebaseapp.com",
//   databaseURL: "https://TUO-PROGETTO-default-rtdb.europe-west1.firebasedatabase.app",
//   projectId: "TUO-PROGETTO",
//   appId: "..."
// };
window.FIREBASE_CONFIG = null;
