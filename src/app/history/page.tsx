"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Briefing {
  id: string;
  date: string;
  status: string;
  lockedAt: string | null;
  accessCode: string;
  shift: { name: string };
  bulletin: { title: string; category: string } | null;
  _count: { attendances: number };
}

export default function HistoryPage() {
  const [briefings, setBriefings] = useState<Briefing[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/briefings")
      .then((r) => r.json())
      .then((data) => {
        setBriefings(data);
        setLoading(false);
      });
  }, []);

  const locked = briefings.filter((b) => b.status === "locked");
  const filtered = filter
    ? locked.filter((b) => b.date.includes(filter))
    : locked;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-slate-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800 bg-slate-900 px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold">Roll Call History</h1>
          <Link
            href="/"
            className="px-4 py-2 text-sm rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            Home
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <div>
          <input
            type="date"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
          />
          {filter && (
            <button
              onClick={() => setFilter("")}
              className="ml-2 text-sm text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Clear filter
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <p className="text-slate-500">No records found.</p>
        ) : (
          <div className="space-y-2">
            {filtered.map((b) => (
              <Link
                key={b.id}
                href={`/record/${b.id}`}
                className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-blue-500 transition-colors"
              >
                <div>
                  <div className="font-semibold">{b.shift.name}</div>
                  <div className="text-sm text-slate-400">{b.date}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-400">
                    {b._count.attendances} officers
                  </div>
                  <div className="text-xs text-slate-500">
                    {b.lockedAt
                      ? new Date(b.lockedAt).toLocaleTimeString()
                      : ""}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
