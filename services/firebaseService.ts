import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  onSnapshot,
  query,
  where,
  orderBy,
  setDoc
} from "firebase/firestore";
import { 
  ref, 
  uploadBytes, 
  getDownloadURL, 
  deleteObject 
} from "firebase/storage";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  User as FirebaseUser
} from "firebase/auth";
import { db, storage, auth } from "../lib/firebase";
import { Lote, User, CorretorProfile, ProprietarioProfile, MunicipioDir } from "../types";

// --- AUTHENTICATION ---
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const loginWithGoogle = async () => {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
};

export const logoutFromFirebase = async () => {
  await signOut(auth);
};

// Login com E-mail e Senha no Firebase Auth
export const loginWithEmailAndPassword = async (email: string, password: string) => {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
};

export const onAuthChange = (callback: (user: FirebaseUser | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// Helper to recursively remove undefined values (unsupported by Firestore)
const removeUndefined = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj
      .map(v => (v && typeof v === 'object' && !(v instanceof File) && !(v instanceof Blob)) ? removeUndefined(v) : v)
      .filter(v => v !== undefined);
  } else if (obj && typeof obj === 'object' && !(obj instanceof File) && !(obj instanceof Blob)) {
    return Object.fromEntries(
      Object.entries(obj)
        .map(([k, v]) => [k, (v && typeof v === 'object' && !(v instanceof File) && !(v instanceof Blob)) ? removeUndefined(v) : v])
        .filter(([_, v]) => v !== undefined)
    );
  }
  return obj;
};

// --- LOTES ---
const LOTES_COLLECTION = "lotes";

export const subscribeToLotes = (callback: (lotes: Lote[]) => void) => {
  const q = query(collection(db, LOTES_COLLECTION));
  return onSnapshot(q, (snapshot) => {
    const lotes = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    })) as Lote[];
    callback(lotes);
  }, (error) => {
    console.error("Firestore Subscribe Error:", error);
  });
};

export const saveLoteToFirebase = async (lote: Lote) => {
  const cleanLote = removeUndefined(lote);
  if (cleanLote.id && !cleanLote.id.startsWith('temp-')) {
    const { id, ...data } = cleanLote;
    const loteRef = doc(db, LOTES_COLLECTION, id);
    await setDoc(loteRef, data as any, { merge: true });
    return id;
  } else {
    const { id, ...data } = cleanLote;
    const docRef = await addDoc(collection(db, LOTES_COLLECTION), data);
    return docRef.id;
  }
};

export const deleteLoteFromFirebase = async (id: string) => {
  await deleteDoc(doc(db, LOTES_COLLECTION, id));
};

// --- USERS ---
const USERS_COLLECTION = "users";

export const getFirebaseUsers = async (): Promise<User[]> => {
  try {
    const snapshot = await getDocs(collection(db, USERS_COLLECTION));
    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    })) as User[];
  } catch (err) {
    console.error("Error fetching users:", err);
    return [];
  }
};

export const saveUserToFirebase = async (user: User) => {
  const cleanUser = removeUndefined(user);
  if (cleanUser.id) {
    const { id, ...data } = cleanUser;
    await updateDoc(doc(db, USERS_COLLECTION, id), data as any);
    return id;
  } else {
    const { id: _id, ...data } = cleanUser;
    const docRef = await addDoc(collection(db, USERS_COLLECTION), data);
    return docRef.id;
  }
};

export const deleteUserFromFirebase = async (id: string) => {
  await deleteDoc(doc(db, USERS_COLLECTION, id));
};

// --- CORRETORES ---
const CORRETORES_COLLECTION = "corretores";

export const subscribeToCorretores = (callback: (corretores: CorretorProfile[]) => void) => {
  const q = query(collection(db, CORRETORES_COLLECTION));
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as CorretorProfile[];
    callback(data);
  }, (error) => {
    console.error("Firestore Corretores Error:", error);
  });
};

export const saveCorretorToFirebase = async (corretor: CorretorProfile): Promise<string> => {
  const cleanCorretor = removeUndefined(corretor);
  if (cleanCorretor.id && !cleanCorretor.id.startsWith('temp-')) {
    const { id, ...data } = cleanCorretor;
    await updateDoc(doc(db, CORRETORES_COLLECTION, id), data as any);
    return id;
  } else {
    const { id: _id, ...data } = cleanCorretor;
    const docRef = await addDoc(collection(db, CORRETORES_COLLECTION), { ...data, createdAt: new Date().toISOString() });
    return docRef.id;
  }
};

export const deleteCorretorFromFirebase = async (id: string) => {
  await deleteDoc(doc(db, CORRETORES_COLLECTION, id));
};

// --- PROPRIETARIOS ---
const PROPRIETARIOS_COLLECTION = "proprietarios";

export const subscribeToProprietarios = (callback: (proprietarios: ProprietarioProfile[]) => void) => {
  const q = query(collection(db, PROPRIETARIOS_COLLECTION));
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProprietarioProfile)));
  }, (error) => {
    console.error("Firestore Proprietarios Error:", error);
  });
};

export const saveProprietarioProfile = async (profile: ProprietarioProfile): Promise<string> => {
  const { id, ...data } = profile;
  if (id && !id.startsWith('temp-')) {
    await updateDoc(doc(db, PROPRIETARIOS_COLLECTION, id), data as any);
    return id;
  } else {
    const docRef = await addDoc(collection(db, PROPRIETARIOS_COLLECTION), { ...data, createdAt: new Date().toISOString() });
    return docRef.id;
  }
};

export const deleteProprietarioProfile = async (id: string) => {
  await deleteDoc(doc(db, PROPRIETARIOS_COLLECTION, id));
};

// --- MUNICÍPIOS DIRETÓRIO ---
const MUNICIPIOS_DIR_COLLECTION = "municipios_diretorio";

export const subscribeToMunicipiosDiretorio = (callback: (items: MunicipioDir[]) => void) => {
  return onSnapshot(collection(db, MUNICIPIOS_DIR_COLLECTION), (snapshot) => {
    const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as MunicipioDir[];
    callback(data);
  });
};

export const saveMunicipioDiretorio = async (municipio: MunicipioDir): Promise<string> => {
  const cleanMunicipio = removeUndefined(municipio);
  const now = new Date().toISOString();
  if (cleanMunicipio.id && !cleanMunicipio.id.startsWith('temp-')) {
    const { id, ...data } = cleanMunicipio;
    await updateDoc(doc(db, MUNICIPIOS_DIR_COLLECTION, id), { ...data, atualizadoEm: now } as any);
    return id;
  } else {
    const { id: _id, ...data } = cleanMunicipio;
    const docRef = await addDoc(collection(db, MUNICIPIOS_DIR_COLLECTION), { ...data, criadoEm: now, atualizadoEm: now });
    return docRef.id;
  }
};

export const deleteMunicipioDiretorio = async (id: string) => {
  await deleteDoc(doc(db, MUNICIPIOS_DIR_COLLECTION, id));
};

// --- STORAGE ---
export const uploadFile = async (file: File | string, path: string): Promise<string> => {
  if (typeof file === 'string') return file; // Already a URL
  
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return await getDownloadURL(storageRef);
};
