import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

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

async function listUsers() {
  try {
    console.log("Fetching users from Firestore...");
    const querySnapshot = await getDocs(collection(db, "users"));
    console.log(`Found ${querySnapshot.size} users:`);
    querySnapshot.forEach(doc => {
      const data = doc.data();
      console.log(`ID: ${doc.id} | Username: ${data.username} | Role: ${data.role} | Email: ${data.email} | Password: ${data.password}`);
    });
    process.exit(0);
  } catch (err) {
    console.error("Error fetching users:", err);
    process.exit(1);
  }
}

listUsers();
