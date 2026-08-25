import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDdP3Aq__wvTkecoOAkr0J-2Alg8hJKs_s",
  authDomain: "lotenza.firebaseapp.com",
  projectId: "lotenza",
  storageBucket: "lotenza.firebasestorage.app",
  messagingSenderId: "1077482062332",
  appId: "1:1077482062332:web:f339b2701e5dd29cc17279",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function testFirestore() {
  try {
    console.log("Testing Firestore access...");
    const querySnapshot = await getDocs(collection(db, "lotes"));
    console.log("Success! Found", querySnapshot.size, "documents in 'lotes' collection.");
    process.exit(0);
  } catch (err) {
    console.error("Firestore Error:", err);
    process.exit(1);
  }
}

testFirestore();
