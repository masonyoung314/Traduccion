"use client";

import dynamic from "next/dynamic";

const TraduccionApp = dynamic(() => import("@/components/traduccion-app"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="h-16 border-b border-zinc-800/80 bg-zinc-950/80 px-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 animate-pulse" />
          <span className="font-bold text-lg text-white">traducción</span>
        </div>
      </header>
      <div className="flex-1 flex items-center justify-center">
        <div className="flex items-center gap-3 text-zinc-400 text-sm">
          <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          <span>Loading workspace...</span>
        </div>
      </div>
    </div>
  ),
});

export default function Page() {
  return <TraduccionApp />;
}
