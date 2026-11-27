import { DocumentItem, FolderItem, UserProfile } from "../../types";

const LOCAL_STORAGE_DOCS_KEY = "traduccion_documents_v1";
const LOCAL_STORAGE_FOLDERS_KEY = "traduccion_folders_v1";
const LOCAL_STORAGE_USER_KEY = "traduccion_user_v1";
const LOCAL_STORAGE_AUTH_KEY = "traduccion_auth_status_v1";

export const DEFAULT_USER: UserProfile = {
  id: "user_001",
  name: "Elena Rostova",
  email: "elena.rostova@traduccion.studio",
  role: "Lead Translator",
  targetLanguages: ["en", "es", "fr", "de"],
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
};

export const AVATAR_PRESETS = [
  {
    id: "av_1",
    label: "Elena",
    url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  },
  {
    id: "av_2",
    label: "Marcus",
    url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  },
  {
    id: "av_3",
    label: "Sofia",
    url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  },
  {
    id: "av_4",
    label: "Alexander",
    url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  },
  {
    id: "av_5",
    label: "Amina",
    url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  },
  {
    id: "av_6",
    label: "Kenji",
    url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
  },
];

export const DEMO_USERS: UserProfile[] = [
  DEFAULT_USER,
  {
    id: "user_002",
    name: "Marcus Chen",
    email: "marcus.chen@traduccion.studio",
    role: "Senior Reviewer",
    targetLanguages: ["en", "zh", "ja"],
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  },
  {
    id: "user_003",
    name: "Sofia Martinez",
    email: "sofia.martinez@traduccion.studio",
    role: "Freelance Specialist",
    targetLanguages: ["es", "en", "pt", "it"],
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  },
  {
    id: "user_004",
    name: "Leo Rivera",
    email: "leo.rivera@community.org",
    role: "Hobbyist / Enthusiast",
    targetLanguages: ["en", "ja", "ko"],
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  },
  {
    id: "user_005",
    name: "Chloe Dupont",
    email: "chloe.dupont@university.edu",
    role: "Student / Learner",
    targetLanguages: ["fr", "en", "de"],
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  },
];

export const INITIAL_FOLDERS: FolderItem[] = [
  {
    id: "f_legal",
    parentId: null,
    name: "Legal & Commercial Contracts",
    color: "#6366f1", // Indigo
    createdAt: "2026-09-15T10:00:00Z",
  },
  {
    id: "f_tech",
    parentId: null,
    name: "Tech & Software Docs",
    color: "#10b981", // Emerald
    createdAt: "2026-09-20T14:30:00Z",
  },
  {
    id: "f_medical",
    parentId: null,
    name: "Medical Research & Clinical Trials",
    color: "#f59e0b", // Amber
    createdAt: "2026-09-28T09:15:00Z",
  },
];

export const INITIAL_DOCUMENTS: DocumentItem[] = [
  {
    id: "doc_master_legal_es",
    folderId: "f_legal",
    title: "Master Services Agreement (MSA) - Madrid",
    sourceLang: "es",
    targetLang: "en",
    status: "needs_review",
    fileType: "docx",
    totalSegments: 6,
    flaggedSegments: 2,
    verifiedSegments: 3,
    averageConfidence: 0.74,
    isFavorite: true,
    createdAt: "2026-10-01T14:00:00Z",
    updatedAt: "2026-10-02T19:30:00Z",
    segments: [
      {
        id: "seg_1",
        order: 1,
        sourceText: "El contrato entrará en vigor el día primero de mayo de 2026.",
        targetText: "The contract will enter into force on the first day of May 2026.",
        originalAiText: "The contract will enter into force on the first day of May 2026.",
        confidenceScore: 0.98,
        isFlagged: false,
        isHumanVerified: true,
        rubricScores: {
          lexicalCertainty: 0.99,
          idiomaticTransfer: 0.98,
          registerMatch: 0.97,
          syntacticClarity: 0.98,
        },
        alternatives: [
          {
            id: "alt_1_1",
            text: "This agreement shall become effective on May 1, 2026.",
            toneLabel: "formal",
            explanation: "Standard corporate agreement boilerplate style.",
          },
        ],
      },
      {
        id: "seg_2",
        order: 2,
        sourceText: "Si una de las partes tira la toalla, el litigio se resolverá por arbitraje vinculante.",
        targetText: "If one of the parties throws in the towel, the dispute will be resolved by binding arbitration.",
        originalAiText: "If one of the parties throws in the towel, the dispute will be resolved by binding arbitration.",
        confidenceScore: 0.48,
        isFlagged: true,
        flagReason: "Colloquial idiom 'tirar la toalla' is informal and inappropriate for a binding legal agreement.",
        isHumanVerified: false,
        rubricScores: {
          lexicalCertainty: 0.45,
          idiomaticTransfer: 0.40,
          registerMatch: 0.42,
          syntacticClarity: 0.65,
        },
        alternatives: [
          {
            id: "alt_2_1",
            text: "If either party withdraws from performance, the dispute shall be resolved through binding arbitration.",
            toneLabel: "legal",
            explanation: "High-formality legal standard wording for unilateral cessation.",
          },
          {
            id: "alt_2_2",
            text: "Should either party repudiate this agreement, the dispute will be settled by binding arbitration.",
            toneLabel: "formal",
            explanation: "Formal contract termination terminology.",
          },
          {
            id: "alt_2_3",
            text: "If either party yields, binding arbitration shall govern.",
            toneLabel: "concise",
            explanation: "Shorter, direct rendering.",
          },
        ],
      },
      {
        id: "seg_3",
        order: 3,
        sourceText: "Las partes se someten voluntariamente a la jurisdicción de los tribunales de Madrid capital.",
        targetText: "The parties voluntarily submit to the jurisdiction of the courts of Madrid capital.",
        originalAiText: "The parties voluntarily submit to the jurisdiction of the courts of Madrid capital.",
        confidenceScore: 0.95,
        isFlagged: false,
        isHumanVerified: true,
        rubricScores: {
          lexicalCertainty: 0.96,
          idiomaticTransfer: 0.95,
          registerMatch: 0.94,
          syntacticClarity: 0.95,
        },
        alternatives: [
          {
            id: "alt_3_1",
            text: "The parties hereby submit to the exclusive venue of the courts of Madrid.",
            toneLabel: "legal",
            explanation: "Explicit jurisdictional phrasing.",
          },
        ],
      },
      {
        id: "seg_4",
        order: 4,
        sourceText: "Se armó la de San Quintín durante la última asamblea general de accionistas tras revisar el balance.",
        targetText: "All hell broke loose during the last general shareholders' meeting after reviewing the balance sheet.",
        originalAiText: "All hell broke loose during the last general shareholders' meeting after reviewing the balance sheet.",
        confidenceScore: 0.42,
        isFlagged: true,
        flagReason: "Historical cultural idiom 'se armó la de San Quintín' requires formal business adaptation.",
        isHumanVerified: false,
        rubricScores: {
          lexicalCertainty: 0.40,
          idiomaticTransfer: 0.35,
          registerMatch: 0.45,
          syntacticClarity: 0.50,
        },
        alternatives: [
          {
            id: "alt_4_1",
            text: "A contentious dispute erupted during the last general shareholders' meeting upon review of the balance sheet.",
            toneLabel: "formal",
            explanation: "Objective executive record format.",
          },
          {
            id: "alt_4_2",
            text: "A major upheaval ensued at the recent general assembly of shareholders following balance sheet examination.",
            toneLabel: "concise",
            explanation: "Concise formal corporate summary.",
          },
        ],
      },
      {
        id: "seg_5",
        order: 5,
        sourceText: "Cualquier modificación a este acuerdo deberá constar por escrito debidamente firmado por los apoderados.",
        targetText: "Any amendment to this agreement must be executed in writing and duly signed by authorized representatives.",
        originalAiText: "Any amendment to this agreement must be executed in writing and duly signed by authorized representatives.",
        confidenceScore: 0.96,
        isFlagged: false,
        isHumanVerified: true,
        rubricScores: {
          lexicalCertainty: 0.97,
          idiomaticTransfer: 0.96,
          registerMatch: 0.95,
          syntacticClarity: 0.96,
        },
        alternatives: [],
      },
      {
        id: "seg_6",
        order: 6,
        sourceText: "El presente instrumento se firma en duplicado ejemplar a un solo efecto.",
        targetText: "This instrument is executed in two duplicate counterparts for a single legal effect.",
        originalAiText: "This instrument is executed in two duplicate counterparts for a single legal effect.",
        confidenceScore: 0.92,
        isFlagged: false,
        isHumanVerified: false,
        rubricScores: {
          lexicalCertainty: 0.93,
          idiomaticTransfer: 0.92,
          registerMatch: 0.92,
          syntacticClarity: 0.91,
        },
        alternatives: [],
      },
    ],
  },
  {
    id: "doc_tech_ai_es",
    folderId: "f_tech",
    title: "Arquitectura de Agentes Inteligentes v2.md",
    sourceLang: "es",
    targetLang: "en",
    status: "completed",
    fileType: "markdown",
    totalSegments: 4,
    flaggedSegments: 0,
    verifiedSegments: 4,
    averageConfidence: 0.94,
    isFavorite: false,
    createdAt: "2026-09-25T11:00:00Z",
    updatedAt: "2026-09-26T16:00:00Z",
    segments: [
      {
        id: "t_seg_1",
        order: 1,
        sourceText: "El sistema orquesta agentes autónomos mediante un bucle de razonamiento y ejecución de herramientas.",
        targetText: "The system orchestrates autonomous agents via a reasoning loop and tool execution pipeline.",
        originalAiText: "The system orchestrates autonomous agents via a reasoning loop and tool execution pipeline.",
        confidenceScore: 0.96,
        isFlagged: false,
        isHumanVerified: true,
        alternatives: [],
      },
      {
        id: "t_seg_2",
        order: 2,
        sourceText: "Los ingenieros tuvieron que ponerse las pilas para cumplir la fecha límite de entrega.",
        targetText: "The engineering team took proactive initiative to meet the project delivery milestone.",
        originalAiText: "The engineers had to step up their game to meet the delivery deadline.",
        confidenceScore: 0.88,
        isFlagged: false,
        isHumanVerified: true,
        alternatives: [],
      },
    ],
  },
];

export function getUserDocsStorageKey(userId?: string | null): string {
  if (!userId) return "traduccion_documents_guest_v1";
  return `traduccion_documents_${userId}_v1`;
}

export function getUserFoldersStorageKey(userId?: string | null): string {
  if (!userId) return "traduccion_folders_guest_v1";
  return `traduccion_folders_${userId}_v1`;
}

export function getStoredFolders(userId?: string | null): FolderItem[] {
  // If unauthenticated / guest, return empty folders list
  if (userId === null || userId === "") {
    return [];
  }

  if (typeof window === "undefined") return INITIAL_FOLDERS;

  // If no userId is specified (e.g. tests or legacy), use legacy key
  if (userId === undefined) {
    const raw = localStorage.getItem(LOCAL_STORAGE_FOLDERS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_FOLDERS_KEY, JSON.stringify(INITIAL_FOLDERS));
      return INITIAL_FOLDERS;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return INITIAL_FOLDERS;
    }
  }

  const key = getUserFoldersStorageKey(userId);
  const raw = localStorage.getItem(key);
  if (!raw) {
    // Elena Rostova (user_001) gets initial starter folders
    const initial = userId === "user_001"
      ? INITIAL_FOLDERS.map((f) => ({ ...f, userId }))
      : [];
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveStoredFolders(folders: FolderItem[], userId?: string | null) {
  if (typeof window === "undefined") return;
  if (userId === undefined) {
    localStorage.setItem(LOCAL_STORAGE_FOLDERS_KEY, JSON.stringify(folders));
    return;
  }
  if (!userId) return;
  const tagged = folders.map((f) => ({ ...f, userId }));
  localStorage.setItem(getUserFoldersStorageKey(userId), JSON.stringify(tagged));
}

export function getStoredDocuments(userId?: string | null): DocumentItem[] {
  // If unauthenticated / guest, do not expose any user's private documents
  if (userId === null || userId === "") {
    return [];
  }

  if (typeof window === "undefined") return INITIAL_DOCUMENTS;

  // If no userId is specified (e.g. tests or legacy), use legacy key
  if (userId === undefined) {
    const raw = localStorage.getItem(LOCAL_STORAGE_DOCS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_DOCS_KEY, JSON.stringify(INITIAL_DOCUMENTS));
      return INITIAL_DOCUMENTS;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return INITIAL_DOCUMENTS;
    }
  }

  // If unauthenticated / guest, do not expose any user's private documents
  if (!userId) {
    return [];
  }

  const key = getUserDocsStorageKey(userId);
  const raw = localStorage.getItem(key);

  if (!raw) {
    // If Elena (user_001), migrate legacy documents if they exist, or use INITIAL_DOCUMENTS
    if (userId === "user_001") {
      const legacyRaw = localStorage.getItem(LOCAL_STORAGE_DOCS_KEY);
      let elenaDocs: DocumentItem[] = INITIAL_DOCUMENTS;
      if (legacyRaw) {
        try {
          elenaDocs = JSON.parse(legacyRaw);
        } catch {
          elenaDocs = INITIAL_DOCUMENTS;
        }
      }
      const tagged = elenaDocs.map((d) => ({ ...d, userId: "user_001" }));
      localStorage.setItem(key, JSON.stringify(tagged));
      return tagged;
    }

    // Marcus Chen (user_002) gets his own dedicated review document
    if (userId === "user_002") {
      const marcusDocs: DocumentItem[] = [
        {
          ...INITIAL_DOCUMENTS[1],
          id: `doc_marcus_review_${Date.now()}`,
          userId: "user_002",
          folderId: null,
          title: "Marcus Chen — Technical AI Review Spec.md",
        },
      ];
      localStorage.setItem(key, JSON.stringify(marcusDocs));
      return marcusDocs;
    }

    // Any other user or new account starts with a fresh empty workspace
    localStorage.setItem(key, JSON.stringify([]));
    return [];
  }

  try {
    const parsed: DocumentItem[] = JSON.parse(raw);
    return parsed.filter((d) => !d.userId || d.userId === userId);
  } catch {
    return [];
  }
}

export function saveStoredDocuments(docs: DocumentItem[], userId?: string | null) {
  if (typeof window === "undefined") return;
  if (userId === undefined) {
    localStorage.setItem(LOCAL_STORAGE_DOCS_KEY, JSON.stringify(docs));
    return;
  }
  if (!userId) return;
  const tagged = docs.map((d) => ({ ...d, userId }));
  localStorage.setItem(getUserDocsStorageKey(userId), JSON.stringify(tagged));
}

const memoryProfileOverrides = new Map<string, Partial<UserProfile>>();

export function getUserProfileOverrideKey(userId: string): string {
  return `traduccion_profile_${userId}_v1`;
}

export function getStoredProfileOverride(userId: string): Partial<UserProfile> | null {
  if (!userId) return null;
  if (typeof window === "undefined") {
    return memoryProfileOverrides.get(userId) || null;
  }
  try {
    const raw = localStorage.getItem(getUserProfileOverrideKey(userId));
    return raw ? (JSON.parse(raw) as Partial<UserProfile>) : null;
  } catch {
    return null;
  }
}

export function saveStoredProfileOverride(user: UserProfile): void {
  if (!user.id) return;
  const override: Partial<UserProfile> = {
    name: user.name,
    role: user.role,
    avatarUrl: user.avatarUrl,
    targetLanguages: user.targetLanguages,
  };
  if (typeof window === "undefined") {
    memoryProfileOverrides.set(user.id, override);
    return;
  }
  try {
    localStorage.setItem(getUserProfileOverrideKey(user.id), JSON.stringify(override));
  } catch (err) {
    console.error("Failed to save profile override:", err);
  }
}

export function mergeUserProfileWithOverride(base: UserProfile): UserProfile {
  const override = getStoredProfileOverride(base.id);
  if (!override) return base;
  return {
    ...base,
    name: override.name || base.name,
    role: override.role || base.role,
    avatarUrl: override.avatarUrl || base.avatarUrl,
    targetLanguages:
      override.targetLanguages && override.targetLanguages.length > 0
        ? override.targetLanguages
        : base.targetLanguages,
  };
}

export function getStoredUser(): UserProfile {
  if (typeof window === "undefined") return DEFAULT_USER;
  const raw = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
  if (!raw) {
    try {
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(DEFAULT_USER));
    } catch {
      // ignore storage quota errors
    }
    return DEFAULT_USER;
  }
  try {
    const parsed = JSON.parse(raw) as UserProfile;
    return mergeUserProfileWithOverride(parsed);
  } catch {
    return DEFAULT_USER;
  }
}

export function saveStoredUser(user: UserProfile) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(user));
  } catch (err) {
    console.error("Failed to save user profile:", err);
  }
}

export function getStoredAuthStatus(): boolean {
  if (typeof window === "undefined") return true;
  const raw = localStorage.getItem(LOCAL_STORAGE_AUTH_KEY);
  return raw !== "false"; // Default to true so user starts logged in with Elena Rostova
}

export function saveStoredAuthStatus(isLoggedIn: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_STORAGE_AUTH_KEY, String(isLoggedIn));
}

/**
 * Recomputes aggregate stats for a document whenever segments change
 */
export function recomputeDocumentStats(doc: DocumentItem): DocumentItem {
  const total = doc.segments.length;
  if (total === 0) {
    return {
      ...doc,
      totalSegments: 0,
      flaggedSegments: 0,
      verifiedSegments: 0,
      averageConfidence: 1.0,
      status: "draft",
    };
  }

  const flagged = doc.segments.filter((s) => s.isFlagged && !s.isHumanVerified).length;
  const verified = doc.segments.filter((s) => s.isHumanVerified).length;
  const sumConfidence = doc.segments.reduce((acc, s) => acc + s.confidenceScore, 0);
  const avgConfidence = Math.round((sumConfidence / total) * 100) / 100;

  let status: DocumentItem["status"] = "draft";
  if (verified === total) {
    status = "completed";
  } else if (flagged > 0) {
    status = "needs_review";
  } else {
    status = "translating";
  }

  return {
    ...doc,
    totalSegments: total,
    flaggedSegments: flagged,
    verifiedSegments: verified,
    averageConfidence: avgConfidence,
    status,
    updatedAt: new Date().toISOString(),
  };
}
