"use client";

import React from "react";
import { Languages, Sparkles, FolderKanban, Settings, Plus, LogIn } from "lucide-react";
import { UserProfile } from "@/types";
import { UserMenuDropdown } from "@/components/auth/user-menu-dropdown";

interface NavbarProps {
  activeView: "workspace" | "editor";
  onNavigateWorkspace: () => void;
  onOpenNewDocModal: () => void;
  onOpenSettingsModal: () => void;
  onOpenAuthModal: () => void;
  isLoggedIn: boolean;
  user: UserProfile;
  onLogout: () => void;
  activeDocTitle?: string;
}

export function Navbar({
  activeView,
  onNavigateWorkspace,
  onOpenNewDocModal,
  onOpenSettingsModal,
  onOpenAuthModal,
  isLoggedIn,
  user,
  onLogout,
  activeDocTitle,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md px-4 sm:px-6 h-16 flex items-center justify-between">
      {/* Brand & Breadcrumb */}
      <div className="flex items-center gap-3 sm:gap-6">
        <button
          onClick={onNavigateWorkspace}
          className="flex items-center gap-2.5 text-left group focus:outline-none"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-rose-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200">
            <Languages className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
                traducción
              </span>
              <span className="text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Studio
              </span>
            </div>
          </div>
        </button>

        {/* View switcher breadcrumb */}
        <div className="hidden md:flex items-center gap-2 pl-4 border-l border-zinc-800 text-sm">
          <button
            onClick={onNavigateWorkspace}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
              activeView === "workspace"
                ? "text-white font-medium bg-zinc-800/60"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5 text-indigo-400" />
            <span>Workspace</span>
          </button>

          {activeView === "editor" && activeDocTitle && (
            <>
              <span className="text-zinc-600">/</span>
              <span className="px-2.5 py-1 text-zinc-300 font-medium truncate max-w-[240px] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                {activeDocTitle}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenNewDocModal}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-medium transition-all shadow-md shadow-indigo-600/20 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Translation</span>
        </button>

        <button
          onClick={onOpenSettingsModal}
          title="Translator Profile & Settings"
          className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors border border-transparent hover:border-zinc-700/60"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* User profile capsule or Log In button */}
        <div className="flex items-center pl-2 sm:pl-3 border-l border-zinc-800">
          {isLoggedIn ? (
            <UserMenuDropdown
              user={user}
              onOpenSettings={onOpenSettingsModal}
              onOpenAuthModal={onOpenAuthModal}
              onLogout={onLogout}
            />
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-indigo-400 hover:text-indigo-300 border border-zinc-800 text-xs font-medium transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Log In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
