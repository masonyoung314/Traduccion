"use client";

import React from "react";
import {
  ShieldCheck,
  Lock,
  LogIn,
  UserPlus,
  Sparkles,
  ArrowRight,
  Languages,
  CheckCircle2,
  FileText,
  UserCheck,
} from "lucide-react";
import { UserProfile } from "@/types";
import { DEMO_USERS } from "@/lib/storage/workspace-store";

interface SignedOutViewProps {
  onOpenAuthModal: (tab?: "signin" | "signup" | "quick") => void;
  onSelectAccount: (user: UserProfile) => void;
}

export function SignedOutView({ onOpenAuthModal, onSelectAccount }: SignedOutViewProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 bg-gradient-to-b from-zinc-950 via-zinc-900/50 to-zinc-950 overflow-y-auto">
      <div className="w-full max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-200">
        {/* Main Status & Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/80 p-8 sm:p-10 backdrop-blur-xl shadow-2xl">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-gradient-to-br from-indigo-500/10 to-rose-500/10 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-gradient-to-tr from-indigo-500/10 to-emerald-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-800/80 border border-zinc-700/60 text-xs font-medium text-zinc-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Account Storage Isolation Active</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Workspace Session Closed
              </h1>

              <p className="text-sm text-zinc-400 leading-relaxed">
                You have been securely signed out. In accordance with translation confidentiality and multi-tenant security, all documents, sentence segments, and custom review histories are restricted to authenticated accounts.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto shrink-0">
              <button
                onClick={() => onOpenAuthModal("signin")}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </button>

              <button
                onClick={() => onOpenAuthModal("signup")}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-sm font-semibold transition-all active:scale-95"
              >
                <UserPlus className="w-4 h-4 text-emerald-400" />
                <span>Create Account</span>
              </button>
            </div>
          </div>
        </div>

        {/* Demo Account Switcher Cards */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-zinc-200 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-indigo-400" />
                <span>Quick Account Selection</span>
              </h2>
              <p className="text-xs text-zinc-400">
                Select an account to load its isolated translation workspace
              </p>
            </div>

            <button
              onClick={() => onOpenAuthModal("quick")}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
            >
              View all accounts →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DEMO_USERS.slice(0, 3).map((demoUser) => (
              <div
                key={demoUser.id}
                className="group relative rounded-2xl border border-zinc-800/90 bg-zinc-900/60 hover:bg-zinc-900 hover:border-indigo-500/40 p-5 transition-all duration-200 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={demoUser.avatarUrl}
                      alt={demoUser.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-zinc-700 group-hover:border-indigo-500 transition-colors"
                    />
                    <div>
                      <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-indigo-300 transition-colors">
                        {demoUser.name}
                      </h3>
                      <p className="text-xs text-zinc-400">{demoUser.role}</p>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-500 line-clamp-1">{demoUser.email}</p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {demoUser.targetLanguages.map((lang) => (
                      <span
                        key={lang}
                        className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/60"
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-zinc-800/60">
                  <button
                    onClick={() => onSelectAccount(demoUser)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-zinc-800/80 group-hover:bg-indigo-600 text-zinc-300 group-hover:text-white text-xs font-semibold transition-all duration-200"
                  >
                    <span>Open {demoUser.name.split(" ")[0]}&apos;s Workspace</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Security & System Features */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-2xl border border-zinc-800/60 bg-zinc-950/40 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-2">
              <Lock className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-semibold text-zinc-200">Per-Account Data Partition</h4>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Translations created under one account are strictly inaccessible to other accounts and guests.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-zinc-800/60 bg-zinc-950/40 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center mb-2">
              <Sparkles className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-semibold text-zinc-200">Segment Confidence Scoring</h4>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              AI translation rubrics flag ambiguous idioms, polysemy, and false friends for human review.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-zinc-800/60 bg-zinc-950/40 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-2">
              <Languages className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-semibold text-zinc-200">Authentic Multilingual CAT</h4>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Real bilingual sentence-by-sentence alignment with instant tone-calibrated alternatives.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
