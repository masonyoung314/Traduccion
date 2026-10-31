import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Traduccion — AI-Assisted Translation Workbench",
  description:
    "Next-generation computer-aided translation studio with segment-level AI confidence ratings and workspace management.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
        {children}
      </body>
    </html>
  );
}
