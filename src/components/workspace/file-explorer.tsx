"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Folder,
  FileText,
  Search,
  Grid,
  List,
  Plus,
  Star,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  FolderPlus,
  FolderInput,
  Check,
} from "lucide-react";
import { DocumentItem, FolderItem } from "@/types";
import { getLanguageName } from "@/lib/constants/languages";

interface FileExplorerProps {
  documents: DocumentItem[];
  folders: FolderItem[];
  activeFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  onOpenDocument: (doc: DocumentItem) => void;
  onDeleteDocument: (docId: string) => void;
  onToggleFavorite: (docId: string) => void;
  onMoveDocument: (docId: string, folderId: string | null) => void;
  onCreateFolder: (name: string, color?: string) => void;
  onOpenNewDocModal: () => void;
}

interface MoveToFolderMenuProps {
  doc: DocumentItem;
  folders: FolderItem[];
  isOpen: boolean;
  onToggle: () => void;
  onMove: (folderId: string | null) => void;
}

function MoveToFolderMenu({
  doc,
  folders,
  isOpen,
  onToggle,
  onMove,
}: MoveToFolderMenuProps) {
  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={onToggle}
        title="Move to folder"
        className={`p-1.5 rounded-lg transition-colors ${
          isOpen
            ? "bg-zinc-800 text-indigo-400"
            : "text-zinc-400 hover:text-indigo-400 hover:bg-zinc-800/60"
        }`}
      >
        <FolderInput className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl p-1.5 z-50 text-xs space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Move to Folder
          </div>

          <button
            type="button"
            onClick={() => onMove(null)}
            className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2 truncate">
              <Folder className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="truncate">No Folder (General)</span>
            </span>
            {doc.folderId === null && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
          </button>

          {folders.length > 0 && <div className="my-1 border-t border-zinc-800/80" />}

          {folders.map((folder) => {
            const isCurrent = doc.folderId === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => onMove(folder.id)}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: folder.color || "#6366f1" }}
                  />
                  <span className="truncate">{folder.name}</span>
                </span>
                {isCurrent && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FileExplorer({
  documents,
  folders,
  activeFolderId,
  onSelectFolder,
  onOpenDocument,
  onDeleteDocument,
  onToggleFavorite,
  onMoveDocument,
  onCreateFolder,
  onOpenNewDocModal,
}: FileExplorerProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderColor, setNewFolderColor] = useState("#6366f1");
  const [openMoveMenuDocId, setOpenMoveMenuDocId] = useState<string | null>(null);
  const [draggingDocId, setDraggingDocId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!openMoveMenuDocId) return;
    const handleOutsideClick = () => setOpenMoveMenuDocId(null);
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [openMoveMenuDocId]);

  const folderById = useMemo(() => {
    const map = new Map<string, FolderItem>();
    for (const f of folders) map.set(f.id, f);
    return map;
  }, [folders]);

  const handleDragStartDoc = (e: React.DragEvent, doc: DocumentItem) => {
    setDraggingDocId(doc.id);
    e.dataTransfer.setData("text/plain", doc.id);
    e.dataTransfer.effectAllowed = "move";

    // Use a compact pill drag preview so large grid tiles never block sidebar folders
    const ghost = document.createElement("div");
    ghost.style.position = "fixed";
    ghost.style.top = "-999px";
    ghost.style.left = "-999px";
    ghost.style.maxWidth = "220px";
    ghost.style.padding = "6px 12px";
    ghost.style.borderRadius = "9999px";
    ghost.style.background = "#1e1b4b";
    ghost.style.border = "1px solid #818cf8";
    ghost.style.color = "#eef2ff";
    ghost.style.fontSize = "12px";
    ghost.style.fontWeight = "600";
    ghost.style.boxShadow = "0 10px 25px rgba(0, 0, 0, 0.45)";
    ghost.style.whiteSpace = "nowrap";
    ghost.style.overflow = "hidden";
    ghost.style.textOverflow = "ellipsis";
    ghost.style.pointerEvents = "none";
    ghost.textContent = `Move: ${doc.title}`;
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    window.setTimeout(() => ghost.remove(), 0);
  };

  const handleDragEndDoc = () => {
    setDraggingDocId(null);
    setDragOverTarget(null);
  };

  const handleDropOnFolder = (e: React.DragEvent, targetFolderId: string | null) => {
    e.preventDefault();
    setDraggingDocId(null);
    setDragOverTarget(null);
    const docId = e.dataTransfer.getData("text/plain");
    if (docId) {
      onMoveDocument(docId, targetFolderId);
    }
  };

  // Filter documents by active folder, search query, and status
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      // Folder filter
      if (activeFolderId === "favorites") {
        if (!doc.isFavorite) return false;
      } else if (activeFolderId === "needs_review") {
        if (doc.flaggedSegments === 0) return false;
      } else if (activeFolderId === "completed") {
        if (doc.status !== "completed") return false;
      } else if (activeFolderId !== null) {
        if (doc.folderId !== activeFolderId) return false;
      }

      // Status filter
      if (statusFilter !== "all" && doc.status !== statusFilter) {
        return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const titleMatch = doc.title.toLowerCase().includes(query);
        const langMatch = doc.sourceLang.toLowerCase().includes(query) || doc.targetLang.toLowerCase().includes(query);
        const segmentMatch = doc.segments.some(
          (s) => s.sourceText.toLowerCase().includes(query) || s.targetText.toLowerCase().includes(query)
        );
        if (!titleMatch && !langMatch && !segmentMatch) return false;
      }

      return true;
    });
  }, [documents, activeFolderId, statusFilter, searchQuery]);

  // Current folder name for breadcrumbs
  const currentFolderName = useMemo(() => {
    if (activeFolderId === null) return "All Documents";
    if (activeFolderId === "favorites") return "Starred Translations";
    if (activeFolderId === "needs_review") return "Needs Review (Flags)";
    if (activeFolderId === "completed") return "Completed";
    const f = folders.find((f) => f.id === activeFolderId);
    return f ? f.name : "Folder";
  }, [activeFolderId, folders]);

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    onCreateFolder(newFolderName.trim(), newFolderColor);
    setNewFolderName("");
    setShowNewFolderModal(false);
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* Sidebar: Folder Navigation */}
      <aside className="w-full md:w-64 border-r border-zinc-800/80 bg-zinc-950/60 p-4 flex flex-col gap-5 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
            Workspace Hub
          </span>
          <button
            onClick={() => setShowNewFolderModal(true)}
            title="Create New Folder"
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
        </div>

        {/* Primary Folders */}
        <nav className="space-y-1">
          <button
            onClick={() => onSelectFolder(null)}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setDragOverTarget("__root__");
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setDragOverTarget(null);
              }
            }}
            onDrop={(e) => handleDropOnFolder(e, null)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              dragOverTarget === "__root__"
                ? "bg-indigo-600/35 text-white ring-2 ring-indigo-400 scale-[1.02]"
                : draggingDocId
                ? "text-zinc-300 border border-dashed border-indigo-500/40 bg-indigo-500/5"
                : activeFolderId === null
                ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Folder className="w-4 h-4 text-indigo-400" />
              <span>All Documents</span>
            </div>
            {dragOverTarget === "__root__" ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500 text-white font-semibold">
                Unfile
              </span>
            ) : (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono">
                {documents.length}
              </span>
            )}
          </button>

          <button
            onClick={() => onSelectFolder("needs_review")}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
              activeFolderId === "needs_review"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400" />
              <span>Needs Review</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-mono">
              {documents.filter((d) => d.flaggedSegments > 0).length}
            </span>
          </button>

          <button
            onClick={() => onSelectFolder("favorites")}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
              activeFolderId === "favorites"
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Star className="w-4 h-4 text-amber-400" />
              <span>Starred</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono">
              {documents.filter((d) => d.isFavorite).length}
            </span>
          </button>

          <button
            onClick={() => onSelectFolder("completed")}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
              activeFolderId === "completed"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Completed</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono">
              {documents.filter((d) => d.status === "completed").length}
            </span>
          </button>
        </nav>

        {/* Custom User Folders */}
        <div className="pt-3 border-t border-zinc-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Client & Project Folders
            </span>
          </div>

          <div className="space-y-1">
            {folders.map((folder) => {
              const count = documents.filter((d) => d.folderId === folder.id).length;
              const isSelected = activeFolderId === folder.id;

              return (
                <button
                  key={folder.id}
                  onClick={() => onSelectFolder(folder.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDragOverTarget(folder.id);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setDragOverTarget(null);
                    }
                  }}
                  onDrop={(e) => handleDropOnFolder(e, folder.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    dragOverTarget === folder.id
                      ? "bg-indigo-600/35 text-white ring-2 ring-indigo-400 scale-[1.02]"
                      : draggingDocId
                      ? "text-zinc-200 border border-dashed border-indigo-500/40 bg-indigo-500/5"
                      : isSelected
                      ? "bg-zinc-800 text-zinc-100 border border-zinc-700"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: folder.color || "#6366f1" }}
                    />
                    <span className="truncate">{folder.name}</span>
                  </div>
                  {dragOverTarget === folder.id ? (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500 text-white font-semibold shrink-0">
                      Drop
                    </span>
                  ) : (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono shrink-0">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Storage / System Status Widget */}
        <div className="mt-auto p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/60 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Total Workload</span>
            <span className="font-semibold text-zinc-200">{documents.length} docs</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Unresolved Flags</span>
            <span className="text-rose-400 font-medium">
              {documents.reduce((acc, d) => acc + d.flaggedSegments, 0)} segments
            </span>
          </div>
        </div>
      </aside>

      {/* Main Document Explorer Area */}
      <main className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-6 space-y-6">
        {/* Top Control Bar: Breadcrumb, Search, Filters, View Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-800/80">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">
              <span>Workspace</span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
              <span className="text-zinc-200 font-medium">{currentFolderName}</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>{currentFolderName}</span>
              <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono">
                {filteredDocuments.length}
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, phrases, text..."
                className="pl-9 pr-3.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 w-48 sm:w-60 transition-all"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="needs_review">Needs Review</option>
              <option value="translating">Translating</option>
              <option value="completed">Completed</option>
              <option value="draft">Draft</option>
            </select>

            {/* Grid / List Mode */}
            <div className="flex items-center rounded-xl bg-zinc-900 border border-zinc-800 p-0.5">
              <button
                onClick={() => setViewMode("grid")}
                title="Grid View"
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewMode === "grid"
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                title="List View"
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewMode === "list"
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* New Translation Button */}
            <button
              onClick={onOpenNewDocModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-all shadow-md shadow-indigo-600/20 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Translate</span>
            </button>
          </div>
        </div>

        {/* Document Presentation: Grid View */}
        {viewMode === "grid" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredDocuments.map((doc) => {
              const confPercent = Math.round(doc.averageConfidence * 100);
              const isHighConf = confPercent >= 85;
              const isMedConf = confPercent >= 65 && confPercent < 85;
              const docFolder = doc.folderId ? folderById.get(doc.folderId) : undefined;

              return (
                <div
                  key={doc.id}
                  draggable
                  onDragStart={(e) => handleDragStartDoc(e, doc)}
                  onDragEnd={handleDragEndDoc}
                  onClick={() => onOpenDocument(doc)}
                  className={`group relative rounded-2xl bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700/80 p-5 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-black/40 hover:-translate-y-0.5 cursor-pointer ${
                    draggingDocId === doc.id ? "opacity-50 scale-[0.98] border-indigo-500/60" : ""
                  }`}
                >
                  {/* Card Header: Type badge & actions */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300">
                        <FileText className="w-4 h-4 text-indigo-400" />
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-zinc-800/80 text-zinc-400 border border-zinc-700/50">
                        {doc.fileType}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <MoveToFolderMenu
                        doc={doc}
                        folders={folders}
                        isOpen={openMoveMenuDocId === doc.id}
                        onToggle={() =>
                          setOpenMoveMenuDocId((prev) => (prev === doc.id ? null : doc.id))
                        }
                        onMove={(targetFolderId) => {
                          onMoveDocument(doc.id, targetFolderId);
                          setOpenMoveMenuDocId(null);
                        }}
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(doc.id);
                        }}
                        className={`p-1.5 rounded-lg transition-colors ${
                          doc.isFavorite
                            ? "text-amber-400 hover:text-amber-300"
                            : "text-zinc-500 hover:text-zinc-300"
                        }`}
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete "${doc.title}"?`)) {
                            onDeleteDocument(doc.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Title, Folder Badge & Language Pair */}
                  <div className="space-y-1.5 mb-4">
                    <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-indigo-300 transition-colors line-clamp-2 leading-snug">
                      {doc.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <span>{getLanguageName(doc.sourceLang)}</span>
                      <span>➔</span>
                      <span className="text-zinc-200 font-medium">{getLanguageName(doc.targetLang)}</span>
                    </div>
                    {docFolder && (
                      <div className="pt-0.5">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-800/70 border border-zinc-700/50 text-[10px] text-zinc-300 max-w-full">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: docFolder.color || "#6366f1" }}
                          />
                          <span className="truncate">{docFolder.name}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Metrics: Average Confidence & Verification / Flags */}
                  <div className="pt-3 border-t border-zinc-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {/* Average Confidence Indicator */}
                    <div
                      className="flex items-center gap-1.5"
                      title="Average AI confidence across all segments"
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isHighConf
                            ? "bg-emerald-400 shadow-sm shadow-emerald-400/50"
                            : isMedConf
                            ? "bg-amber-400"
                            : "bg-rose-400 shadow-sm shadow-rose-400/50 animate-pulse"
                        }`}
                      />
                      <span
                        className={`font-semibold ${
                          isHighConf
                            ? "text-emerald-400"
                            : isMedConf
                            ? "text-amber-400"
                            : "text-rose-400"
                        }`}
                      >
                        {confPercent}%
                      </span>
                      <span className="text-[11px] text-zinc-400">avg confidence</span>
                    </div>

                    {/* Verification / Flags Badges */}
                    <div className="flex items-center gap-1.5">
                      {doc.flaggedSegments > 0 && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-medium">
                          <AlertCircle className="w-3 h-3" />
                          <span>{doc.flaggedSegments} {doc.flaggedSegments === 1 ? "flag" : "flags"}</span>
                        </span>
                      )}

                      {doc.totalSegments > 0 &&
                      doc.verifiedSegments === doc.totalSegments &&
                      doc.flaggedSegments === 0 ? (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[10px] font-medium font-mono">
                          <span>
                            {doc.verifiedSegments}/{doc.totalSegments} verified
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Document Presentation: List View */}
        {viewMode === "list" && (
          <div className="rounded-2xl border border-zinc-800 overflow-hidden bg-zinc-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-900 border-b border-zinc-800 text-zinc-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Document Title</th>
                  <th className="py-3 px-4">Language Pair</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Segments</th>
                  <th className="py-3 px-4">AI Confidence</th>
                  <th className="py-3 px-4">Flags</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {filteredDocuments.map((doc) => (
                  <tr
                    key={doc.id}
                    draggable
                    onDragStart={(e) => handleDragStartDoc(e, doc)}
                    onDragEnd={handleDragEndDoc}
                    onClick={() => onOpenDocument(doc)}
                    className={`hover:bg-zinc-800/40 cursor-pointer transition-colors group ${
                      draggingDocId === doc.id ? "opacity-50" : ""
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                        <span className="font-medium text-zinc-100 group-hover:text-indigo-300">
                          {doc.title}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-300">
                      {doc.sourceLang.toUpperCase()} ➔ {doc.targetLang.toUpperCase()}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider ${
                          doc.status === "completed"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : doc.status === "needs_review"
                            ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}
                      >
                        {doc.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-zinc-300 font-mono">
                      {doc.verifiedSegments} / {doc.totalSegments}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-zinc-200 font-mono">
                        {Math.round(doc.averageConfidence * 100)}%
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {doc.flaggedSegments > 0 ? (
                        <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                          <AlertCircle className="w-3 h-3" />
                          <span>{doc.flaggedSegments}</span>
                        </span>
                      ) : (
                        <span className="text-zinc-500">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div
                        className="flex items-center justify-end gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoveToFolderMenu
                          doc={doc}
                          folders={folders}
                          isOpen={openMoveMenuDocId === doc.id}
                          onToggle={() =>
                            setOpenMoveMenuDocId((prev) => (prev === doc.id ? null : doc.id))
                          }
                          onMove={(targetFolderId) => {
                            onMoveDocument(doc.id, targetFolderId);
                            setOpenMoveMenuDocId(null);
                          }}
                        />
                        <button
                          onClick={() => onToggleFavorite(doc.id)}
                          className={`p-1.5 rounded-lg ${
                            doc.isFavorite ? "text-amber-400" : "text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          <Star className="w-3.5 h-3.5 fill-current" />
                        </button>
                        <button
                          onClick={() => onDeleteDocument(doc.id)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Empty State */}
        {filteredDocuments.length === 0 && (
          <div className="py-16 flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-zinc-200 text-sm">No translations found</h3>
            <p className="text-xs text-zinc-400 max-w-sm mt-1 mb-4">
              Get started by uploading a document or pasting text to run sentence segmentation and AI confidence scoring.
            </p>
            <button
              onClick={onOpenNewDocModal}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-all shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Translation</span>
            </button>
          </div>
        )}
      </main>

      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-2xl text-zinc-100">
            <h3 className="font-semibold text-sm mb-3">Create New Folder</h3>
            <form onSubmit={handleCreateFolderSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Folder Name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. Financial Reports 2026"
                  className="w-full px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 mb-1.5 block">Color Tag</label>
                <div className="flex items-center gap-2">
                  {["#6366f1", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6", "#06b6d4"].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setNewFolderColor(col)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        newFolderColor === col ? "scale-110 border-white" : "border-transparent"
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowNewFolderModal(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                >
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
