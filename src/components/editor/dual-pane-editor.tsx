"use client";

import React, { useState, useRef, useMemo } from "react";
import {
  ArrowLeft,
  AlertTriangle,
  Download,
  Check,
  RotateCcw,
  ChevronDown,
  FileCode,
  FileText,
  Save,
  Wand2,
  Sparkles,
} from "lucide-react";
import { DocumentItem, AlternativeTranslation } from "@/types";
import { getLanguageName } from "@/lib/constants/languages";
import { exportDocument } from "@/lib/exporters";
import confetti from "canvas-confetti";

interface DualPaneEditorProps {
  document: DocumentItem;
  onBackToWorkspace: () => void;
  onUpdateDocument: (updatedDoc: DocumentItem) => void;
}

export function DualPaneEditor({
  document: initialDoc,
  onBackToWorkspace,
  onUpdateDocument,
}: DualPaneEditorProps) {
  const [doc, setDoc] = useState<DocumentItem>(initialDoc);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(
    initialDoc.segments[0]?.id || null
  );
  const [filterMode, setFilterMode] = useState<"all" | "flagged" | "unverified">("all");
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [docTitle, setDocTitle] = useState(initialDoc.title);

  // References for synchronized scrolling
  const leftPaneRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);

  // Recompute statistics and notify parent
  const handleSaveDocChanges = (updatedDoc: DocumentItem) => {
    setSaveStatus("saving");
    setDoc(updatedDoc);
    onUpdateDocument(updatedDoc);
    setTimeout(() => {
      setSaveStatus("saved");
    }, 400);
  };

  // Filter segments
  const displayedSegments = useMemo(() => {
    if (filterMode === "flagged") {
      return doc.segments.filter((s) => s.isFlagged && !s.isHumanVerified);
    }
    if (filterMode === "unverified") {
      return doc.segments.filter((s) => !s.isHumanVerified);
    }
    return doc.segments;
  }, [doc.segments, filterMode]);

  // Update target text of a segment
  const handleTargetTextChange = (segId: string, newText: string) => {
    const updatedSegments = doc.segments.map((s) => {
      if (s.id === segId) {
        return {
          ...s,
          targetText: newText,
          lastModified: new Date().toISOString(),
        };
      }
      return s;
    });

    handleSaveDocChanges({
      ...doc,
      segments: updatedSegments,
    });
  };

  // Toggle Human Verified checkmark
  const handleToggleVerified = (segId: string) => {
    let nowAllVerified = false;

    const updatedSegments = doc.segments.map((s) => {
      if (s.id === segId) {
        const nextVerified = !s.isHumanVerified;
        return {
          ...s,
          isHumanVerified: nextVerified,
          // When verified, we can soften flag requirement
          isFlagged: nextVerified ? false : s.isFlagged,
        };
      }
      return s;
    });

    const verifiedCount = updatedSegments.filter((s) => s.isHumanVerified).length;
    if (verifiedCount === updatedSegments.length && updatedSegments.length > 0) {
      nowAllVerified = true;
    }

    const updatedDoc: DocumentItem = {
      ...doc,
      segments: updatedSegments,
      verifiedSegments: verifiedCount,
      flaggedSegments: updatedSegments.filter((s) => s.isFlagged && !s.isHumanVerified).length,
      status: nowAllVerified ? "completed" : "translating",
    };

    handleSaveDocChanges(updatedDoc);

    if (nowAllVerified) {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#6366f1", "#10b981", "#f59e0b", "#f43f5e"],
      });
    }
  };

  // Apply an alternative translation
  const handleApplyAlternative = (segId: string, alt: AlternativeTranslation) => {
    const updatedSegments = doc.segments.map((s) => {
      if (s.id === segId) {
        return {
          ...s,
          targetText: alt.text,
          confidenceScore: 0.92, // Boost confidence since human selected curated alternative
          isFlagged: false,      // Resolved
          isHumanVerified: true, // Mark verified
          lastModified: new Date().toISOString(),
        };
      }
      return s;
    });

    const verifiedCount = updatedSegments.filter((s) => s.isHumanVerified).length;
    const flaggedCount = updatedSegments.filter((s) => s.isFlagged && !s.isHumanVerified).length;

    handleSaveDocChanges({
      ...doc,
      segments: updatedSegments,
      verifiedSegments: verifiedCount,
      flaggedSegments: flaggedCount,
      status: verifiedCount === updatedSegments.length ? "completed" : "translating",
    });
  };

  // Reset to original AI translation
  const handleResetToAi = (segId: string) => {
    const updatedSegments = doc.segments.map((s) => {
      if (s.id === segId) {
        return {
          ...s,
          targetText: s.originalAiText,
          isHumanVerified: false,
        };
      }
      return s;
    });
    handleSaveDocChanges({ ...doc, segments: updatedSegments });
  };

  // Jump to next flagged segment
  const handleJumpToNextFlag = () => {
    const nextFlag = doc.segments.find((s) => s.isFlagged && !s.isHumanVerified);
    if (nextFlag) {
      setActiveSegmentId(nextFlag.id);
      const element = document.getElementById(`target-seg-${nextFlag.id}`);
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // Title update
  const handleTitleBlur = () => {
    setIsEditingTitle(false);
    if (docTitle.trim() && docTitle !== doc.title) {
      handleSaveDocChanges({
        ...doc,
        title: docTitle.trim(),
      });
    }
  };

  const percentVerified = Math.round(
    (doc.verifiedSegments / (doc.totalSegments || 1)) * 100
  );
  const avgConfidence = Math.round(doc.averageConfidence * 100);

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* Top Studio Control Bar */}
      <header className="border-b border-zinc-800/80 bg-zinc-950 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Left: Back button & Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToWorkspace}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium border border-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Workspace</span>
          </button>

          <div className="flex items-center gap-2">
            {isEditingTitle ? (
              <input
                type="text"
                autoFocus
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                onBlur={handleTitleBlur}
                onKeyDown={(e) => e.key === "Enter" && handleTitleBlur()}
                className="px-2 py-0.5 rounded bg-zinc-900 border border-indigo-500 text-sm font-semibold text-white focus:outline-none"
              />
            ) : (
              <h2
                onClick={() => setIsEditingTitle(true)}
                title="Click to rename document"
                className="font-semibold text-sm sm:text-base text-zinc-100 hover:text-indigo-300 cursor-pointer truncate max-w-[280px] sm:max-w-md"
              >
                {doc.title}
              </h2>
            )}

            <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-400">
              <span>{getLanguageName(doc.sourceLang)}</span>
              <span>➔</span>
              <span className="text-zinc-200 font-medium">
                {getLanguageName(doc.targetLang)}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Live Stats & Confidence Gauges */}
        <div className="flex items-center gap-2 sm:gap-3 text-xs">
          {/* Average Confidence Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800">
            <span
              className={`w-2 h-2 rounded-full ${
                avgConfidence >= 85
                  ? "bg-emerald-400 shadow-sm shadow-emerald-400/50"
                  : avgConfidence >= 65
                  ? "bg-amber-400"
                  : "bg-rose-400 shadow-sm shadow-rose-400/50 animate-pulse"
              }`}
            />
            <span className="font-semibold text-zinc-200">{avgConfidence}%</span>
            <span className="hidden md:inline text-zinc-400">Avg Confidence</span>
          </div>

          {/* Flags Alert Button */}
          {doc.flaggedSegments > 0 ? (
            <button
              onClick={handleJumpToNextFlag}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition-all font-medium active:scale-95"
            >
              <AlertTriangle className="w-3.5 h-3.5 animate-bounce" />
              <span>{doc.flaggedSegments} Flags</span>
              <span className="hidden lg:inline text-[10px] opacity-80">(Jump)</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Check className="w-3.5 h-3.5" />
              <span>All Flags Resolved</span>
            </div>
          )}

          {/* Verification Progress */}
          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-zinc-800">
            <div className="w-20 bg-zinc-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${percentVerified}%` }}
              />
            </div>
            <span className="text-zinc-400 text-[11px] font-mono">
              {percentVerified}% Verified
            </span>
          </div>
        </div>

        {/* Right: Actions & Export Dropdown */}
        <div className="flex items-center gap-2 relative">
          <div className="hidden sm:flex items-center gap-1.5 text-zinc-400 text-xs mr-2">
            <Save className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-[11px]">
              {saveStatus === "saving" ? "Saving..." : "Auto-saved"}
            </span>
          </div>

          {/* Export Menu */}
          <div className="relative">
            <button
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-medium border border-zinc-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>Export</span>
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>

            {isExportMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl p-1 z-50 text-xs space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
                <button
                  onClick={() => {
                    exportDocument(doc, "txt");
                    setIsExportMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Plain Text (.txt)</span>
                </button>
                <button
                  onClick={() => {
                    exportDocument(doc, "markdown");
                    setIsExportMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center gap-2"
                >
                  <FileCode className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Markdown (.md)</span>
                </button>
                <button
                  onClick={() => {
                    exportDocument(doc, "json");
                    setIsExportMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Bilingual JSON (.json)</span>
                </button>
                <div className="pt-1 border-t border-zinc-800/80">
                  <button
                    onClick={() => {
                      window.print();
                      setIsExportMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5 text-rose-400" />
                    <span>Print / Save as PDF</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Filter Tabs Bar */}
      <div className="px-4 sm:px-6 py-2 border-b border-zinc-850 bg-zinc-950/60 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="text-zinc-500 font-medium mr-1">Filter Segments:</span>
          <button
            onClick={() => setFilterMode("all")}
            className={`px-2.5 py-1 rounded-lg transition-colors font-medium ${
              filterMode === "all"
                ? "bg-zinc-800 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            All ({doc.totalSegments})
          </button>
          <button
            onClick={() => setFilterMode("flagged")}
            className={`px-2.5 py-1 rounded-lg transition-colors font-medium flex items-center gap-1.5 ${
              filterMode === "flagged"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                : "text-zinc-400 hover:text-rose-400"
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-rose-400" />
            <span>Flagged ({doc.flaggedSegments})</span>
          </button>
          <button
            onClick={() => setFilterMode("unverified")}
            className={`px-2.5 py-1 rounded-lg transition-colors font-medium ${
              filterMode === "unverified"
                ? "bg-zinc-800 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Unverified ({doc.totalSegments - doc.verifiedSegments})
          </button>
        </div>

        <div className="text-[11px] text-zinc-500 hidden sm:block">
          Click flagged segments to view AI uncertainty explanations & curated alternatives
        </div>
      </div>

      {/* Core Split Studio: Left Source vs Right Target */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden divide-y md:divide-y-0 md:divide-x divide-zinc-800/80">
        {/* LEFT PANE: SOURCE TEXT */}
        <section
          ref={leftPaneRef}
          className="flex-1 flex flex-col overflow-y-auto bg-zinc-950/40 p-4 sm:p-6"
        >
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-800/60 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-300 uppercase tracking-wider text-[11px]">
                Source Document
              </span>
              <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-400 uppercase">
                {doc.sourceLang}
              </span>
            </div>
            <span className="text-zinc-500 text-[11px]">
              {doc.segments.reduce((acc, s) => acc + s.sourceText.split(/\s+/).length, 0)} words
            </span>
          </div>

          <div className="space-y-4">
            {displayedSegments.map((segment) => {
              const isActive = activeSegmentId === segment.id;

              return (
                <div
                  key={segment.id}
                  id={`source-seg-${segment.id}`}
                  onClick={() => setActiveSegmentId(segment.id)}
                  className={`rounded-xl p-4 transition-all duration-150 border cursor-pointer ${
                    isActive
                      ? "bg-zinc-900/90 border-indigo-500/50 shadow-md shadow-indigo-500/5"
                      : "bg-zinc-900/40 hover:bg-zinc-900/60 border-zinc-800/60 hover:border-zinc-700/60"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-semibold text-zinc-500 bg-zinc-800/50 px-1.5 py-0.5 rounded">
                      #{segment.order.toString().padStart(2, "0")}
                    </span>

                    {segment.isFlagged && !segment.isHumanVerified && (
                      <span className="text-[10px] text-rose-400 flex items-center gap-1 font-medium">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Challenging Segment</span>
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-zinc-200 leading-relaxed font-sans select-text">
                    {segment.sourceText}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* RIGHT PANE: TARGET TRANSLATION & CONFIDENCE STUDIO */}
        <section
          ref={rightPaneRef}
          className="flex-1 flex flex-col overflow-y-auto bg-zinc-950 p-4 sm:p-6"
        >
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-800/60 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-300 uppercase tracking-wider text-[11px]">
                Target Translation & AI Review
              </span>
              <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-400 uppercase">
                {doc.targetLang}
              </span>
            </div>
            <span className="text-zinc-500 text-[11px]">
              Human-in-the-loop Editing
            </span>
          </div>

          <div className="space-y-4">
            {displayedSegments.map((segment) => {
              const isActive = activeSegmentId === segment.id;
              const confPercent = Math.round(segment.confidenceScore * 100);
              const isHigh = confPercent >= 85;
              const isMed = confPercent >= 65 && confPercent < 85;

              return (
                <div
                  key={segment.id}
                  id={`target-seg-${segment.id}`}
                  onClick={() => setActiveSegmentId(segment.id)}
                  className={`rounded-xl p-4 transition-all duration-150 border flex flex-col gap-3 ${
                    isActive
                      ? "bg-zinc-900 border-indigo-500 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500/30"
                      : "bg-zinc-900/60 hover:bg-zinc-900/80 border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  {/* Card Header: Confidence Rating & Status Badges */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-semibold text-zinc-400 bg-zinc-800 px-1.5 py-0.5 rounded">
                        #{segment.order.toString().padStart(2, "0")}
                      </span>

                      {/* Granular Confidence Badge */}
                      <div
                        className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          isHigh
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : isMed
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            : "bg-rose-500/15 text-rose-400 border-rose-500/30"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isHigh
                              ? "bg-emerald-400"
                              : isMed
                              ? "bg-amber-400"
                              : "bg-rose-400 animate-pulse"
                          }`}
                        />
                        <span>{confPercent}% Confidence</span>
                        <span className="text-[10px] opacity-75">
                          ({isHigh ? "High" : isMed ? "Moderate" : "LOW"})
                        </span>
                      </div>
                    </div>

                    {/* Verification Toggle Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleVerified(segment.id);
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                        segment.isHumanVerified
                          ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/30"
                          : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{segment.isHumanVerified ? "Verified" : "Verify"}</span>
                    </button>
                  </div>

                  {/* Flag Inspector Banner ("The Cool Part") */}
                  {segment.isFlagged && !segment.isHumanVerified && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-xs space-y-2.5">
                      <div className="flex items-start gap-2 text-rose-300">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-rose-200">
                            AI Confidence Warning:
                          </span>{" "}
                          <span className="text-zinc-300 leading-relaxed">
                            {segment.flagReason ||
                              "Subtle register mismatch, cultural idiom, or polysemous phrasing detected."}
                          </span>
                        </div>
                      </div>

                      {/* Curated Alternative Suggestions */}
                      {segment.alternatives.length > 0 && (
                        <div className="pt-2 border-t border-rose-500/20 space-y-2">
                          <div className="flex items-center gap-1.5 text-zinc-400 text-[11px]">
                            <Wand2 className="w-3 h-3 text-indigo-400" />
                            <span>Recommended Curated Alternatives:</span>
                          </div>

                          <div className="space-y-1.5">
                            {segment.alternatives.map((alt) => (
                              <div
                                key={alt.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2 rounded-lg bg-zinc-900/90 border border-zinc-800/80 hover:border-zinc-700"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="px-1.5 py-0.5 rounded uppercase font-mono text-[9px] font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/20">
                                      {alt.toneLabel}
                                    </span>
                                    <span className="text-zinc-200 font-medium text-xs">
                                      &ldquo;{alt.text}&rdquo;
                                    </span>
                                  </div>
                                  {alt.explanation && (
                                    <p className="text-[11px] text-zinc-400 italic">
                                      {alt.explanation}
                                    </p>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleApplyAlternative(segment.id, alt);
                                  }}
                                  className="px-2.5 py-1 rounded-md bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white text-[11px] font-medium transition-colors shrink-0 self-end sm:self-center"
                                >
                                  Apply Alternative
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Live Editable Text Area */}
                  <div className="relative">
                    <textarea
                      rows={Math.max(2, Math.ceil(segment.targetText.length / 55))}
                      value={segment.targetText}
                      onChange={(e) =>
                        handleTargetTextChange(segment.id, e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-indigo-500 text-zinc-100 text-sm focus:outline-none resize-none leading-relaxed transition-colors font-sans"
                    />
                  </div>

                  {/* Reset to Original AI option if modified */}
                  {segment.targetText !== segment.originalAiText && (
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResetToAi(segment.id);
                        }}
                        className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Revert to AI Draft</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
