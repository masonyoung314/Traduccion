"use client";

import React, { useState } from "react";
import { X, Upload, FileText, Sparkles, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "@/lib/constants/languages";
import { parseUploadedFile } from "@/lib/parsers";
import { segmentText } from "@/lib/ai/segmenter";
import { translateAndScoreSegments } from "@/lib/ai/translator";
import { DocumentItem, FileType } from "@/types";

interface NewTranslationModalProps {
  isOpen: boolean;
  onClose: () => void;
  folderId: string | null;
  onDocumentCreated: (doc: DocumentItem) => void;
}

const SAMPLE_TEXT_OPTIONS = [
  {
    label: "Spanish Legal Contract with Idiom",
    lang: "es",
    target: "en",
    text: `El presente contrato entrará en vigor el día primero de mayo de 2026.
Si una de las partes tira la toalla, el litigio se resolverá por arbitraje vinculante.
Las partes se someten voluntariamente a la jurisdicción de los tribunales de Madrid capital.
Cualquier modificación a este acuerdo deberá constar por escrito debidamente firmado por los apoderados.`,
  },
  {
    label: "Spanish Tech Startup & Cultural Expressions",
    lang: "es",
    target: "en",
    text: `Se armó la de San Quintín durante la última asamblea general de accionistas tras revisar el balance anual.
Este proyecto nuevo nos va a costar un ojo de la cara si no optimizamos la infraestructura en la nube.
Los ingenieros de software tuvieron que ponerse las pilas para cumplir la fecha límite de entrega.
El banco notificó formalmente que la transferencia internacional fue completada con éxito.`,
  },
  {
    label: "English Theatrical & Informal Phrases",
    lang: "en",
    target: "es",
    text: `The agreement shall commence on January 1, 2026.
Please break a leg in your presentation tomorrow morning.
If any party decides to bite the bullet, negotiations will proceed smoothly.`,
  },
];

export function NewTranslationModal({
  isOpen,
  onClose,
  folderId,
  onDocumentCreated,
}: NewTranslationModalProps) {
  const [tab, setTab] = useState<"paste" | "upload">("paste");
  const [title, setTitle] = useState("");
  const [sourceLang, setSourceLang] = useState("es");
  const [targetLang, setTargetLang] = useState("en");
  const [pastedText, setPastedText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<FileType>("manual");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hasCustomGeminiKey =
    typeof window !== "undefined" && Boolean(localStorage.getItem("traduccion_gemini_api_key"));

  if (!isOpen) return null;

  const handleSelectSample = (sample: typeof SAMPLE_TEXT_OPTIONS[0]) => {
    setTitle(sample.label);
    setSourceLang(sample.lang);
    setTargetLang(sample.target);
    setPastedText(sample.text);
    setFileType("manual");
    setErrorMessage(null);
  };

  const handleFileUpload = async (file: File) => {
    setUploadedFile(file);
    try {
      const parsed = await parseUploadedFile(file);
      setTitle(parsed.title);
      setPastedText(parsed.text);
      setFileType(parsed.fileType);
      setErrorMessage(null);
    } catch (err) {
      console.error("Error reading file:", err);
      setErrorMessage("Could not parse file. Please verify format or paste text manually.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedText.trim()) return;

    setErrorMessage(null);
    setIsLoading(true);
    setLoadingStep("Segmenting text into semantic units...");

    try {
      // 1. Text segmentation
      const drafts = segmentText(pastedText, sourceLang);
      
      setLoadingStep(`Translating and evaluating ${drafts.length} segments with AI confidence rubric...`);
      
      // 2. AI translation and confidence rating
      const storedKey =
        typeof window !== "undefined"
          ? localStorage.getItem("traduccion_gemini_api_key") || undefined
          : undefined;
      const segments = await translateAndScoreSegments(drafts, sourceLang, targetLang, storedKey);

      // 3. Assemble document item
      const docTitle = title.trim() || `Translation ${new Date().toLocaleDateString()}`;
      const total = segments.length;
      const flagged = segments.filter((s) => s.isFlagged).length;
      const verified = segments.filter((s) => s.isHumanVerified).length;
      const sumConf = segments.reduce((acc, s) => acc + s.confidenceScore, 0);
      const avgConf = total > 0 ? Math.round((sumConf / total) * 100) / 100 : 1.0;

      const newDoc: DocumentItem = {
        id: `doc_${Date.now()}`,
        folderId: folderId,
        title: docTitle,
        sourceLang,
        targetLang,
        status: flagged > 0 ? "needs_review" : "translating",
        fileType,
        totalSegments: total,
        flaggedSegments: flagged,
        verifiedSegments: verified,
        averageConfidence: avgConf,
        segments,
        isFavorite: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      onDocumentCreated(newDoc);
      onClose();
    } catch (error) {
      console.error("Failed to translate:", error);
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : "Translation failed. Please verify your input and try again."
      );
    } finally {
      setIsLoading(false);
      setLoadingStep("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 text-zinc-100 relative max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-rose-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-lg text-zinc-100">Create New Translation</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {hasCustomGeminiKey ? "Gemini 2.5 Flash AI" : "Neural CAT Engine"}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Segment-level AI confidence rating & human review setup
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-5 space-y-5">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Document Title */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Document Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Master Services Agreement 2026.docx"
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Languages Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Source Language (Left Pane)
              </label>
              <select
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Target Language (Right Pane)
              </label>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.filter((l) => l.code !== "auto").map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tabs: Paste vs Upload */}
          <div className="flex border-b border-zinc-800">
            <button
              type="button"
              onClick={() => setTab("paste")}
              className={`pb-2.5 px-4 text-xs font-medium border-b-2 flex items-center gap-2 transition-colors ${
                tab === "paste"
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Paste Text</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("upload")}
              className={`pb-2.5 px-4 text-xs font-medium border-b-2 flex items-center gap-2 transition-colors ${
                tab === "upload"
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Document (.docx, .txt, .md, .srt)</span>
            </button>
          </div>

          {/* Tab 1: Paste Text */}
          {tab === "paste" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs text-zinc-400">
                  Enter source content to translate & evaluate:
                </label>
                {/* Sample Presets */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-zinc-500">Quick Samples:</span>
                  {SAMPLE_TEXT_OPTIONS.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSelectSample(opt)}
                      className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                    >
                      Sample {i + 1}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                required
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste or type the text you want to translate here..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 text-sm focus:outline-none focus:border-indigo-500 resize-none font-sans transition-colors leading-relaxed"
              />
            </div>
          )}

          {/* Tab 2: Upload File */}
          {tab === "upload" && (
            <div className="space-y-3">
              <label
                htmlFor="file-dropzone"
                className="border-2 border-dashed border-zinc-700/80 hover:border-indigo-500/60 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer bg-zinc-950/40 hover:bg-zinc-950/80 transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-zinc-200">
                  {uploadedFile ? uploadedFile.name : "Click to select or drag and drop a file"}
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  Supports Microsoft Word (.docx), Plain Text (.txt), Markdown (.md), Subtitles (.srt)
                </p>
                <input
                  id="file-dropzone"
                  type="file"
                  accept=".txt,.md,.markdown,.docx,.srt,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                />
              </label>

              {pastedText && (
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
                    <span>Extracted Document Content Preview</span>
                    <span>{pastedText.length} characters</span>
                  </div>
                  <textarea
                    rows={4}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs focus:outline-none focus:border-indigo-500 resize-none font-mono"
                  />
                </div>
              )}
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
            <div className="text-xs text-zinc-400">
              {isLoading ? (
                <div className="flex items-center gap-2 text-indigo-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{loadingStep}</span>
                </div>
              ) : (
                <span>AI will assign confidence ratings & flag ambiguous segments</span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isLoading}
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading || !pastedText.trim()}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium transition-all shadow-md shadow-indigo-600/20 active:scale-95"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <span>Translate & Score</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
