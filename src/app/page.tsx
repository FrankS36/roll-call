"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Shift {
  id: string;
  name: string;
  roster: { officer: { id: string; name: string; badgeNumber: string } }[];
}

interface Briefing {
  id: string;
  date: string;
  status: string;
  accessCode: string;
  shift: { name: string };
  _count: { attendances: number };
}

export default function Home() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [briefings, setBriefings] = useState<Briefing[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/shifts").then((r) => r.json()),
      fetch("/api/briefings").then((r) => r.json()),
    ]).then(([s, b]) => {
      setShifts(s);
      setBriefings(b);
      setLoading(false);
    });
  }, []);

  const active = briefings.filter((b) => b.status !== "locked");
  const recent = briefings.filter((b) => b.status === "locked").slice(0, 5);
  const todayStr = new Date().toISOString().split("T")[0];
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  async function startBriefing(shiftId: string) {
    setStarting(shiftId);
    const res = await fetch("/api/briefings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shiftId, date: todayStr }),
    });
    if (res.ok) {
      const briefing = await res.json();
      window.location.href = `/briefing/${briefing.id}`;
    }
    setStarting(null);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="px-6 pt-8 pb-6 max-w-2xl mx-auto w-full">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Roll Call</h1>
            <p className="text-sm text-slate-500 mt-1">{today}</p>
          </div>
          <Link href="/history" className="text-xs text-slate-500 hover:text-slate-300 mt-2 transition-colors">
            View all records &rarr;
          </Link>
        </div>
      </header>

      <main className="flex-1 px-6 pb-12 max-w-2xl mx-auto w-full space-y-10">

        {/* === ACTIVE BRIEFINGS === */}
        {active.length > 0 && (
          <section>
            <div className="text-[11px] font-semibold text-accent uppercase tracking-widest mb-3">In Progress</div>
            <div className="space-y-3">
              {active.map((b) => (
                <Link
                  key={b.id}
                  href={`/briefing/${b.id}`}
                  className="block rounded-2xl overflow-hidden border border-accent/30 bg-accent/5 hover:bg-accent/10 transition-colors"
                >
                  <div className="px-5 py-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-lg font-bold">{b.shift.name}</h2>
                        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-green-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 pulse-dot" />
                          Active
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{b._count.attendances} officers &middot; {b.date}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-2xl font-black tracking-[0.15em] text-accent">{b.accessCode}</div>
                      <div className="text-[10px] text-slate-600 mt-0.5">officer join code</div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* === START NEW === */}
        <section>
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-3">
            {active.length > 0 ? "Start Another" : "Start Roll Call"}
          </div>
          {shifts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center">
              <p className="text-slate-500">No shifts configured yet.</p>
              <p className="text-xs text-slate-600 mt-1">Add shifts and officers to get started.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {shifts.map((shift) => (
                <button
                  key={shift.id}
                  onClick={() => startBriefing(shift.id)}
                  disabled={starting !== null}
                  className="w-full rounded-2xl border border-border bg-surface-raised hover:bg-surface-hover hover:border-slate-600 transition-all cursor-pointer disabled:opacity-50 group"
                >
                  <div className="px-5 py-4 flex items-center justify-between">
                    <div className="text-left">
                      <h2 className="text-lg font-bold group-hover:text-white transition-colors">{shift.name}</h2>
                      <p className="text-xs text-slate-500 mt-0.5">{shift.roster.length} officers on roster</p>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 group-hover:text-accent transition-colors">
                      {starting === shift.id ? (
                        <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span className="text-sm font-medium">Begin</span>
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* === OFFICER JOIN === */}
        <section>
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-3">Officer Check-In</div>
          <div className="rounded-2xl border border-border bg-surface-raised p-5">
            <p className="text-sm text-slate-400 mb-3">Enter the 6-letter code displayed on the briefing screen.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = new FormData(e.currentTarget).get("code") as string;
                if (code.trim()) window.location.href = `/join/${code.trim().toUpperCase()}`;
              }}
              className="flex gap-2"
            >
              <input
                name="code"
                placeholder="ABC123"
                className="flex-1 px-4 py-3 rounded-xl bg-surface border border-border text-white placeholder-slate-700 uppercase tracking-[0.25em] text-center font-mono text-xl focus:outline-none focus:border-accent/50 transition-colors"
                maxLength={6}
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-accent hover:bg-blue-500 text-white font-semibold transition-colors cursor-pointer shrink-0"
              >
                Join
              </button>
            </form>
          </div>
        </section>

        {/* === RECENT RECORDS === */}
        {recent.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Recent Records</div>
              <Link href="/history" className="text-[11px] text-slate-600 hover:text-slate-400 transition-colors">View all</Link>
            </div>
            <div className="space-y-1">
              {recent.map((b) => (
                <Link
                  key={b.id}
                  href={`/record/${b.id}`}
                  className="flex items-center justify-between px-4 py-3 rounded-xl hover:bg-surface-raised transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 text-green-500/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <div>
                      <div className="text-sm font-medium group-hover:text-white transition-colors">{b.shift.name}</div>
                      <div className="text-xs text-slate-600">{b.date} &middot; {b._count.attendances} officers</div>
                    </div>
                  </div>
                  <svg className="w-4 h-4 text-slate-700 group-hover:text-slate-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
