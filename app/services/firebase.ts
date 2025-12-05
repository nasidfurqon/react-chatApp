import { initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
} from "firebase/auth";

import * as FileSystem from "expo-file-system/legacy";
import {
  addDoc,
  collection,
  CollectionReference,
  DocumentData,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA8AvmEcRWc0UGAM_CSERXucoX9u7O5Yvs",
  authDomain: "local-storage-40bcb.firebaseapp.com",
  projectId: "local-storage-40bcb",
  storageBucket: "local-storage-40bcb.appspot.com",
  messagingSenderId: "181224548628",
  appId: "1:181224548628:web:f847e6db20d44edb64ba01",
  measurementId: "G-PYQ6YS9PWN",
};
const app = initializeApp(firebaseConfig);

const authInstance = getAuth(app);
export const auth = authInstance;
export const db = getFirestore(app);
export const messagesCollection = collection(
  db,
  "messages"
) as CollectionReference<DocumentData>;

const saveUserToFirestore = async (uid: string, email: string) => {
  try {
    const usersRef = collection(db, "users");
    const snapshot = await getDocs(usersRef);
    const exists = snapshot.docs.some((doc) => doc.data().uid === uid);
    if (!exists) {
      await addDoc(usersRef, { uid, email, createdAt: serverTimestamp() });
    }
  } catch (err) {
    console.warn("saveUserToFirestore error", err);
  }
};

export const registerWithEmail = async (email: string, password: string) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    const user = userCredential.user;
    const { saveLogin } = await import("./mmkv");
    saveLogin(user.uid, email);

    await saveUserToFirestore(user.uid, email);

    return { localId: user.uid, email: user.email };
  } catch (error: any) {
    throw error;
  }
};

export const loginWithEmail = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );
    const user = userCredential.user;
    const { saveLogin } = await import("./mmkv");
    saveLogin(user.uid, email);
    await saveUserToFirestore(user.uid, email);

    return { localId: user.uid, email: user.email };
  } catch (error: any) {
    throw error;
  }
};

export const fetchAllUsers = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, "users"));
    const data = querySnapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
    }));
    return data as any[];
  } catch (error) {
    console.error("Error fetching users:", error);
    throw error;
  }
};

export const uploadImageFile = async (fileUri: string, path: string) => {
  try {
    const base64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const mimeType = fileUri.match(/\.(jpg|jpeg)$/i)
      ? "image/jpeg"
      : fileUri.match(/\.png$/i)
      ? "image/png"
      : fileUri.match(/\.gif$/i)
      ? "image/gif"
      : fileUri.match(/\.webp$/i)
      ? "image/webp"
      : "image/jpeg";
    const dataUri = `data:${mimeType};base64,${base64}`;
    console.log("Image converted to base64, size:", base64.length);
    return dataUri;
  } catch (err) {
    console.error("uploadImageFile base64 conversion error", err);
    throw new Error("Failed to convert image to base64.");
  }
};

export {
  addDoc,
  collection,
  onAuthStateChanged,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  signInAnonymously,
};
