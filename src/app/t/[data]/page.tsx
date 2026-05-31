"use client";

import { use, useState } from "react";
import { decodeTraining } from "@/lib/training-codec";

export default function TrainingPage({ params }: { params: Promise<{ data: string }> }) {
  const { data } = use(params);
  const training = decodeTraining(decodeURIComponent(data));
  const [acknowledged, setAcknowledged] = useState(false);
  const [ackTime, setAckTime] = useState<string | null>(null);

  if (!training) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-xl font-bold mb-2">Invalid Link</h1>
          <p className="text-sm text-slate-400">This training link appears to be corrupted or incomplete.</p>
        </div>
      </div>
    );
  }

  function handleAcknowledge() {
    const now = new Date();
    setAcknowledged(true);
    setAckTime(now.toLocaleString());
    // Store in localStorage so they can see their history
    try {
      const history = JSON.parse(localStorage.getItem("rollcall-training") || "[]");
      history.unshift({
        ...training,
        acknowledgedAt: now.toISOString(),
      });
      // Keep last 100 entries
      localStorage.setItem("rollcall-training", JSON.stringify(history.slice(0, 100)));
    } catch {
      // localStorage not available, that's fine
    }
  }

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Header */}
      <header className="border-b border-gray-200 px-5 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wider">{training.shift} &middot; {training.date}</div>
              <h1 className="text-lg font-bold mt-0.5">Training Bulletin</h1>
            </div>
            <a href="/t/history" className="text-xs text-blue-600 hover:text-blue-800">My Training History</a>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-6 space-y-6">
        {/* Training content */}
        <div>
          {training.category && (
            <div className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-2">{training.category}</div>
          )}
          <h2 className="text-2xl font-bold mb-4">{training.title}</h2>
          <div className="text-base text-gray-700 whitespace-pre-wrap leading-relaxed">
            {training.body}
          </div>
        </div>

        {/* Pass-down notes if included */}
        {training.passdown && (
          <div className="border-t border-gray-200 pt-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Pass-Down Notes</h3>
            <div className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed bg-gray-50 rounded-xl p-4">
              {training.passdown}
            </div>
          </div>
        )}

        {/* Acknowledge */}
        <div className="border-t border-gray-200 pt-5">
          {!acknowledged ? (
            <button
              onClick={handleAcknowledge}
              className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-lg font-bold transition-colors cursor-pointer"
            >
              I Acknowledge This Training
            </button>
          ) : (
            <div className="rounded-xl border-2 border-green-200 bg-green-50 p-5 text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                <span className="text-green-800 font-bold">Acknowledged</span>
              </div>
              <p className="text-sm text-green-700">{ackTime}</p>
              <p className="text-xs text-green-600 mt-2">Bookmark this page for your records. This link is your permanent copy of this training bulletin.</p>
            </div>
          )}
        </div>

        {/* Reference info */}
        <div className="text-xs text-gray-400 text-center pt-4">
          <p>Briefing code: {training.code} &middot; {training.shift} &middot; {training.date}</p>
        </div>
      </main>
    </div>
  );
}
