import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, Auth } from "firebase/auth";

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

export function getActiveFirebaseConfig(): FirebaseClientConfig | null {
  // 1. Check environment variables
  const envConfig: FirebaseClientConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
  };

  if (envConfig.apiKey && envConfig.projectId && !envConfig.apiKey.includes("your-api-key")) {
    return envConfig;
  }

  // 2. Check localStorage (for in-browser configuration via Settings)
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("traduccion_firebase_config");
      if (stored) {
        const parsed = JSON.parse(stored) as FirebaseClientConfig;
        if (parsed.apiKey && parsed.projectId) {
          return parsed;
        }
      }
    } catch {
      // ignore JSON parse error
    }
  }

  return null;
}

export function isFirebaseConfigured(): boolean {
  return getActiveFirebaseConfig() !== null;
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedGoogleProvider: GoogleAuthProvider | null = null;

export function getFirebaseInstance(): {
  app: FirebaseApp | null;
  auth: Auth | null;
  googleProvider: GoogleAuthProvider | null;
  isConfigured: boolean;
} {
  const config = getActiveFirebaseConfig();
  if (!config) {
    return {
      app: null,
      auth: null,
      googleProvider: null,
      isConfigured: false,
    };
  }

  try {
    if (!cachedApp) {
      cachedApp = getApps().length ? getApp() : initializeApp(config);
      cachedAuth = getAuth(cachedApp);
      cachedGoogleProvider = new GoogleAuthProvider();
      cachedGoogleProvider.setCustomParameters({ prompt: "select_account" });
    }
    return {
      app: cachedApp,
      auth: cachedAuth,
      googleProvider: cachedGoogleProvider,
      isConfigured: true,
    };
  } catch (err) {
    console.error("Failed to initialize Firebase:", err);
    return {
      app: null,
      auth: null,
      googleProvider: null,
      isConfigured: false,
    };
  }
}
