"use client";

import React, { useState, useRef, useEffect } from "react";
import { User, Settings, Users, LogOut, ChevronDown } from "lucide-react";
import { UserProfile } from "@/types";

interface UserMenuDropdownProps {
  user: UserProfile;
  onOpenSettings: () => void;
  onOpenAuthModal: () => void;
  onLogout: () => void;
}

export function UserMenuDropdown({
  user,
  onOpenSettings,
  onOpenAuthModal,
  onLogout,
}: UserMenuDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 pl-2 sm:pl-3 py-1 pr-1.5 rounded-xl hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all group"
      >
        <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-zinc-300">
              <User className="w-4 h-4 text-zinc-400" />
            </div>
          )}
        </div>

        <div className="hidden lg:block text-left">
          <p className="text-xs font-medium text-zinc-200 leading-tight group-hover:text-indigo-300 transition-colors">
            {user.name}
          </p>
          <p className="text-[10px] text-zinc-400 leading-tight">{user.role}</p>
        </div>

        <ChevronDown className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 transition-transform duration-200" />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl p-2 z-50 text-xs space-y-1 animate-in fade-in zoom-in-95 duration-100">
          {/* User Capsule */}
          <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800/80 flex items-center gap-3">
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="w-10 h-10 rounded-full object-cover border border-zinc-700 shrink-0"
            />
            <div className="overflow-hidden">
              <p className="font-semibold text-zinc-100 truncate text-xs">{user.name}</p>
              <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
              <span className="inline-block mt-0.5 text-[9px] uppercase tracking-wider font-semibold px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {user.role}
              </span>
            </div>
          </div>

          <div className="pt-1 space-y-0.5">
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenSettings();
              }}
              className="w-full text-left px-3 py-2 rounded-xl hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center gap-2.5 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              <span>Edit Profile & Avatar</span>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                onOpenAuthModal();
              }}
              className="w-full text-left px-3 py-2 rounded-xl hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center gap-2.5 transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>Switch Account / Sign In</span>
            </button>

            <div className="pt-1 border-t border-zinc-800/80">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onLogout();
                }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-500/10 text-rose-400 hover:text-rose-300 flex items-center gap-2.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
