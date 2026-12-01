/**
 * Template Konfigurasi Firebase (Cloud Firestore & Firebase Authentication)
 *
 * PETUNJUK KONFIGURASI:
 * 1. Buat proyek di Firebase Console (https://console.firebase.google.com).
 * 2. Aktifkan Firebase Authentication (provider Email/Password dan/atau Google).
 * 3. Buat database Cloud Firestore (pilih lokasi terdekat, mis. asia-southeast2).
 * 4. Daftarkan Web App di Project Settings untuk mendapatkan firebaseConfig.
 * 5. Salin nilai kredensial ke file `.env` berdasarkan `.env.example`:
 *    VITE_FIREBASE_API_KEY=...
 *    VITE_FIREBASE_AUTH_DOMAIN=...
 *    VITE_FIREBASE_PROJECT_ID=...
 *    VITE_FIREBASE_STORAGE_BUCKET=...
 *    VITE_FIREBASE_MESSAGING_SENDER_ID=...
 *    VITE_FIREBASE_APP_ID=...
 * 6. Pasang paket `firebase` (`npm install firebase`) lalu inisialisasi menggunakan template ini.
 *
 * CATATAN KEAMANAN: Jangan pernah menaruh API Key secara hardcode atau mengarang kredensial.
 */

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export const firebaseConfigTemplate: FirebaseWebConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfigTemplate.apiKey &&
      firebaseConfigTemplate.authDomain &&
      firebaseConfigTemplate.projectId &&
      firebaseConfigTemplate.appId
  );
}
