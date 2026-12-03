// Firebase-Konfiguration der Familien-App (Projekt "we-re-hungry").
// Kommt aus der Firebase-Konsole: Projekteinstellungen (Zahnrad) -> "Meine Apps" -> Web-App -> "SDK-Einrichtung und -Konfiguration" -> "Konfiguration".
// Diese Werte sind keine Geheimnisse (sie stehen in jeder Firebase-Web-App im Browser);
// den Zugriff schuetzen die Google-Anmeldung und die Firestore-Regeln in firestore.rules.
// Steht hier null, speichert die App nur lokal auf dem Geraet.
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCn8XMEZt70tpOvs2Ukn7NgLC4q4mMKSh8",
  authDomain: "we-re-hungry.firebaseapp.com",
  projectId: "we-re-hungry",
  storageBucket: "we-re-hungry.firebasestorage.app",
  messagingSenderId: "204549242155",
  appId: "1:204549242155:web:93b2b4e638fa4a14c9596e",
};

// reCAPTCHA-Enterprise-Websiteschluessel fuer Firebase App Check (oeffentlich, nur fuer josontag-git.github.io gueltig).
window.FIREBASE_APPCHECK_SITE_KEY = "6Ld2jT4uAAAAADpdV0qFKtBSLwHLmgT5ttb10Qt5";
