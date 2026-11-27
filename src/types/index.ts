export type DocumentStatus = "draft" | "translating" | "needs_review" | "completed";

export type FileType = "manual" | "txt" | "markdown" | "docx" | "pdf" | "srt";

export interface AlternativeTranslation {
  id: string;
  text: string;
  toneLabel: "formal" | "colloquial" | "literal" | "legal" | "concise" | "creative";
  explanation: string;
}

export interface RubricScores {
  lexicalCertainty: number;   // 0.0 - 1.0
  idiomaticTransfer: number;  // 0.0 - 1.0
  registerMatch: number;      // 0.0 - 1.0
  syntacticClarity: number;   // 0.0 - 1.0
}

export interface Segment {
  id: string;
  order: number;
  paragraphIndex?: number;
  sourceText: string;
  targetText: string;
  originalAiText: string;
  confidenceScore: number;     // 0.0 to 1.0
  isFlagged: boolean;
  flagReason?: string;
  isHumanVerified: boolean;
  rubricScores?: RubricScores;
  alternatives: AlternativeTranslation[];
  lastModified?: string;
}

export interface DocumentItem {
  id: string;
  userId?: string;             // Isolated owner account ID
  folderId: string | null;     // null = root
  title: string;
  sourceLang: string;
  targetLang: string;
  status: DocumentStatus;
  fileType: FileType;
  totalSegments: number;
  flaggedSegments: number;
  verifiedSegments: number;
  averageConfidence: number;   // 0.0 - 1.0
  segments: Segment[];
  compiledTargetText?: string; // Optional user-edited cohesive document draft
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FolderItem {
  id: string;
  userId?: string;             // Isolated owner account ID
  parentId: string | null;     // null = root
  name: string;
  color?: string;
  createdAt: string;
}

export type UserRole =
  | "Hobbyist / Enthusiast"
  | "Casual Explorer"
  | "Student / Learner"
  | "Content Creator / Writer"
  | "Professional Translator"
  | "Freelance Specialist"
  | "Lead Translator"
  | "Senior Reviewer"
  | string;

export const AVAILABLE_ROLES: { value: UserRole; label: string }[] = [
  { value: "Hobbyist / Enthusiast", label: "Hobbyist / Language Enthusiast" },
  { value: "Casual Explorer", label: "Casual Explorer (Trying out Traduccion)" },
  { value: "Student / Learner", label: "Student / Language Learner" },
  { value: "Content Creator / Writer", label: "Content Creator / Writer" },
  { value: "Professional Translator", label: "Professional Translator" },
  { value: "Freelance Specialist", label: "Freelance Specialist" },
  { value: "Lead Translator", label: "Lead Translator" },
  { value: "Senior Reviewer", label: "Senior Reviewer" },
];

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: UserRole;
  targetLanguages: string[];
}

export interface LanguageOption {
  code: string;
  name: string;
  flag: string;
}
