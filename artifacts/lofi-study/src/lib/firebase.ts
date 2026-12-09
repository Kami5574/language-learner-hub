import { initializeApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

export const IS_MOCK_MODE = false;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (!IS_MOCK_MODE) {
  const firebaseConfig = {
    apiKey: "AIzaSyAUA0-WUDSMskxxCKIlXbr58nxVoohbcXE",
    authDomain: "english-learn-project-d0cf9.firebaseapp.com",
    projectId: "english-learn-project-d0cf9",
    storageBucket: "english-learn-project-d0cf9.firebasestorage.app",
    messagingSenderId: "284388566594",
    appId: "1:284388566594:web:365dff5cd15a6a228f6fdb",
    measurementId: "G-FSCK76SG3P"
  };
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
