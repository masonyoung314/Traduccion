import { LanguageOption } from "../../types";

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "auto", name: "Auto Detect", flag: "✨" },
  { code: "es", name: "Spanish", flag: "🇪🇸" },
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "fr", name: "French", flag: "🇫🇷" },
  { code: "de", name: "German", flag: "🇩🇪" },
  { code: "it", name: "Italian", flag: "🇮🇹" },
  { code: "pt", name: "Portuguese", flag: "🇵🇹" },
  { code: "ja", name: "Japanese", flag: "🇯🇵" },
  { code: "zh", name: "Chinese (Simplified)", flag: "🇨🇳" },
  { code: "ru", name: "Russian", flag: "🇷🇺" },
  { code: "ar", name: "Arabic", flag: "🇸🇦" },
  { code: "nl", name: "Dutch", flag: "🇳🇱" },
  { code: "ko", name: "Korean", flag: "🇰🇷" },
];

export function getLanguageName(code: string): string {
  const match = SUPPORTED_LANGUAGES.find((l) => l.code === code);
  return match ? `${match.flag} ${match.name}` : code.toUpperCase();
}
