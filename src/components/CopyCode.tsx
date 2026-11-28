"use client";
import { useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(code);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="group flex w-full items-center justify-between gap-3 rounded-xl border-2 border-dashed border-brand-300 bg-brand-50 px-4 py-2.5 font-mono text-sm font-bold tracking-wider text-brand-800 transition hover:border-brand-500"
    >
      {code}
      <span className="font-sans text-xs font-semibold tracking-normal text-brand-600">{done ? "✓ Copié" : "Copier"}</span>
    </button>
  );
}
