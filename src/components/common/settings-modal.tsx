"use client";

import React, { useState, useRef } from "react";
import { X, Key, Languages, RotateCcw, Check, Sparkles, Upload, Camera, ShieldCheck } from "lucide-react";
import { UserProfile, AVAILABLE_ROLES } from "@/types";
import { SUPPORTED_LANGUAGES } from "@/lib/constants/languages";
import { AVATAR_PRESETS } from "@/lib/storage/workspace-store";
import { readAndResizeAvatarFile } from "@/lib/utils";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onUpdateUser: (updated: UserProfile) => void;
  onResetWorkspace: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  user,
  onUpdateUser,
  onResetWorkspace,
}: SettingsModalProps) {
  const [apiKey, setApiKey] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("traduccion_gemini_api_key") || "";
  });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [userName, setUserName] = useState(user.name);
  const [userRole, setUserRole] = useState<UserProfile["role"]>(user.role);
  const [userAvatar, setUserAvatar] = useState(user.avatarUrl || AVATAR_PRESETS[0].url);
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");
  const settingsFileInputRef = useRef<HTMLInputElement>(null);

  // Firebase Config State
  const [fbApiKey, setFbApiKey] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const stored = localStorage.getItem("traduccion_firebase_config");
      return stored ? JSON.parse(stored).apiKey || "" : "";
    } catch {
      return "";
    }
  });
  const [fbProjectId, setFbProjectId] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const stored = localStorage.getItem("traduccion_firebase_config");
      return stored ? JSON.parse(stored).projectId || "" : "";
    } catch {
      return "";
    }
  });
  const [fbAuthDomain, setFbAuthDomain] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const stored = localStorage.getItem("traduccion_firebase_config");
      return stored ? JSON.parse(stored).authDomain || "" : "";
    } catch {
      return "";
    }
  });
  const [fbAppId, setFbAppId] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const stored = localStorage.getItem("traduccion_firebase_config");
      return stored ? JSON.parse(stored).appId || "" : "";
    } catch {
      return "";
    }
  });

  if (!isOpen) return null;

  // Handle local image file upload and convert to compact base64 Data URL
  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const resizedDataUrl = await readAndResizeAvatarFile(file);
        setUserAvatar(resizedDataUrl);
      } catch (err) {
        console.error("Failed to process uploaded avatar:", err);
      }
    }
  };

  const handleApplyCustomUrl = () => {
    if (customAvatarUrl.trim()) {
      setUserAvatar(customAvatarUrl.trim());
      setCustomAvatarUrl("");
    }
  };

  const handleSave = () => {
    if (apiKey.trim()) {
      localStorage.setItem("traduccion_gemini_api_key", apiKey.trim());
    } else {
      localStorage.removeItem("traduccion_gemini_api_key");
    }

    if (fbApiKey.trim() && fbProjectId.trim()) {
      localStorage.setItem(
        "traduccion_firebase_config",
        JSON.stringify({
          apiKey: fbApiKey.trim(),
          projectId: fbProjectId.trim(),
          authDomain: fbAuthDomain.trim() || `${fbProjectId.trim()}.firebaseapp.com`,
          appId: fbAppId.trim(),
        })
      );
    } else if (!fbApiKey.trim()) {
      localStorage.removeItem("traduccion_firebase_config");
    }

    onUpdateUser({
      ...user,
      name: userName,
      role: userRole,
      avatarUrl: userAvatar,
    });

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 text-zinc-100 relative max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-zinc-100">Translator Profile & Settings</h3>
              <p className="text-xs text-zinc-400">Manage avatar, credentials, and AI configuration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 py-5 text-sm overflow-y-auto flex-1">
          {/* Profile Picture Management Section */}
          <div className="space-y-3 p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80">
            <label className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
              <Camera className="w-3.5 h-3.5 text-indigo-400" />
              <span>Profile Picture</span>
            </label>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {/* Current Avatar with persistent badge + explicit Upload button */}
              <div className="flex flex-col items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => settingsFileInputRef.current?.click()}
                  title="Upload new image from your computer"
                  className="relative group shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-900 cursor-pointer"
                >
                  <img
                    src={userAvatar}
                    alt={userName}
                    className="w-16 h-16 rounded-full object-cover border-2 border-indigo-500/60 shadow-lg"
                  />
                  <span className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Upload className="w-4 h-4 text-white" />
                    <span className="text-[9px] text-zinc-200 mt-0.5 font-medium">Upload</span>
                  </span>
                  <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-indigo-600 border-2 border-zinc-900 flex items-center justify-center shadow">
                    <Upload className="w-3 h-3 text-white" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => settingsFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-medium text-zinc-100 transition-colors cursor-pointer"
                >
                  <Upload className="w-3 h-3 text-indigo-400" />
                  <span>Upload Photo</span>
                </button>
                <input
                  ref={settingsFileInputRef}
                  id="settings-avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileUpload}
                  className="hidden"
                />
              </div>

              {/* Presets & URL options */}
              <div className="flex-1 space-y-2">
                <div>
                  <span className="text-[11px] text-zinc-400 block mb-1">
                    Choose an avatar preset or upload a photo:
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {AVATAR_PRESETS.map((preset) => {
                      const isSelected = userAvatar === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setUserAvatar(preset.url)}
                          title={preset.label}
                          className={`relative w-8 h-8 rounded-full overflow-hidden shrink-0 border-2 transition-transform ${
                            isSelected
                              ? "border-indigo-500 scale-110 shadow-md shadow-indigo-500/30"
                              : "border-transparent opacity-60 hover:opacity-100"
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

                {/* Direct Image URL input */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="url"
                    value={customAvatarUrl}
                    onChange={(e) => setCustomAvatarUrl(e.target.value)}
                    placeholder="Or paste direct image URL (https://...)"
                    className="flex-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomUrl}
                    disabled={!customAvatarUrl.trim()}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-[11px] font-medium text-zinc-200"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Name & Role */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-300">Translator Name</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-300">Role / Specialization</label>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as UserProfile["role"])}
                className="w-full px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {AVAILABLE_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Gemini API Key */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
              <Key className="w-3.5 h-3.5 text-indigo-400" />
              <span>Google Gemini API Key (Optional)</span>
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy... (leave blank to use built-in engine)"
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 text-xs font-mono focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              When an API key is provided, translations and confidence evaluations run via <strong>Gemini 2.5 Flash</strong>. If blank, Traduccion seamlessly uses its built-in calibrated neural evaluation engine.
            </p>
          </div>

          {/* Firebase Authentication Configuration */}
          <div className="space-y-2 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Firebase Authentication (Optional)</span>
              </label>
              {fbApiKey && fbProjectId ? (
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
                  Configured
                </span>
              ) : (
                <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
                  Verified Local Mode
                </span>
              )}
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Connect your Firebase Web project to enable cloud authentication & Google Sign-In. You can configure it here or in <code className="text-zinc-300 bg-zinc-800 px-1 py-0.5 rounded">.env.local</code>.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="text-[11px] font-medium text-zinc-400 block mb-1">Firebase API Key</label>
                <input
                  type="password"
                  value={fbApiKey}
                  onChange={(e) => setFbApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium text-zinc-400 block mb-1">Project ID</label>
                <input
                  type="text"
                  value={fbProjectId}
                  onChange={(e) => setFbProjectId(e.target.value)}
                  placeholder="my-translation-app"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-medium text-zinc-400 block mb-1">Auth Domain</label>
                <input
                  type="text"
                  value={fbAuthDomain}
                  onChange={(e) => setFbAuthDomain(e.target.value)}
                  placeholder="app.firebaseapp.com"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium text-zinc-400 block mb-1">App ID (Optional)</label>
                <input
                  type="text"
                  value={fbAppId}
                  onChange={(e) => setFbAppId(e.target.value)}
                  placeholder="1:123456:web:abcd"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Languages supported info */}
          <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <div className="flex items-center gap-2 mb-2">
              <Languages className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-zinc-200">Active Language Matrix</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUPPORTED_LANGUAGES.filter((l) => l.code !== "auto").map((lang) => (
                <span
                  key={lang.code}
                  className="px-2 py-0.5 rounded-md bg-zinc-800/60 text-zinc-300 text-[11px] border border-zinc-700/40"
                >
                  {lang.flag} {lang.name}
                </span>
              ))}
            </div>
          </div>

          {/* Reset Workspace Button */}
          <div className="pt-2 border-t border-zinc-800/60 flex items-center justify-between">
            <span className="text-xs text-zinc-400">Demo workspace data</span>
            <button
              onClick={() => {
                if (confirm("Reset workspace to initial starter documents?")) {
                  onResetWorkspace();
                  onClose();
                }
              }}
              className="flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 px-2.5 py-1 rounded-md hover:bg-rose-500/10 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-zinc-800 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 text-xs font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-all shadow-md shadow-indigo-600/20"
          >
            {savedSuccess ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved!</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
