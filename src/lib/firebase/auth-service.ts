import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from "firebase/auth";
import { getFirebaseInstance, isFirebaseConfigured } from "./config";
import { UserProfile, UserRole } from "@/types";
import {
  AVATAR_PRESETS,
  mergeUserProfileWithOverride,
  saveStoredProfileOverride,
} from "../storage/workspace-store";

const LOCAL_ACCOUNTS_KEY = "traduccion_registered_accounts_v1";

interface StoredAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: UserRole;
  avatarUrl: string;
  targetLanguages: string[];
  createdAt: string;
}

// Default demo passwords for local demo profiles
const DEMO_PASSWORDS: Record<string, string> = {
  "elena.rostova@traduccion.studio": "ElenaTrans2026!",
  "marcus.chen@traduccion.studio": "MarcusReview2026!",
  "sofia.martinez@traduccion.studio": "SofiaFreelance2026!",
  "leo.rivera@community.org": "LeoHobby2026!",
  "chloe.dupont@university.edu": "ChloeStudent2026!",
};

// SHA-256 hashing utility with salt using Web Crypto API
async function hashPassword(password: string, salt: string): Promise<string> {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    // Basic fallback for non-browser/test environments
    let hash = 0;
    const str = `${salt}:${password}`;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return hash.toString(16);
  }

  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}`);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function generateSalt(): string {
  if (typeof window !== "undefined" && window.crypto) {
    const array = new Uint8Array(16);
    window.crypto.getRandomValues(array);
    return Array.from(array).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(36).substring(2, 15);
}

let memoryAccounts: StoredAccount[] = [];

function getStoredAccounts(): StoredAccount[] {
  if (typeof window === "undefined") return memoryAccounts;
  try {
    const data = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return memoryAccounts;
  }
}

function saveStoredAccounts(accounts: StoredAccount[]) {
  if (typeof window === "undefined") {
    memoryAccounts = accounts;
    return;
  }
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (err) {
    console.error("Failed to save accounts:", err);
  }
}

export function isValidEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

// Human-friendly Firebase error message formatter
function formatFirebaseError(code: string, message: string): string {
  switch (code) {
    case "auth/invalid-email":
      return "Invalid email address format. Please enter a valid email (e.g. name@domain.com).";
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email or password. Please verify your credentials and try again.";
    case "auth/user-not-found":
      return "No account found with this email address. Please check your spelling or create an account.";
    case "auth/email-already-in-use":
      return "An account with this email address already exists. Please sign in instead.";
    case "auth/weak-password":
      return "Password is too weak. Please use at least 6 characters.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/popup-closed-by-user":
      return "Sign in cancelled: Google popup was closed before completing authentication.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for OAuth in Firebase Console. Add 'localhost' to Authorized Domains in Firebase Authentication.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is not enabled in Firebase Console. Please enable it under Authentication > Sign-in method.";
    case "auth/too-many-requests":
      return "Access temporarily blocked due to too many failed login attempts. Please reset your password or try again later.";
    default:
      return message || "Authentication failed. Please verify your credentials and try again.";
  }
}

function mapFirebaseUserToProfile(user: FirebaseUser, role?: UserRole): UserProfile {
  return mergeUserProfileWithOverride({
    id: user.uid,
    name: user.displayName || user.email?.split("@")[0] || "Translator",
    email: user.email || "",
    role: role || "Hobbyist / Enthusiast",
    avatarUrl: user.photoURL || AVATAR_PRESETS[0].url,
    targetLanguages: ["en", "es"],
  });
}

/**
 * Sign In with Email & Password
 * Checks Firebase if configured; otherwise validates against hashed stored accounts and demo accounts.
 */
export async function signIn(emailInput: string, passwordInput: string): Promise<UserProfile> {
  const email = emailInput.trim();
  const password = passwordInput;

  if (!email) {
    throw new Error("Email address is required.");
  }
  if (!isValidEmail(email)) {
    throw new Error("Invalid email format. Please enter a valid email address (e.g., name@domain.com).");
  }
  if (!password) {
    throw new Error("Password is required.");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }

  // 1. Try Firebase if configured
  const { auth, isConfigured } = getFirebaseInstance();
  if (isConfigured && auth) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return mapFirebaseUserToProfile(userCredential.user);
    } catch (err: unknown) {
      const fbErr = err as { code?: string; message?: string };
      throw new Error(formatFirebaseError(fbErr.code || "", fbErr.message || "Failed to sign in."));
    }
  }

  // 2. Local Verified Authentication (Strict Password & Email Verification)
  // Check demo accounts first
  const normalizedEmail = email.toLowerCase();
  if (DEMO_PASSWORDS[normalizedEmail]) {
    const requiredDemoPass = DEMO_PASSWORDS[normalizedEmail];
    if (password !== requiredDemoPass) {
      throw new Error(`Incorrect password for demo user ${email}. (Demo password is: ${requiredDemoPass})`);
    }
    // Return standard demo profile info merged with any saved profile customizations
    return mergeUserProfileWithOverride({
      id: `demo_${normalizedEmail.split("@")[0]}`,
      name: normalizedEmail.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      email: normalizedEmail,
      role: normalizedEmail.includes("chen")
        ? "Senior Reviewer"
        : normalizedEmail.includes("martinez")
        ? "Freelance Specialist"
        : normalizedEmail.includes("rivera")
        ? "Hobbyist / Enthusiast"
        : normalizedEmail.includes("dupont")
        ? "Student / Learner"
        : "Lead Translator",
      avatarUrl: AVATAR_PRESETS[0].url,
      targetLanguages: ["en", "es"],
    });
  }

  // Check stored registered accounts
  const accounts = getStoredAccounts();
  const found = accounts.find((a) => a.email.toLowerCase() === normalizedEmail);

  if (!found) {
    throw new Error("No account found with this email address. Please check your spelling or create an account.");
  }

  const computedHash = await hashPassword(password, found.salt);
  if (computedHash !== found.passwordHash) {
    throw new Error("Incorrect password. Please verify your credentials and try again.");
  }

  return mergeUserProfileWithOverride({
    id: found.id,
    name: found.name,
    email: found.email,
    role: found.role,
    avatarUrl: found.avatarUrl,
    targetLanguages: found.targetLanguages,
  });
}

/**
 * Sign Up with Email & Password
 * Checks Firebase if configured; otherwise creates a salted SHA-256 hashed user account locally.
 */
export async function signUp(
  nameInput: string,
  emailInput: string,
  passwordInput: string,
  roleInput: UserRole,
  avatarUrlInput: string,
  targetLangsInput: string[]
): Promise<UserProfile> {
  const name = nameInput.trim();
  const email = emailInput.trim();
  const password = passwordInput;

  if (!name) {
    throw new Error("Full name is required.");
  }
  if (!email) {
    throw new Error("Email address is required.");
  }
  if (!isValidEmail(email)) {
    throw new Error("Invalid email format. Please provide a valid email address (e.g., name@domain.com).");
  }
  if (!password) {
    throw new Error("Password is required.");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }

  // 1. Try Firebase if configured
  const { auth, isConfigured } = getFirebaseInstance();
  if (isConfigured && auth) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const chosenAvatar = avatarUrlInput || AVATAR_PRESETS[0].url;
      // Firebase Auth photoURL has a length limit and cannot store base64 data URLs
      const firebasePhotoUrl =
        !chosenAvatar.startsWith("data:") && chosenAvatar.length <= 1024 ? chosenAvatar : undefined;

      await updateProfile(userCredential.user, {
        displayName: name,
        ...(firebasePhotoUrl ? { photoURL: firebasePhotoUrl } : {}),
      });

      const profile: UserProfile = {
        id: userCredential.user.uid,
        name,
        email: userCredential.user.email || email,
        role: roleInput,
        avatarUrl: chosenAvatar,
        targetLanguages: targetLangsInput.length > 0 ? targetLangsInput : ["en", "es"],
      };
      saveStoredProfileOverride(profile);
      return profile;
    } catch (err: unknown) {
      const fbErr = err as { code?: string; message?: string };
      throw new Error(formatFirebaseError(fbErr.code || "", fbErr.message || "Failed to create account."));
    }
  }

  // 2. Local Account Registration with SHA-256 Salted Hash
  const accounts = getStoredAccounts();
  const existing = accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
  if (existing || DEMO_PASSWORDS[email.toLowerCase()]) {
    throw new Error("An account with this email address already exists. Please sign in instead.");
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);

  const newAccount: StoredAccount = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name,
    email,
    passwordHash,
    salt,
    role: roleInput,
    avatarUrl: avatarUrlInput || AVATAR_PRESETS[0].url,
    targetLanguages: targetLangsInput.length > 0 ? targetLangsInput : ["en", "es"],
    createdAt: new Date().toISOString(),
  };

  accounts.push(newAccount);
  saveStoredAccounts(accounts);

  return {
    id: newAccount.id,
    name: newAccount.name,
    email: newAccount.email,
    role: newAccount.role,
    avatarUrl: newAccount.avatarUrl,
    targetLanguages: newAccount.targetLanguages,
  };
}

/**
 * Sign In with Google Provider (Firebase Auth)
 */
export async function signInWithGoogle(): Promise<UserProfile> {
  const { auth, googleProvider, isConfigured } = getFirebaseInstance();
  if (!isConfigured || !auth || !googleProvider) {
    throw new Error(
      "Firebase is not configured for Google Sign-In yet. Please add your Firebase configuration in .env.local or Workspace Settings."
    );
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return mapFirebaseUserToProfile(result.user);
  } catch (err: unknown) {
    const fbErr = err as { code?: string; message?: string };
    throw new Error(formatFirebaseError(fbErr.code || "", fbErr.message || "Google sign-in failed."));
  }
}

/**
 * Sign Out
 */
export async function signOutUser(): Promise<void> {
  const { auth, isConfigured } = getFirebaseInstance();
  if (isConfigured && auth) {
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      console.error("Firebase signOut error:", err);
    }
  }
}

/**
 * Auth State Observer
 */
export function subscribeToAuthState(callback: (user: UserProfile | null) => void): () => void {
  const { auth, isConfigured } = getFirebaseInstance();
  if (!isConfigured || !auth) {
    return () => {};
  }

  return onAuthStateChanged(auth, (firebaseUser) => {
    if (firebaseUser) {
      callback(mapFirebaseUserToProfile(firebaseUser));
    } else {
      callback(null);
    }
  });
}

/**
 * Persists user profile changes locally (supporting base64 avatars) and syncs
 * supported fields (displayName, short http(s) photoURL) to Firebase Auth.
 */
export async function updateUserProfile(profile: UserProfile): Promise<void> {
  saveStoredProfileOverride(profile);

  const { auth, isConfigured } = getFirebaseInstance();
  if (isConfigured && auth?.currentUser && auth.currentUser.uid === profile.id) {
    try {
      const firebasePhotoUrl =
        profile.avatarUrl && !profile.avatarUrl.startsWith("data:") && profile.avatarUrl.length <= 1024
          ? profile.avatarUrl
          : undefined;
      await updateProfile(auth.currentUser, {
        displayName: profile.name,
        ...(firebasePhotoUrl ? { photoURL: firebasePhotoUrl } : {}),
      });
    } catch (err) {
      console.warn("Failed to sync profile update to Firebase Auth:", err);
    }
  }
}

export { isFirebaseConfigured, DEMO_PASSWORDS };
