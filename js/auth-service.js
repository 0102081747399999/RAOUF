/**
 * RAOUF Store — Admin Authentication & Security Service
 * Supports Firebase Authentication (Email/Password) as the primary real server-side lock.
 * When Firebase Auth Email/Password is not yet toggled ON in Firebase Console,
 * falls back smoothly to a Salted SHA-256 hash stored in Firestore (`admin_security/config`)
 * so the owner sets their own strong password on first visit — ZERO hardcoded plaintext passwords!
 */
import {
  auth,
  db,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updatePassword,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  EmailAuthProvider
} from "./firebase-config.js";

const SESSION_KEY = "raouf_admin_session_v1";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const SECURITY_DOC = () => doc(db, "admin_security", "config");

// Helper: Web Crypto SHA-256 hashing with per-admin random salt
async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const hashBuf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateSalt() {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function setLocalSession(email, mode = "firebase_auth") {
  const payload = {
    email: email.toLowerCase(),
    mode,
    expiresAt: Date.now() + SESSION_TTL_MS
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
}

function getLocalSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.expiresAt || Date.now() > parsed.expiresAt) {
      clearLocalSession();
      return null;
    }
    return parsed;
  } catch (_) {
    return null;
  }
}

function clearLocalSession() {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
}

/**
 * Checks whether an admin account already exists (either in Firebase Auth or Firestore config)
 */
export async function checkAdminSetupStatus() {
  let hasSecureVault = false;
  let configuredEmail = "";
  let firebaseAuthAvailable = true;

  try {
    const snap = await getDoc(SECURITY_DOC());
    if (snap.exists()) {
      const data = snap.data();
      hasSecureVault = Boolean(data.passwordHash || data.authMode === "firebase_auth");
      configuredEmail = data.email || "";
    }
  } catch (err) {
    // If Firestore rules already restrict admin_security reads to authenticated admins,
    // that means Firebase Auth + strict rules are already active!
    if (err?.code === "permission-denied") {
      return {
        isConfigured: true,
        configuredEmail: "",
        firebaseAuthOnly: true,
        firebaseAuthAvailable: true
      };
    }
  }

  // Probe whether Firebase Auth Email/Password is enabled
  try {
    const apiKey = auth.app.options.apiKey;
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: configuredEmail || "check@raoufstore.com",
          continueUri: window.location.origin
        })
      }
    );
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      if (body?.error?.message === "CONFIGURATION_NOT_FOUND") {
        firebaseAuthAvailable = false;
      }
    }
  } catch (_) {
    firebaseAuthAvailable = false;
  }

  return {
    isConfigured: hasSecureVault,
    configuredEmail,
    firebaseAuthOnly: false,
    firebaseAuthAvailable
  };
}

/**
 * One-time Admin Account Registration (Owner creates their own private email & strong password)
 */
export async function setupFirstAdminAccount(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("يرجى إدخال بريد إلكتروني صحيح");
  }
  if (!password || password.length < 8) {
    throw new Error("كلمة المرور يجب أن تكون 8 أحرف أو أرقام على الأقل");
  }

  // Prevent overwriting an existing admin account!
  const status = await checkAdminSetupStatus();
  if (status.isConfigured) {
    throw new Error("تم إعداد حساب المدير بالفعل — استخدم نموذج تسجيل الدخول");
  }

  // Attempt real Firebase Authentication signup first
  if (status.firebaseAuthAvailable) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await setDoc(SECURITY_DOC(), {
        email: cleanEmail,
        uid: cred.user.uid,
        authMode: "firebase_auth",
        createdAt: serverTimestamp()
      });
      setLocalSession(cleanEmail, "firebase_auth");
      return { email: cleanEmail, mode: "firebase_auth" };
    } catch (err) {
      if (err?.code === "auth/email-already-in-use") {
        throw new Error("هذا البريد مسجل بالفعل في Firebase — سجل الدخول مباشرة");
      }
      if (
        err?.code !== "auth/configuration-not-found" &&
        err?.code !== "auth/operation-not-allowed"
      ) {
        throw new Error("تعذر إنشاء الحساب: " + (err?.message || err?.code));
      }
    }
  }

  // Fallback: Salted SHA-256 hash stored in Firestore (NOT plaintext!)
  // Clearly marked as 'vault_hash' so Dashboard prompts owner to enable Firebase Auth for full server lock
  const salt = generateSalt();
  const passwordHash = await sha256Hex(`${salt}::${cleanEmail}::${password}`);
  await setDoc(SECURITY_DOC(), {
    email: cleanEmail,
    salt,
    passwordHash,
    authMode: "vault_hash",
    createdAt: serverTimestamp()
  });

  setLocalSession(cleanEmail, "vault_hash");
  return { email: cleanEmail, mode: "vault_hash" };
}

/**
 * Admin Sign In
 */
export async function loginAdmin(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور");
  }

  // 1. Try real Firebase Authentication first
  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    setLocalSession(cred.user.email || cleanEmail, "firebase_auth");
    return { email: cred.user.email || cleanEmail, mode: "firebase_auth" };
  } catch (err) {
    const code = err?.code || "";
    if (
      code !== "auth/configuration-not-found" &&
      code !== "auth/operation-not-allowed" &&
      code !== "auth/internal-error"
    ) {
      if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found"
      ) {
        throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      }
      if (code === "auth/too-many-requests") {
        throw new Error("تم إيقاف المحاولات مؤقتاً لكثرة المحاولات الخاطئة — انتظر قليلاً");
      }
      throw new Error("تعذر تسجيل الدخول: " + (err?.message || code));
    }
  }

  // 2. Fallback: verify against Salted SHA-256 hash stored in Firestore
  const snap = await getDoc(SECURITY_DOC());
  if (!snap.exists()) {
    throw new Error("لم يتم إنشاء حساب المدير بعد");
  }
  const data = snap.data();
  if ((data.email || "").toLowerCase() !== cleanEmail) {
    throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة");
  }
  const candidateHash = await sha256Hex(`${data.salt}::${cleanEmail}::${password}`);
  if (candidateHash !== data.passwordHash) {
    throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة");
  }

  setLocalSession(cleanEmail, "vault_hash");
  return { email: cleanEmail, mode: "vault_hash" };
}

/**
 * Change Admin Password securely
 */
export async function changeAdminPassword(currentPassword, newPassword) {
  if (!newPassword || newPassword.length < 8) {
    throw new Error("كلمة المرور الجديدة يجب أن تكون 8 أحرف أو أرقام على الأقل");
  }

  const fbUser = auth.currentUser;
  if (fbUser && fbUser.email) {
    const cred = EmailAuthProvider.credential(fbUser.email, currentPassword);
    await reauthenticateWithCredential(fbUser, cred);
    await updatePassword(fbUser, newPassword);
    return { mode: "firebase_auth" };
  }

  const session = getLocalSession();
  if (!session?.email) throw new Error("يرجى تسجيل الدخول أولاً");

  const snap = await getDoc(SECURITY_DOC());
  if (!snap.exists()) throw new Error("تعذر قراءة بيانات الأمان");
  const data = snap.data();
  const currentHash = await sha256Hex(`${data.salt}::${session.email}::${currentPassword}`);
  if (currentHash !== data.passwordHash) {
    throw new Error("كلمة المرور الحالية غير صحيحة");
  }

  const newSalt = generateSalt();
  const newHash = await sha256Hex(`${newSalt}::${session.email}::${newPassword}`);
  await setDoc(
    SECURITY_DOC(),
    {
      salt: newSalt,
      passwordHash: newHash,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
  return { mode: "vault_hash" };
}

export async function requestPasswordReset(email) {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

/**
 * Sign Out completely
 */
export async function logoutAdmin() {
  clearLocalSession();
  try {
    await signOut(auth);
  } catch (_) {}
}

/**
 * Returns active admin session if authenticated via Firebase Auth OR valid salted-hash session
 */
export function waitForAdminSession() {
  return new Promise((resolve) => {
    let resolved = false;
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (resolved) return;
      resolved = true;
      unsub();
      if (fbUser) {
        setLocalSession(fbUser.email || "admin", "firebase_auth");
        resolve({ email: fbUser.email, mode: "firebase_auth", uid: fbUser.uid });
        return;
      }
      const local = getLocalSession();
      if (local && local.mode === "vault_hash") {
        resolve(local);
        return;
      }
      resolve(null);
    });

    // Safety timeout in case Auth SDK network probe stalls
    setTimeout(() => {
      if (resolved) return;
      resolved = true;
      try { unsub(); } catch (_) {}
      resolve(getLocalSession());
    }, 3500);
  });
}

export function generateStrictFirestoreRulesSnippet(adminEmail = "admin@raoufstore.com") {
  const safeEmail = (adminEmail || "admin@raoufstore.com").trim().toLowerCase();
  return `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.token.email == '${safeEmail}';
    }
    match /products/{productId} { allow read: if true; allow write: if isAdmin(); }
    match /categories/{catId} { allow read: if true; allow write: if isAdmin(); }
    match /offers/{offerId} { allow read: if true; allow write: if isAdmin(); }
    match /reviews/{revId} { allow read: if true; allow write: if isAdmin(); }
    match /settings/{docId} { allow read: if true; allow write: if isAdmin(); }
    match /orders/{orderId} { allow create, get: if true; allow list, update, delete: if isAdmin(); }
    match /messages/{msgId} { allow create: if true; allow read, update, delete: if isAdmin(); }
    match /carts/{cartId} { allow read, write: if true; }
    match /admin_security/{docId} { allow read, write: if isAdmin(); }
  }
}`;
}
