"use client";

import React, { useState, useRef } from "react";
import {
  X,
  LogIn,
  UserPlus,
  Users,
  Upload,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
  KeyRound,
} from "lucide-react";
import { UserProfile, AVAILABLE_ROLES } from "@/types";
import { DEMO_USERS, AVATAR_PRESETS } from "@/lib/storage/workspace-store";
import { readAndResizeAvatarFile } from "@/lib/utils";
import { SUPPORTED_LANGUAGES } from "@/lib/constants/languages";
import {
  signIn,
  signUp,
  signInWithGoogle,
  isFirebaseConfigured,
  DEMO_PASSWORDS,
} from "@/lib/firebase/auth-service";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: UserProfile) => void;
  initialTab?: "quick" | "signin" | "signup";
}

export function AuthModal({ isOpen, onClose, onLogin, initialTab = "quick" }: AuthModalProps) {
  const [tab, setTab] = useState<"quick" | "signin" | "signup">(initialTab);

  // Sign in state
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");

  // Sign up state
  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpRole, setSignUpRole] = useState<UserProfile["role"]>("Hobbyist / Enthusiast");
  const [signUpAvatar, setSignUpAvatar] = useState(AVATAR_PRESETS[0].url);
  const [signUpTargetLangs, setSignUpTargetLangs] = useState<string[]>(["en", "es"]);
  const signUpFileInputRef = useRef<HTMLInputElement>(null);

  // Status & feedback state
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const firebaseActive = typeof window !== "undefined" ? isFirebaseConfigured() : false;

  // Aggressive credential clearing function to ensure credentials are NEVER retained in memory or UI
  const clearCredentials = () => {
    setSignInEmail("");
    setSignInPassword("");
    setSignUpName("");
    setSignUpEmail("");
    setSignUpPassword("");
    setError(null);
    setIsLoading(false);
  };

  if (!isOpen) return null;

  const handleClose = () => {
    clearCredentials();
    onClose();
  };

  const handleTabChange = (newTab: "quick" | "signin" | "signup") => {
    clearCredentials();
    setTab(newTab);
  };

  // Handle local image file upload and convert to compact Data URL
  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const resizedDataUrl = await readAndResizeAvatarFile(file);
        setSignUpAvatar(resizedDataUrl);
      } catch (err) {
        console.error("Failed to process uploaded avatar:", err);
      }
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const authenticatedUser = await signIn(signInEmail, signInPassword);
      // Immediately wipe passwords & credentials upon success
      clearCredentials();
      onLogin(authenticatedUser);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setError(msg);
      // Immediately wipe password on failure to prevent exposure
      setSignInPassword("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const newUser = await signUp(
        signUpName,
        signUpEmail,
        signUpPassword,
        signUpRole,
        signUpAvatar,
        signUpTargetLangs
      );
      // Immediately wipe passwords & credentials upon success
      clearCredentials();
      onLogin(newUser);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create account.";
      setError(msg);
      // Immediately wipe password on failure
      setSignUpPassword("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignInClick = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const user = await signInWithGoogle();
      clearCredentials();
      onLogin(user);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Google sign-in failed.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (demoUser: UserProfile) => {
    clearCredentials();
    onLogin(demoUser);
    onClose();
  };

  const handlePreFillDemo = (email: string, pass: string) => {
    setError(null);
    setTab("signin");
    setSignInEmail(email);
    setSignInPassword(pass);
  };

  const toggleLanguage = (code: string) => {
    if (signUpTargetLangs.includes(code)) {
      setSignUpTargetLangs(signUpTargetLangs.filter((c) => c !== code));
    } else {
      setSignUpTargetLangs([...signUpTargetLangs, code]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 text-zinc-100 relative max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-rose-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-lg text-zinc-100">User Authentication</h3>
                {firebaseActive ? (
                  <span className="flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Firebase Active
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[10px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-medium" title="Passwords salted & SHA-256 hashed locally with strict verification">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                    Verified Auth
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400">Secure access to your translation workspace</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-zinc-800 mt-2">
          <button
            onClick={() => handleTabChange("quick")}
            className={`flex-1 py-2.5 text-xs font-medium border-b-2 flex items-center justify-center gap-1.5 transition-colors ${
              tab === "quick"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Demo Profiles</span>
          </button>
          <button
            onClick={() => handleTabChange("signin")}
            className={`flex-1 py-2.5 text-xs font-medium border-b-2 flex items-center justify-center gap-1.5 transition-colors ${
              tab === "signin"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
          <button
            onClick={() => handleTabChange("signup")}
            className={`flex-1 py-2.5 text-xs font-medium border-b-2 flex items-center justify-center gap-1.5 transition-colors ${
              tab === "signup"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Create Account</span>
          </button>
        </div>

        {/* Error Notification Alert */}
        {error && (
          <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-rose-200">Authentication Error</p>
              <p className="text-[11px] text-rose-300/90 leading-relaxed mt-0.5">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-rose-400 hover:text-rose-200 text-xs ml-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tab 1: Quick Switch Demo Accounts */}
        {tab === "quick" && (
          <div className="py-4 space-y-3.5 overflow-y-auto">
            <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 text-[11px] text-zinc-400">
              💡 <strong>Instant Testing:</strong> Use one-click login below to test the workspace, or click <strong>Test Password Check</strong> to test real password verification in the Sign In form.
            </div>

            <div className="space-y-2.5">
              {DEMO_USERS.map((demoUser) => {
                const demoPass = DEMO_PASSWORDS[demoUser.email.toLowerCase()] || "ElenaTrans2026!";
                return (
                  <div
                    key={demoUser.id}
                    className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800 hover:border-zinc-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={demoUser.avatarUrl}
                        alt={demoUser.name}
                        className="w-10 h-10 rounded-full object-cover border border-zinc-700"
                      />
                      <div>
                        <h4 className="text-sm font-semibold text-zinc-200">
                          {demoUser.name}
                        </h4>
                        <p className="text-xs text-zinc-400">{demoUser.role}</p>
                        <p className="text-[11px] text-zinc-500 font-mono mt-0.5">{demoUser.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handlePreFillDemo(demoUser.email, demoPass)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-medium transition-colors flex items-center gap-1"
                        title="Load into Sign In form to test password verification"
                      >
                        <KeyRound className="w-3 h-3 text-indigo-400" />
                        <span>Test Sign In</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickLogin(demoUser)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-sm transition-all"
                      >
                        1-Click Login
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Standard Sign In */}
        {tab === "signin" && (
          <form onSubmit={handleSignInSubmit} className="py-4 space-y-4">
            {firebaseActive && (
              <button
                type="button"
                onClick={handleGoogleSignInClick}
                disabled={isLoading}
                className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-medium text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            )}

            {firebaseActive && (
              <div className="relative flex items-center justify-center my-2">
                <div className="border-t border-zinc-800 w-full"></div>
                <span className="bg-zinc-900 px-3 text-[10px] text-zinc-500 uppercase tracking-wider">
                  or sign in with email
                </span>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="e.g. name@domain.com"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                <Mail className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  placeholder="Enter your password (min 6 chars)"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                <Lock className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
              </div>
              <p className="text-[10px] text-zinc-500 mt-1">
                Passwords are strictly verified against the database before access is granted.
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Verifying credentials...</span>
                </>
              ) : (
                <span>Sign In to Traduccion</span>
              )}
            </button>
          </form>
        )}

        {/* Tab 3: Sign Up / Create Account */}
        {tab === "signup" && (
          <form onSubmit={handleSignUpSubmit} className="py-3 space-y-3.5 overflow-y-auto">
            {/* Avatar Selection & Upload */}
            <div className="space-y-2 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-300">
                  Profile Picture
                </label>
                <span className="text-[11px] text-zinc-400">
                  Upload your own or choose a preset
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {/* Active Avatar Preview with Always-Visible Upload Badge + Button */}
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => signUpFileInputRef.current?.click()}
                    title="Upload profile picture from your device"
                    className="relative group shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-900 cursor-pointer"
                  >
                    <img
                      src={signUpAvatar}
                      alt="Selected Avatar"
                      className="w-13 h-13 rounded-full object-cover border-2 border-indigo-500 shadow-md"
                    />
                    <span className="absolute inset-0 bg-black/55 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Upload className="w-4 h-4 text-white" />
                    </span>
                    <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-indigo-600 border-2 border-zinc-900 flex items-center justify-center shadow">
                      <Upload className="w-2.5 h-2.5 text-white" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => signUpFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-100 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-400" />
                    <span>
                      {AVATAR_PRESETS.some((p) => p.url === signUpAvatar)
                        ? "Upload Photo"
                        : "Change Photo"}
                    </span>
                  </button>

                  <input
                    ref={signUpFileInputRef}
                    id="avatar-file-input"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFileUpload}
                    className="hidden"
                  />
                </div>

                {/* Avatar Presets */}
                <div className="flex-1 space-y-1 sm:pl-2 sm:border-l sm:border-zinc-800">
                  <span className="text-[10px] text-zinc-400 block">Or pick a preset:</span>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {AVATAR_PRESETS.map((preset) => {
                      const isSelected = signUpAvatar === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setSignUpAvatar(preset.url)}
                          title={preset.label}
                          className={`relative w-7 h-7 rounded-full overflow-hidden shrink-0 border-2 transition-transform ${
                            isSelected ? "border-indigo-500 scale-110" : "border-transparent opacity-70 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">Full Name</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    placeholder="e.g. Maria Gonzalez"
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                  />
                  <UserIcon className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">Email</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="maria@domain.com"
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                  />
                  <Mail className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2" />
                </div>
              </div>
            </div>

            {/* Role */}
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Role / Goal</label>
              <select
                value={signUpRole}
                onChange={(e) => setSignUpRole(e.target.value as UserProfile["role"])}
                className="w-full px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {AVAILABLE_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Password */}
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Password <span className="text-[10px] text-zinc-500 font-normal">(Min 6 characters)</span>
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder="Choose a secure password"
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                />
                <Lock className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2" />
              </div>
            </div>

            {/* Target Languages */}
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Target Languages
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTED_LANGUAGES.filter((l) => l.code !== "auto").map((lang) => {
                  const isChecked = signUpTargetLangs.includes(lang.code);
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => toggleLanguage(lang.code)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors ${
                        isChecked
                          ? "bg-indigo-600/20 text-indigo-300 border-indigo-500/40"
                          : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200"
                      }`}
                    >
                      {lang.flag} {lang.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Registering account...</span>
                </>
              ) : (
                <span>Register & Sign In</span>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
