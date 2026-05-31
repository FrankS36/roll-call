"use client";

import { useEffect, useState } from "react";
import type { TrainingPayload } from "@/lib/training-codec";
import { encodeTraining } from "@/lib/training-codec";

interface HistoryEntry extends TrainingPayload {
  acknowledgedAt: string;
}

export default function TrainingHistoryPage() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem("rollcall-training") || "[]");
      setHistory(data);
    } catch {
      setHistory([]);
    }
  }, []);

  return (
    <div className="min-h-screen bg-white text-black">
      <header className="border-b border-gray-200 px-5 py-4">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-lg font-bold">My Training History</h1>
          <p className="text-xs text-gray-500 mt-0.5">All training bulletins you&apos;ve acknowledged on this device.</p>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-6">
        {history.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400">No training records yet.</p>
            <p className="text-xs text-gray-400 mt-1">When you acknowledge a training bulletin, it appears here.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((entry, i) => (
              <a
                key={i}
                href={`/t/${encodeURIComponent(encodeTraining(entry))}`}
                className="block rounded-xl border border-gray-200 hover:border-gray-300 transition-colors p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {entry.category && (
                      <div className="text-[10px] font-semibold text-blue-600 uppercase tracking-wider mb-0.5">{entry.category}</div>
                    )}
                    <h3 className="font-semibold text-sm">{entry.title}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{entry.shift} &middot; {entry.date}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1 text-green-600">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      <span className="text-[10px] font-semibold uppercase">Acknowledged</span>
                    </div>
                    <div className="text-[10px] text-gray-400 mt-0.5">
                      {new Date(entry.acknowledgedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
