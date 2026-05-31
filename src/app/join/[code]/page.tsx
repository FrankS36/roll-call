"use client";

import { useEffect, useState, useCallback, use } from "react";

interface Officer {
  id: string;
  name: string;
  badgeNumber: string;
}

interface Attendance {
  officerId: string;
  status: string;
  officer: Officer;
}

interface Attestation {
  officerId: string;
  acknowledged: boolean;
}

interface Briefing {
  id: string;
  date: string;
  status: string;
  shift: { name: string };
  bulletin: { title: string; body: string; category: string } | null;
  attendances: Attendance[];
  attestations: Attestation[];
}

export default function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [error, setError] = useState("");
  const [selectedOfficer, setSelectedOfficer] = useState<string | null>(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [attested, setAttested] = useState(false);
  const [checking, setChecking] = useState(false);
  const [attesting, setAttesting] = useState(false);

  const fetchBriefing = useCallback(async () => {
    const res = await fetch(`/api/briefings/by-code?code=${code}`);
    if (!res.ok) { setError("Invalid code"); return; }
    const data = await res.json();
    setBriefing(data);
    if (selectedOfficer) {
      const att = data.attendances.find((a: Attendance) => a.officerId === selectedOfficer);
      if (att?.status === "present") setCheckedIn(true);
      const attest = data.attestations.find((a: Attestation) => a.officerId === selectedOfficer);
      if (attest?.acknowledged) setAttested(true);
    }
  }, [code, selectedOfficer]);

  useEffect(() => {
    fetchBriefing();
    const interval = setInterval(fetchBriefing, 5000);
    return () => clearInterval(interval);
  }, [fetchBriefing]);

  async function checkIn() {
    if (!briefing || !selectedOfficer || checking) return;
    setChecking(true);
    await fetch(`/api/briefings/${briefing.id}/attendance`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ officerId: selectedOfficer, status: "present" }),
    });
    setCheckedIn(true);
    setChecking(false);
    fetchBriefing();
  }

  async function acknowledge() {
    if (!briefing || !selectedOfficer || attesting) return;
    setAttesting(true);
    await fetch(`/api/briefings/${briefing.id}/attestation`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ officerId: selectedOfficer }),
    });
    setAttested(true);
    setAttesting(false);
    fetchBriefing();
  }

  // Error
  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="text-center max-w-xs">
          <div className="w-16 h-16 rounded-full bg-red-500/10 border-2 border-red-500/20 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">&#10005;</span>
          </div>
          <h2 className="text-lg font-bold mb-1">Invalid Code</h2>
          <p className="text-sm text-slate-400 mb-4">Check the code on the briefing screen and try again.</p>
          <a href="/" className="text-sm text-blue-400 hover:text-blue-300">Go back</a>
        </div>
      </div>
    );
  }

  // Loading
  if (!briefing) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Locked
  if (briefing.status === "locked") {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="text-center max-w-xs">
          <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          </div>
          <h2 className="text-lg font-bold mb-1">Briefing Ended</h2>
          <p className="text-sm text-slate-500">{briefing.shift.name} &mdash; {briefing.date}</p>
        </div>
      </div>
    );
  }

  // Step 1: Pick your name
  if (!selectedOfficer) {
    return (
      <div className="min-h-screen bg-slate-950 p-4 safe-area-inset">
        <div className="max-w-sm mx-auto pt-12 pb-8">
          <div className="text-center mb-8">
            <div className="text-xs text-slate-600 uppercase tracking-wider mb-1">{briefing.date}</div>
            <h1 className="text-xl font-bold">{briefing.shift.name}</h1>
          </div>
          <div className="space-y-1.5">
            {briefing.attendances.map((att) => {
              const already = att.status === "present";
              return (
                <button
                  key={att.officerId}
                  onClick={() => {
                    setSelectedOfficer(att.officerId);
                    if (att.status === "present") setCheckedIn(true);
                    const attest = briefing.attestations.find((a) => a.officerId === att.officerId);
                    if (attest?.acknowledged) setAttested(true);
                  }}
                  className={`w-full text-left p-4 rounded-xl transition-colors cursor-pointer ${
                    already
                      ? "bg-green-950/30 border border-green-800/30"
                      : "bg-slate-900 border border-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{att.officer.name}</div>
                      <div className="text-xs text-slate-500">#{att.officer.badgeNumber}</div>
                    </div>
                    {already && <span className="text-xs text-green-500">checked in</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const officer = briefing.attendances.find((a) => a.officerId === selectedOfficer)?.officer;
  const allDone = checkedIn && (attested || !briefing.bulletin);

  // Step 2: Check in + training
  return (
    <div className="min-h-screen bg-slate-950 p-4 safe-area-inset">
      <div className="max-w-sm mx-auto pt-8 pb-8">
        {/* Identity bar */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="text-xs text-slate-600 uppercase tracking-wider">{briefing.shift.name}</div>
            <div className="font-semibold">{officer?.name}</div>
          </div>
          <button
            onClick={() => { setSelectedOfficer(null); setCheckedIn(false); setAttested(false); }}
            className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
          >
            Switch
          </button>
        </div>

        <div className="space-y-4">
          {/* Check in */}
          {!checkedIn ? (
            <button
              onClick={checkIn}
              disabled={checking}
              className="w-full py-6 rounded-2xl bg-green-600 hover:bg-green-500 active:bg-green-700 text-xl font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {checking ? "Checking in..." : "I'm Here"}
            </button>
          ) : (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-green-950/30 border border-green-800/30">
              <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              </div>
              <div>
                <div className="font-semibold text-green-400">Checked In</div>
                <div className="text-xs text-slate-500">Your sergeant can see you</div>
              </div>
            </div>
          )}

          {/* Training */}
          {briefing.bulletin && briefing.bulletin.title && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden">
              <div className="p-5">
                {briefing.bulletin.category && (
                  <div className="text-[10px] text-blue-400/60 uppercase tracking-wider mb-1">{briefing.bulletin.category}</div>
                )}
                <h3 className="text-lg font-semibold mb-3">{briefing.bulletin.title}</h3>
                <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {briefing.bulletin.body}
                </div>
              </div>
              <div className="border-t border-slate-800 p-4">
                {attested ? (
                  <div className="flex items-center gap-2 justify-center text-blue-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    <span className="font-semibold text-sm">Acknowledged</span>
                  </div>
                ) : (
                  <button
                    onClick={acknowledge}
                    disabled={attesting}
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {attesting ? "Submitting..." : "I Acknowledge This Training"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Done state */}
          {allDone && (
            <div className="text-center pt-4">
              <p className="text-sm text-slate-500">You&apos;re all set. You can close this page.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
