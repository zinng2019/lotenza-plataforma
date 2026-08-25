import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDdP3Aq__wvTkecoOAkr0J-2Alg8hJKs_s",
  authDomain: "lotenza.firebaseapp.com",
  projectId: "lotenza",
  storageBucket: "lotenza.firebasestorage.app",
  messagingSenderId: "1077482062332",
  appId: "1:1077482062332:web:f339b2701e5dd29cc17279",
  measurementId: "G-7WCZV4YDPG"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);

export default app;
