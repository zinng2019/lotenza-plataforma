import { initializeApp } from "firebase/app";
import { getStorage, ref, uploadString, getDownloadURL } from "firebase/storage";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDdP3Aq__wvTkecoOAkr0J-2Alg8hJKs_s",
  authDomain: "lotenza.firebaseapp.com",
  projectId: "lotenza",
  storageBucket: "lotenza.firebasestorage.app",
  messagingSenderId: "1077482062332",
  appId: "1:1077482062332:web:f339b2701e5dd29cc17279",
};

const app = initializeApp(firebaseConfig);
const storage = getStorage(app);

async function testStorage() {
  try {
    const storageRef = ref(storage, 'test.txt');
    console.log("Uploading test file...");
    await uploadString(storageRef, 'hello world');
    const url = await getDownloadURL(storageRef);
    console.log("Success! File uploaded at:", url);
    process.exit(0);
  } catch (err) {
    console.error("Storage Error:", err);
    process.exit(1);
  }
}

testStorage();
