import { initializeApp } from "firebase/app";
import { initializeFirestore, persistentLocalCache, persistentSingleTabManager } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBgzOWZhlhV5boyD27b55yUcxNADMphEDg",
  authDomain: "irfaniyeogrencitakip.firebaseapp.com",
  projectId: "irfaniyeogrencitakip",
  storageBucket: "irfaniyeogrencitakip.firebasestorage.app",
  messagingSenderId: "724194235624",
  appId: "1:724194235624:web:a7672e21405dacf3d5e55d"
};

const app = initializeApp(firebaseConfig);

// Çevrimdışı önbellek: PWA olarak yüklendiğinde internet kesilse bile
// son senkronize veriler görüntülenebilir/düzenlenebilir, bağlantı dönünce eşitlenir.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentSingleTabManager({}) })
});