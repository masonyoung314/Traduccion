"use client";

import React, { useState, useEffect } from "react";
import { Navbar } from "@/components/common/navbar";
import { signOutUser, subscribeToAuthState, updateUserProfile } from "@/lib/firebase/auth-service";
import { FileExplorer } from "@/components/workspace/file-explorer";
import { DualPaneEditor } from "@/components/editor/dual-pane-editor";
import { NewTranslationModal } from "@/components/workspace/new-translation-modal";
import { SettingsModal } from "@/components/common/settings-modal";
import { AuthModal } from "@/components/auth/auth-modal";
import { SignedOutView } from "@/components/workspace/signed-out-view";
import {
  getStoredDocuments,
  saveStoredDocuments,
  getStoredFolders,
  saveStoredFolders,
  getStoredUser,
  saveStoredUser,
  getStoredAuthStatus,
  saveStoredAuthStatus,
  INITIAL_DOCUMENTS,
  INITIAL_FOLDERS,
  DEFAULT_USER,
} from "@/lib/storage/workspace-store";
import { DocumentItem, FolderItem, UserProfile } from "@/types";

export default function TraduccionApp() {
  const [user, setUser] = useState<UserProfile>(() => getStoredUser());
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => getStoredAuthStatus());

  const [documents, setDocuments] = useState<DocumentItem[]>(() => {
    if (typeof window === "undefined") return INITIAL_DOCUMENTS;
    const loggedIn = getStoredAuthStatus();
    if (!loggedIn) return [];
    const currentUser = getStoredUser();
    return getStoredDocuments(currentUser.id);
  });

  const [folders, setFolders] = useState<FolderItem[]>(() => {
    if (typeof window === "undefined") return INITIAL_FOLDERS;
    const loggedIn = getStoredAuthStatus();
    if (!loggedIn) return [];
    const currentUser = getStoredUser();
    return getStoredFolders(currentUser.id);
  });

  const [activeDocument, setActiveDocument] = useState<DocumentItem | null>(() => {
    if (typeof window !== "undefined") {
      const loggedIn = getStoredAuthStatus();
      if (!loggedIn) return null;
      const params = new URLSearchParams(window.location.search);
      const docId = params.get("doc");
      if (docId) {
        const currentUser = getStoredUser();
        const found = getStoredDocuments(currentUser.id).find((d) => d.id === docId);
        if (found) return found;
      }
    }
    return null;
  });

  const [activeView, setActiveView] = useState<"workspace" | "editor">(() => {
    if (typeof window !== "undefined") {
      const loggedIn = getStoredAuthStatus();
      const params = new URLSearchParams(window.location.search);
      if (loggedIn && params.get("doc")) return "editor";
    }
    return "workspace";
  });

  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [isNewDocModalOpen, setIsNewDocModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"quick" | "signin" | "signup">("quick");

  // Open a document in the editor
  const handleOpenDocument = (doc: DocumentItem) => {
    setActiveDocument(doc);
    setActiveView("editor");
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", `?doc=${doc.id}`);
    }
  };

  // Back to workspace
  const handleBackToWorkspace = () => {
    setActiveView("workspace");
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", window.location.pathname);
    }
  };

  // Save changes to a document from the editor
  const handleUpdateDocument = (updatedDoc: DocumentItem) => {
    const nextDocs = documents.map((d) => (d.id === updatedDoc.id ? updatedDoc : d));
    setDocuments(nextDocs);
    saveStoredDocuments(nextDocs, user.id);
    setActiveDocument(updatedDoc);
  };

  // Delete a document
  const handleDeleteDocument = (docId: string) => {
    const nextDocs = documents.filter((d) => d.id !== docId);
    setDocuments(nextDocs);
    saveStoredDocuments(nextDocs, user.id);
    if (activeDocument?.id === docId) {
      setActiveDocument(null);
      setActiveView("workspace");
      if (typeof window !== "undefined") {
        window.history.pushState({}, "", window.location.pathname);
      }
    }
  };

  // Toggle Favorite
  const handleToggleFavorite = (docId: string) => {
    const nextDocs = documents.map((d) =>
      d.id === docId ? { ...d, isFavorite: !d.isFavorite } : d
    );
    setDocuments(nextDocs);
    saveStoredDocuments(nextDocs, user.id);
    if (activeDocument?.id === docId) {
      setActiveDocument({ ...activeDocument, isFavorite: !activeDocument.isFavorite });
    }
  };

  // Move a document into a folder (or back to root when folderId is null)
  const handleMoveDocument = (docId: string, folderId: string | null) => {
    const updatedAt = new Date().toISOString();
    const nextDocs = documents.map((d) =>
      d.id === docId ? { ...d, folderId, updatedAt } : d
    );
    setDocuments(nextDocs);
    saveStoredDocuments(nextDocs, user.id);
    if (activeDocument?.id === docId) {
      setActiveDocument({ ...activeDocument, folderId, updatedAt });
    }
  };

  // Create a new folder
  const handleCreateFolder = (name: string, color?: string) => {
    const newFolder: FolderItem = {
      id: `f_${Date.now()}`,
      userId: user.id,
      parentId: null,
      name,
      color: color || "#6366f1",
      createdAt: new Date().toISOString(),
    };
    const nextFolders = [...folders, newFolder];
    setFolders(nextFolders);
    saveStoredFolders(nextFolders, user.id);
  };

  // Create and immediately open new translation
  const handleDocumentCreated = (newDoc: DocumentItem) => {
    const docWithOwner: DocumentItem = {
      ...newDoc,
      userId: user.id,
    };
    const nextDocs = [docWithOwner, ...documents];
    setDocuments(nextDocs);
    saveStoredDocuments(nextDocs, user.id);
    setActiveDocument(docWithOwner);
    setActiveView("editor");
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", `?doc=${docWithOwner.id}`);
    }
  };

  // Subscribe to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = subscribeToAuthState((fbUser) => {
      if (fbUser) {
        setUser(fbUser);
        saveStoredUser(fbUser);
        setIsLoggedIn(true);
        saveStoredAuthStatus(true);
        setDocuments(getStoredDocuments(fbUser.id));
        setFolders(getStoredFolders(fbUser.id));
      }
    });
    return () => unsubscribe();
  }, []);

  // Handle Login & Account Switch
  const handleLogin = (newUser: UserProfile) => {
    setUser(newUser);
    saveStoredUser(newUser);
    setIsLoggedIn(true);
    saveStoredAuthStatus(true);
    setDocuments(getStoredDocuments(newUser.id));
    setFolders(getStoredFolders(newUser.id));
    setActiveDocument(null);
    setActiveView("workspace");
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", window.location.pathname);
    }
  };

  // Handle Logout (Ensures Firebase session is closed, editor is closed, files are hidden)
  const handleLogout = async () => {
    await signOutUser();
    setIsLoggedIn(false);
    saveStoredAuthStatus(false);
    setActiveDocument(null);
    setActiveView("workspace");
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", window.location.pathname);
    }
    setDocuments([]);
    setFolders([]);
  };

  // Open Auth modal with optional initial tab
  const handleOpenAuthModal = (tab: "quick" | "signin" | "signup" = "quick") => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  // Reset workspace to demo
  const handleResetWorkspace = () => {
    const elenaDocs = INITIAL_DOCUMENTS.map((d) => ({ ...d, userId: DEFAULT_USER.id }));
    const elenaFolders = INITIAL_FOLDERS.map((f) => ({ ...f, userId: DEFAULT_USER.id }));
    setDocuments(elenaDocs);
    saveStoredDocuments(elenaDocs, DEFAULT_USER.id);
    setFolders(elenaFolders);
    saveStoredFolders(elenaFolders, DEFAULT_USER.id);
    setUser(DEFAULT_USER);
    saveStoredUser(DEFAULT_USER);
    setIsLoggedIn(true);
    saveStoredAuthStatus(true);
    setActiveFolderId(null);
    setActiveDocument(null);
    setActiveView("workspace");
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", window.location.pathname);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      {/* Top Navbar */}
      <Navbar
        activeView={activeView}
        onNavigateWorkspace={handleBackToWorkspace}
        onOpenNewDocModal={() => {
          if (!isLoggedIn) {
            handleOpenAuthModal("signin");
          } else {
            setIsNewDocModalOpen(true);
          }
        }}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        onOpenAuthModal={() => handleOpenAuthModal("quick")}
        isLoggedIn={isLoggedIn}
        user={user}
        onLogout={handleLogout}
        activeDocTitle={activeDocument?.title}
      />

      {/* Main View: SignedOutView OR FileExplorer OR DualPaneEditor */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!isLoggedIn ? (
          <SignedOutView
            onOpenAuthModal={handleOpenAuthModal}
            onSelectAccount={handleLogin}
          />
        ) : activeView === "workspace" ? (
          <FileExplorer
            documents={documents}
            folders={folders}
            activeFolderId={activeFolderId}
            onSelectFolder={setActiveFolderId}
            onOpenDocument={handleOpenDocument}
            onDeleteDocument={handleDeleteDocument}
            onToggleFavorite={handleToggleFavorite}
            onMoveDocument={handleMoveDocument}
            onCreateFolder={handleCreateFolder}
            onOpenNewDocModal={() => setIsNewDocModalOpen(true)}
          />
        ) : activeDocument ? (
          <DualPaneEditor
            key={activeDocument.id}
            document={activeDocument}
            onBackToWorkspace={handleBackToWorkspace}
            onUpdateDocument={handleUpdateDocument}
          />
        ) : (
          <div className="p-12 text-center text-zinc-400">
            No document selected. Returning to workspace...
          </div>
        )}
      </div>

      {/* New Translation Creation Modal */}
      {isLoggedIn && (
        <NewTranslationModal
          isOpen={isNewDocModalOpen}
          onClose={() => setIsNewDocModalOpen(false)}
          folderId={folders.some((f) => f.id === activeFolderId) ? activeFolderId : null}
          onDocumentCreated={handleDocumentCreated}
        />
      )}

      {/* Translator Settings & Profile Picture Modal (Mounts fresh so state always reflects current user) */}
      {isSettingsModalOpen && (
        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          user={user}
          onUpdateUser={(updated) => {
            setUser(updated);
            saveStoredUser(updated);
            void updateUserProfile(updated);
          }}
          onResetWorkspace={handleResetWorkspace}
        />
      )}

      {/* Authentication & Account Switcher Modal (Mounts fresh with zero credential retention) */}
      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          initialTab={authModalTab}
          onClose={() => setIsAuthModalOpen(false)}
          onLogin={handleLogin}
        />
      )}
    </div>
  );
}
