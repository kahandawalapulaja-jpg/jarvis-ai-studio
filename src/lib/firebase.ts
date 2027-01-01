import { initializeApp, getApps, getApp } from "firebase/app";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import type { StormRankState } from "../utils/gameRank.ts";
import type { ThemeMode, UiLang } from "../types.ts";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const ADMIN_EMAIL = "kahandawalapulaja@gmail.com";

export const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
} as const;

export type OperationType = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("the client is offline")
    ) {
      console.error("Please check your Firebase configuration.");
    }
    return false;
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  const cleanName = String(displayName || "").trim().slice(0, 50);
  if (cleanName) {
    await updateProfile(result.user, { displayName: cleanName }).catch(() => {});
  }
  await sendEmailVerification(result.user).catch(() => {});
  return result.user;
}

export async function resetPasswordByEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function sendVerificationEmailToCurrentUser(): Promise<void> {
  if (!auth.currentUser) return;
  await sendEmailVerification(auth.currentUser);
}

export function getFriendlyAuthError(err: unknown, isSi: boolean): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code || "")
      : "";
  switch (code) {
    case "auth/invalid-email":
      return isSi ? "වලංගු ඊමේල් ලිපිනයක් ඇතුළත් කරන්න." : "Please enter a valid email address.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return isSi
        ? "ඊමේල් ලිපිනය හෝ මුරපදය වැරදියි. නැවත පරීක්ෂා කරන්න."
        : "Incorrect email or password. Please check and try again.";
    case "auth/email-already-in-use":
      return isSi
        ? "මෙම ඊමේල් ලිපිනය දැනටමත් ලියාපදිංචි වී ඇත. Sign In කරන්න."
        : "An account already exists for this email. Please sign in.";
    case "auth/weak-password":
      return isSi
        ? "මුරපදය අවම වශයෙන් අකුරු 6ක්වත් විය යුතුය."
        : "Password must be at least 6 characters long.";
    case "auth/too-many-requests":
      return isSi
        ? "බොහෝ උත්සාහයන් සිදු විය. මඳ වේලාවකින් නැවත උත්සාහ කරන්න."
        : "Too many attempts. Please wait a moment and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return isSi ? "Google Sign-In අවලංගු කළා." : "Google sign-in was cancelled.";
    case "auth/popup-blocked":
      return isSi
        ? "ඔබේ browser එක popup එක අවහිර කළා. Popups allow කරලා නැවත Google සමඟ පිවිසෙන්න."
        : "Your browser blocked the sign-in popup. Please allow popups and try again.";
    case "auth/unauthorized-domain":
      return isSi
        ? "මෙම වෙබ් ලිපිනය සඳහා Google Sign-In තවමත් අනුමත කර නැත."
        : "Sign-in is not yet authorized for this web address.";
    case "auth/account-exists-with-different-credential":
      return isSi
        ? "මෙම ඊමේල් ලිපිනය වෙනත් පිවිසුම් ක්‍රමයකින් ලියාපදිංචි වී ඇත. Google හෝ ඊමේල් මඟින් නැවත උත්සාහ කරන්න."
        : "An account already exists with this email using a different sign-in method.";
    case "auth/user-disabled":
      return isSi
        ? "මෙම ගිණුම දැනට අක්‍රීය කර ඇත."
        : "This account has been disabled.";
    case "auth/operation-not-allowed":
      return isSi
        ? "ඊමේල් පිවිසුම දැනට ලබාගත නොහැක. කරුණාකර Google සමඟ පිවිසෙන්න."
        : "Email sign-in is currently unavailable. Please continue with Google.";
    case "auth/network-request-failed":
      return isSi
        ? "අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කර නැවත උත්සාහ කරන්න."
        : "Network error. Please check your connection and try again.";
    default:
      return isSi
        ? "පිවිසීම අසාර්ථක වුණා. නැවත උත්සාහ කරන්න."
        : "Could not complete sign-in. Please try again.";
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export interface CloudUserRecord {
  ownerId: string;
  displayName: string;
  memory: string;
  uiLang: UiLang;
  theme: ThemeMode;
  xp: number;
  wins: number;
  matches: number;
  streak: number;
  bestStreak: number;
  bestCombo: number;
  perfectWins: number;
  ultimatesLanded: number;
}

function clampInt(val: number, min: number, max: number): number {
  const n = Math.floor(Number(val) || 0);
  return Math.max(min, Math.min(max, n));
}

export function sanitizeCloudProfilePayload(
  uid: string,
  data: {
    displayName: string;
    memory: string;
    uiLang: UiLang;
    theme: ThemeMode;
    rank: StormRankState;
  }
): CloudUserRecord {
  const wins = clampInt(data.rank.wins, 0, 100000);
  const matches = clampInt(Math.max(wins, data.rank.matches), wins, 200000);
  const streak = clampInt(data.rank.streak, 0, 10000);
  const bestStreak = clampInt(Math.max(streak, data.rank.bestStreak), streak, 10000);
  const perfectWins = clampInt(Math.min(wins, data.rank.perfectWins), 0, wins);

  return {
    ownerId: uid.slice(0, 128),
    displayName: String(data.displayName || "").trim().slice(0, 50),
    memory: String(data.memory || "").trim().slice(0, 1500),
    uiLang: data.uiLang === "en" ? "en" : "si",
    theme: data.theme === "light" ? "light" : "dark",
    xp: clampInt(data.rank.xp, 0, 500000),
    wins,
    matches,
    streak,
    bestStreak,
    bestCombo: clampInt(data.rank.bestCombo, 0, 500),
    perfectWins,
    ultimatesLanded: clampInt(data.rank.ultimatesLanded, 0, 500000),
  };
}

export async function loadCloudUserProfile(
  uid: string
): Promise<CloudUserRecord | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<CloudUserRecord>;
    return {
      ownerId: uid,
      displayName: String(raw.displayName || "").slice(0, 50),
      memory: String(raw.memory || "").slice(0, 1500),
      uiLang: raw.uiLang === "en" ? "en" : "si",
      theme: raw.theme === "light" ? "light" : "dark",
      xp: clampInt(raw.xp ?? 0, 0, 500000),
      wins: clampInt(raw.wins ?? 0, 0, 100000),
      matches: clampInt(raw.matches ?? 0, 0, 200000),
      streak: clampInt(raw.streak ?? 0, 0, 10000),
      bestStreak: clampInt(raw.bestStreak ?? 0, 0, 10000),
      bestCombo: clampInt(raw.bestCombo ?? 0, 0, 500),
      perfectWins: clampInt(raw.perfectWins ?? 0, 0, 100000),
      ultimatesLanded: clampInt(raw.ultimatesLanded ?? 0, 0, 500000),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncCloudUserProfile(
  uid: string,
  payload: {
    displayName: string;
    memory: string;
    uiLang: UiLang;
    theme: ThemeMode;
    rank: StormRankState;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const clean = sanitizeCloudProfilePayload(uid, payload);
  try {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: clean.displayName,
        memory: clean.memory,
        uiLang: clean.uiLang,
        theme: clean.theme,
        xp: clean.xp,
        wins: clean.wins,
        matches: clean.matches,
        streak: clean.streak,
        bestStreak: clean.bestStreak,
        bestCombo: clean.bestCombo,
        perfectWins: clean.perfectWins,
        ultimatesLanded: clean.ultimatesLanded,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function claimDailyMissionCloud(
  uid: string,
  dateKey: string,
  gameSlug: "storm" | "robot" | "space" | "racing" | "puzzle" | "memory",
  xpBonus: number
): Promise<boolean> {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) return false;
  const path = `users/${uid}/dailyClaims/${dateKey}`;
  try {
    const claimRef = doc(db, "users", uid, "dailyClaims", dateKey);
    const existingSnap = await getDoc(claimRef);
    if (existingSnap.exists()) return false;
    await setDoc(claimRef, {
      ownerId: uid,
      dateKey,
      gameSlug,
      xpBonus: clampInt(xpBonus, 10, 250),
      claimedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listClaimedDailyDatesCloud(
  uid: string
): Promise<string[]> {
  const path = `users/${uid}/dailyClaims`;
  try {
    const q = query(
      collection(db, "users", uid, "dailyClaims"),
      where("ownerId", "==", uid),
      limit(45)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishEvolutionSummaryToFirestore(params: {
  uid: string;
  dateKey: string;
  titleEn: string;
  titleSi: string;
  summaryEn: string;
  summarySi: string;
  sourceMode: "gemini-grounded" | "gemini-generated" | "offline-template";
  highlights: string[];
}): Promise<void> {
  const path = `evolutionUpdates/${params.dateKey}`;
  try {
    await setDoc(doc(db, "evolutionUpdates", params.dateKey), {
      dateKey: params.dateKey.slice(0, 10),
      titleEn: params.titleEn.slice(0, 160),
      titleSi: params.titleSi.slice(0, 200),
      summaryEn: params.summaryEn.slice(0, 1200),
      summarySi: params.summarySi.slice(0, 1500),
      sourceMode: params.sourceMode,
      generatedAt: serverTimestamp(),
      authorUid: params.uid.slice(0, 128),
      highlights: params.highlights
        .slice(0, 8)
        .map((h) => String(h).slice(0, 200)),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
