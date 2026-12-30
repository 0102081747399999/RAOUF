/**
 * RAOUF Store — Firebase SDK Initialization (v13.5.1 Modular)
 * Project: raouf-662e3
 * Includes: App, Analytics, Firestore, Storage, and Authentication
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  logEvent
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updatePassword,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  EmailAuthProvider
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// Web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyBXRKGy9co3R1LD5Vb4SZUhvYoKmnYTDMQ",
  authDomain: "raouf-662e3.firebaseapp.com",
  projectId: "raouf-662e3",
  storageBucket: "raouf-662e3.firebasestorage.app",
  messagingSenderId: "140887499143",
  appId: "1:140887499143:web:0800f681195da0f0db7322",
  measurementId: "G-FSRZ6YZFF7"
};

// Initialize Firebase Services
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);

// Initialize Analytics safely
export let analytics = null;
isAnalyticsSupported()
  .then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  })
  .catch(() => {
    analytics = null;
  });

export function trackEvent(eventName, params = {}) {
  try {
    if (analytics) {
      logEvent(analytics, eventName, params);
    }
  } catch (_) {}
}

export {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
  storageRef,
  uploadBytes,
  getDownloadURL,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updatePassword,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  EmailAuthProvider
};
