"use client";

import { useEffect, useState, useCallback, useRef, useMemo, use } from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import { encodeTraining } from "@/lib/training-codec";

interface Officer { id: string; name: string; badgeNumber: string; defaultAssignment: string; }
interface Attendance { id: string; officerId: string; status: string; checkedInAt: string | null; officer: Officer; }
interface Assignment { id: string; officerId: string; assignment: string; officer: Officer; }
interface Attestation { id: string; officerId: string; acknowledged: boolean; acknowledgedAt: string | null; officer: Officer; }
interface Bulletin { id: string; title: string; body: string; category: string; }
interface Briefing {
  id: string; date: string; status: string; passdownText: string; accessCode: string;
  createdAt: string; startedAt: string | null; lockedAt: string | null;
  shift: { id: string; name: string };
  bulletin: Bulletin | null;
  attendances: Attendance[]; assignments: Assignment[]; attestations: Attestation[];
}

const STATUS_CYCLE = ["absent", "present", "late"] as const;

export default function BriefingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [confirmLock, setConfirmLock] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<string | null>(null);
  const [assignmentDraft, setAssignmentDraft] = useState("");
  const [editingPassdown, setEditingPassdown] = useState(false);
  const [passdownDraft, setPassdownDraft] = useState("");
  const [editingBulletin, setEditingBulletin] = useState(false);
  const [bulletinDraft, setBulletinDraft] = useState({ title: "", body: "", category: "" });
  const [elapsed, setElapsed] = useState("");
  const [showManualTime, setShowManualTime] = useState(false);
  const [manualTime, setManualTime] = useState("");
  const [lockError, setLockError] = useState("");
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const assignmentInputRef = useRef<HTMLInputElement>(null);

  const fetchBriefing = useCallback(async () => {
    const res = await fetch(`/api/briefings/${id}`);
    if (res.ok) setBriefing(await res.json());
  }, [id]);

  useEffect(() => { fetchBriefing(); const i = setInterval(fetchBriefing, 3000); return () => clearInterval(i); }, [fetchBriefing]);

  useEffect(() => {
    if (!briefing?.startedAt) { setElapsed(""); return; }
    const start = new Date(briefing.startedAt).getTime();
    const tick = () => { const d = Date.now() - start; setElapsed(`${Math.floor(d/60000)}:${Math.floor((d%60000)/1000).toString().padStart(2,"0")}`); };
    tick(); const i = setInterval(tick, 1000); return () => clearInterval(i);
  }, [briefing?.startedAt]);

  useEffect(() => { if (editingAssignment && assignmentInputRef.current) assignmentInputRef.current.focus(); }, [editingAssignment]);

  async function toggleAttendance(officerId: string, currentStatus: string) {
    if (!briefing || briefing.status === "locked") return;
    const idx = STATUS_CYCLE.indexOf(currentStatus as (typeof STATUS_CYCLE)[number]);
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    setBriefing((prev) => prev ? { ...prev, attendances: prev.attendances.map((a) => a.officerId === officerId ? { ...a, status: next } : a) } : prev);
    await fetch(`/api/briefings/${id}/attendance`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ officerId, status: next }) });
  }

  async function saveAssignment(officerId: string) {
    await fetch(`/api/briefings/${id}/assignments`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ officerId, assignment: assignmentDraft }) });
    setEditingAssignment(null); fetchBriefing();
  }

  async function beginRollCall() {
    await fetch(`/api/briefings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ startedAt: new Date().toISOString() }) });
    fetchBriefing();
  }

  async function setStartTime(timeStr: string) {
    // Build full ISO from today's date + entered time
    const [h, m] = timeStr.split(":").map(Number);
    const d = new Date(); d.setHours(h, m, 0, 0);
    await fetch(`/api/briefings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ startedAt: d.toISOString() }) });
    setShowManualTime(false); setManualTime(""); fetchBriefing();
  }

  async function lockBriefing() {
    setLockError("");
    const res = await fetch(`/api/briefings/${id}/lock`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json();
      setLockError(data.error || "Cannot lock");
      return;
    }
    fetchBriefing(); setConfirmLock(false);
  }

  async function savePassdown() {
    await fetch(`/api/briefings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passdownText: passdownDraft }) });
    setEditingPassdown(false); fetchBriefing();
  }

  async function saveBulletin() {
    await fetch(`/api/briefings/${id}/bulletin`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: bulletinDraft.title, bodyText: bulletinDraft.body, category: bulletinDraft.category }) });
    setEditingBulletin(false); fetchBriefing();
  }

  const trainingUrl = useMemo(() => {
    if (!briefing?.bulletin?.title) return null;
    const encoded = encodeTraining({
      shift: briefing.shift.name,
      date: briefing.date,
      category: briefing.bulletin.category,
      title: briefing.bulletin.title,
      body: briefing.bulletin.body,
      passdown: briefing.passdownText || undefined,
      code: briefing.accessCode,
    });
    return `/t/${encodeURIComponent(encoded)}`;
  }, [briefing]);

  if (!briefing) return <div className="min-h-screen flex items-center justify-center"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  // ── LOCKED ──
  if (briefing.status === "locked") {
    const p = briefing.attendances.filter((a) => a.status === "present").length;
    const l = briefing.attendances.filter((a) => a.status === "late").length;
    const att = briefing.attestations.filter((a) => a.acknowledged).length;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-green-500/10 border-2 border-green-500/30 flex items-center justify-center mx-auto">
            <svg className="w-10 h-10 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold mb-1">Roll Call Complete</h1>
            <p className="text-slate-400">{briefing.shift.name} &mdash; {briefing.date}</p>
          </div>
          <div className="flex justify-center gap-8 text-center">
            <div><div className="text-3xl font-bold text-green-400">{p + l}</div><div className="text-[10px] text-slate-500 uppercase tracking-wider">Present</div></div>
            <div><div className="text-3xl font-bold text-slate-500">{briefing.attendances.length - p - l}</div><div className="text-[10px] text-slate-500 uppercase tracking-wider">Absent</div></div>
            <div><div className="text-3xl font-bold text-blue-400">{att}</div><div className="text-[10px] text-slate-500 uppercase tracking-wider">Trained</div></div>
          </div>
          <p className="text-xs text-slate-600">Locked {briefing.lockedAt ? new Date(briefing.lockedAt).toLocaleString() : ""}</p>
          <div className="flex gap-3 justify-center pt-2">
            <Link href={`/record/${briefing.id}`} className="px-5 py-2.5 rounded-xl bg-white text-black font-semibold hover:bg-slate-200 transition-colors">View Record</Link>
            <a href={`/api/briefings/${briefing.id}/export?format=csv`} className="px-5 py-2.5 rounded-xl bg-surface-raised hover:bg-surface-hover border border-border transition-colors">Export CSV</a>
            <Link href="/" className="px-5 py-2.5 rounded-xl bg-surface-raised hover:bg-surface-hover border border-border transition-colors">Home</Link>
          </div>
        </div>
      </div>
    );
  }

  // ── ACTIVE ──
  const assignmentMap = new Map(briefing.assignments.map((a) => [a.officerId, a.assignment]));
  const attestationMap = new Map(briefing.attestations.map((a) => [a.officerId, a.acknowledged]));
  const presentCount = briefing.attendances.filter((a) => a.status === "present").length;
  const lateCount = briefing.attendances.filter((a) => a.status === "late").length;
  const absentCount = briefing.attendances.filter((a) => a.status === "absent").length;
  const attestedCount = briefing.attestations.filter((a) => a.acknowledged).length;
  const totalOfficers = briefing.attendances.length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── TOP BAR ── */}
      <header className="bg-surface-raised border-b border-border px-4 py-2">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="text-slate-600 hover:text-white transition-colors shrink-0">&larr;</Link>
            <h1 className="text-base font-bold truncate">{briefing.shift.name}</h1>
            <span className="text-xs text-slate-600 shrink-0">{briefing.date}</span>
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-green-400 shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-green-400 pulse-dot" />Active</span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            {/* Stats */}
            <div className="hidden md:flex items-center gap-3 text-xs mr-2">
              <span className="text-green-400 font-bold">{presentCount}<span className="text-slate-600 font-normal ml-0.5">here</span></span>
              <span className="text-yellow-400 font-bold">{lateCount}<span className="text-slate-600 font-normal ml-0.5">late</span></span>
              <span className="text-slate-500">{absentCount}<span className="text-slate-600 font-normal ml-0.5">out</span></span>
              <span className="text-slate-700">|</span>
              <span className="text-blue-400 font-bold">{attestedCount}/{totalOfficers}<span className="text-slate-600 font-normal ml-0.5">trained</span></span>
            </div>
            {/* Code + share */}
            <div className="flex items-center gap-1.5">
              <div className="font-mono text-lg font-black tracking-[0.15em] text-accent">{briefing.accessCode}</div>
              <button
                onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/join/${briefing.accessCode}`); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                className="p-1.5 rounded-lg hover:bg-surface-hover cursor-pointer transition-colors" title="Copy join link"
              >
                {copied ? (
                  <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                ) : (
                  <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                )}
              </button>
              <button onClick={() => setShowQR(!showQR)} className="p-1.5 rounded-lg hover:bg-surface-hover cursor-pointer transition-colors" title="Show QR code">
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>
              </button>
            </div>
            {/* Timer / start time */}
            {briefing.startedAt ? (
              <div className="text-right">
                <div className="text-xs font-mono text-slate-400 tabular-nums">{elapsed}</div>
                <div className="text-[10px] text-slate-600">started {new Date(briefing.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
              </div>
            ) : (
              <div className="text-[10px] text-slate-600">not started</div>
            )}
            {/* Lock action */}
            {!confirmLock ? (
              <button onClick={() => { setConfirmLock(true); setLockError(""); }} className="px-3 py-1.5 text-xs rounded-lg bg-surface-raised hover:bg-surface-hover border border-border font-medium transition-colors cursor-pointer">
                Finalize &amp; Lock Record
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-amber-950/40 px-3 py-1.5 rounded-lg border border-amber-800/50">
                {lockError ? (
                  <span className="text-[11px] text-red-300">{lockError}</span>
                ) : (
                  <span className="text-[11px] text-amber-200">Permanently lock this record?</span>
                )}
                <button onClick={lockBriefing} className="px-2.5 py-1 text-[11px] rounded bg-amber-600 hover:bg-amber-500 font-semibold cursor-pointer whitespace-nowrap">Lock Record</button>
                <button onClick={() => { setConfirmLock(false); setLockError(""); }} className="px-2.5 py-1 text-[11px] rounded bg-slate-700 hover:bg-slate-600 cursor-pointer">Cancel</button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── QR Code Panel ── */}
      {showQR && (() => {
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        const joinUrl = `${origin}/join/${briefing.accessCode}`;
        const fullTrainingUrl = trainingUrl ? `${origin}${trainingUrl}` : null;
        return (
          <div className="border-b border-border bg-surface-raised px-4 py-6">
            <div className="max-w-[1400px] mx-auto flex items-center justify-center gap-10 flex-wrap">
              <div className="bg-white p-5 rounded-2xl">
                <QRCode value={joinUrl} size={200} level="L" />
              </div>
              <div className="space-y-4 max-w-sm">
                <div>
                  <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">Officers: scan to check in &amp; view training</div>
                  <div className="font-mono text-5xl font-black tracking-[0.2em] text-accent">{briefing.accessCode}</div>
                </div>
                <p className="text-sm text-slate-400">
                  Scan the QR code or enter the code at <span className="text-slate-300">{origin || "this site"}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => { navigator.clipboard.writeText(joinUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                    className="px-4 py-2 text-xs rounded-lg bg-accent hover:bg-blue-500 font-medium transition-colors cursor-pointer"
                  >
                    {copied ? "Copied!" : "Copy Join Link"}
                  </button>
                  {fullTrainingUrl && (
                    <button
                      onClick={() => { navigator.clipboard.writeText(fullTrainingUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                      className="px-4 py-2 text-xs rounded-lg bg-surface hover:bg-surface-hover border border-border font-medium transition-colors cursor-pointer"
                      title="Copies a self-contained link with the full training text — works without a server"
                    >
                      {copied ? "Copied!" : "Copy Training Permalink"}
                    </button>
                  )}
                </div>
                {fullTrainingUrl && (
                  <p className="text-[10px] text-slate-600">Training permalink contains the full bulletin text — officers can bookmark it as a permanent offline record.</p>
                )}
              </div>
              <button onClick={() => setShowQR(false)} className="self-start text-slate-600 hover:text-white cursor-pointer p-1">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          </div>
        );
      })()}

      {/* ── MAIN: Two equal panels ── */}
      <main className="flex-1 flex flex-col lg:flex-row max-w-[1400px] mx-auto w-full">

        {/* ── LEFT PANEL: Roster ── */}
        <div className="lg:w-1/2 border-b lg:border-b-0 lg:border-r border-border overflow-y-auto flex flex-col">
          {/* Header bar */}
          <div className="px-4 py-2.5 border-b border-border sticky top-0 bg-surface-raised z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Attendance</h2>
              {/* Compact stats */}
              <div className="flex items-center gap-2 text-[11px]">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /><span className="text-green-400 font-bold">{presentCount}</span></span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500" /><span className="text-yellow-400 font-bold">{lateCount}</span></span>
                <span className="text-slate-600">{absentCount} unmarked</span>
              </div>
            </div>
            {/* Start time controls */}
            <div className="flex items-center gap-2">
              {!briefing.startedAt ? (
                <>
                  <button onClick={beginRollCall} className="px-3 py-1.5 text-[11px] rounded-lg bg-green-600 hover:bg-green-500 font-semibold transition-colors cursor-pointer whitespace-nowrap">
                    Start Roll Call
                  </button>
                  {!showManualTime ? (
                    <button onClick={() => { setShowManualTime(true); setManualTime(new Date().toTimeString().slice(0,5)); }}
                      className="text-[10px] text-slate-600 hover:text-slate-400 cursor-pointer whitespace-nowrap">or enter time</button>
                  ) : (
                    <form onSubmit={(e) => { e.preventDefault(); if (manualTime) setStartTime(manualTime); }} className="flex items-center gap-1">
                      <input type="time" value={manualTime} onChange={(e) => setManualTime(e.target.value)}
                        className="text-xs px-1.5 py-1 rounded bg-surface border border-border text-white focus:outline-none focus:border-accent/50 w-24" />
                      <button type="submit" className="px-2 py-1 text-[10px] rounded bg-accent hover:bg-blue-500 cursor-pointer font-medium">Set</button>
                      <button type="button" onClick={() => setShowManualTime(false)} className="text-[10px] text-slate-600 cursor-pointer">&times;</button>
                    </form>
                  )}
                </>
              ) : (
                <>
                  {!showManualTime ? (
                    <button onClick={() => { setShowManualTime(true); setManualTime(new Date(briefing.startedAt!).toTimeString().slice(0,5)); }}
                      className="text-[10px] text-slate-600 hover:text-slate-400 cursor-pointer">
                      Started {new Date(briefing.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </button>
                  ) : (
                    <form onSubmit={(e) => { e.preventDefault(); if (manualTime) setStartTime(manualTime); }} className="flex items-center gap-1">
                      <input type="time" value={manualTime} onChange={(e) => setManualTime(e.target.value)}
                        className="text-xs px-1.5 py-1 rounded bg-surface border border-border text-white focus:outline-none focus:border-accent/50 w-24" />
                      <button type="submit" className="px-2 py-1 text-[10px] rounded bg-accent hover:bg-blue-500 cursor-pointer font-medium">Set</button>
                      <button type="button" onClick={() => setShowManualTime(false)} className="text-[10px] text-slate-600 cursor-pointer">&times;</button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Officer list */}
          <div className="flex-1 overflow-y-auto">
            {briefing.attendances.map((att) => {
              const assignment = assignmentMap.get(att.officerId) || "";
              const attested = attestationMap.get(att.officerId);
              const isEditingThis = editingAssignment === att.officerId;
              const isPresent = att.status === "present";
              const isLate = att.status === "late";

              return (
                <div
                  key={att.officerId}
                  className={`flex items-center border-b border-border-subtle transition-colors ${
                    isPresent ? "bg-green-500/8" : isLate ? "bg-yellow-500/8" : ""
                  }`}
                >
                  {/* Status toggle — left edge color band */}
                  <button
                    onClick={() => toggleAttendance(att.officerId, att.status)}
                    className={`w-16 self-stretch flex items-center justify-center cursor-pointer active:scale-90 transition-all shrink-0 select-none ${
                      isPresent
                        ? "bg-green-500/20 text-green-400"
                        : isLate
                          ? "bg-yellow-500/20 text-yellow-500"
                          : "text-slate-700 hover:bg-surface-hover"
                    }`}
                    title={`Click to cycle: ${att.status} → ${STATUS_CYCLE[(STATUS_CYCLE.indexOf(att.status as typeof STATUS_CYCLE[number]) + 1) % STATUS_CYCLE.length]}`}
                  >
                    {isPresent ? (
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    ) : isLate ? (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-slate-700" />
                    )}
                  </button>

                  {/* Officer name + assignment */}
                  <div className="flex-1 min-w-0 py-3 pl-3 pr-2">
                    <div className="flex items-baseline gap-2">
                      <span className={`font-semibold text-[15px] truncate ${isPresent ? "text-white" : isLate ? "text-yellow-100" : "text-slate-400"}`}>
                        {att.officer.name}
                      </span>
                      <span className="text-[11px] text-slate-600 font-mono shrink-0">#{att.officer.badgeNumber}</span>
                    </div>
                    {isEditingThis ? (
                      <form onSubmit={(e) => { e.preventDefault(); saveAssignment(att.officerId); }} className="mt-1">
                        <input ref={assignmentInputRef} value={assignmentDraft} onChange={(e) => setAssignmentDraft(e.target.value)}
                          className="text-xs px-2 py-1 rounded bg-surface border border-border text-white w-48 focus:outline-none focus:border-accent/50" onBlur={() => saveAssignment(att.officerId)} placeholder="Assignment..." />
                      </form>
                    ) : (
                      <button onClick={() => { setEditingAssignment(att.officerId); setAssignmentDraft(assignment); }}
                        className={`text-[12px] hover:text-slate-300 cursor-pointer mt-0.5 text-left ${assignment ? "text-slate-500" : "text-slate-700 italic"}`}>
                        {assignment || "+ assign"}
                      </button>
                    )}
                  </div>

                  {/* Training attestation */}
                  <div className="pr-4 shrink-0">
                    {attested ? (
                      <div className="w-6 h-6 rounded-full bg-blue-500/15 flex items-center justify-center" title="Training acknowledged">
                        <svg className="w-3.5 h-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full border border-slate-800" title="Training not yet acknowledged" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── RIGHT PANEL: Briefing content ── */}
        <div className="lg:w-1/2 overflow-y-auto">
          {/* Pass-down */}
          <div className="border-b border-border">
            <div className="px-5 py-3 flex items-center justify-between border-b border-border-subtle">
              <h2 className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Pass-Down Notes</h2>
              {!editingPassdown && (
                <button onClick={() => { setEditingPassdown(true); setPassdownDraft(briefing.passdownText); }}
                  className="text-[11px] text-accent hover:text-blue-400 cursor-pointer font-medium">Edit</button>
              )}
            </div>
            <div className="px-5 py-4">
              {editingPassdown ? (
                <div className="space-y-3">
                  <textarea value={passdownDraft} onChange={(e) => setPassdownDraft(e.target.value)}
                    className="w-full h-36 bg-surface border border-border rounded-xl p-3 text-sm leading-relaxed focus:outline-none focus:border-accent/50 resize-none" autoFocus
                    placeholder="BOLOs, ongoing incidents, shift notes..." />
                  <div className="flex gap-2">
                    <button onClick={savePassdown} className="px-4 py-1.5 text-xs rounded-lg bg-accent hover:bg-blue-500 cursor-pointer font-medium">Save</button>
                    <button onClick={() => setEditingPassdown(false)} className="px-4 py-1.5 text-xs rounded-lg bg-surface-raised hover:bg-surface-hover border border-border cursor-pointer">Cancel</button>
                  </div>
                </div>
              ) : briefing.passdownText ? (
                <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{briefing.passdownText}</p>
              ) : (
                <p className="text-sm text-slate-700 italic">No pass-down notes. Click Edit to add BOLOs, shift notes, or incident updates.</p>
              )}
            </div>
          </div>

          {/* Training Bulletin */}
          <div>
            <div className="px-5 py-3 flex items-center justify-between border-b border-border-subtle">
              <div className="flex items-center gap-3">
                <h2 className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Training Bulletin</h2>
                {/* Attestation progress */}
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 rounded-full bg-surface overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${totalOfficers ? (attestedCount / totalOfficers) * 100 : 0}%` }} />
                  </div>
                  <span className="text-[11px] text-slate-500 tabular-nums">{attestedCount}/{totalOfficers} acknowledged</span>
                </div>
              </div>
              {!editingBulletin && (
                <button onClick={() => { setEditingBulletin(true); setBulletinDraft({ title: briefing.bulletin?.title || "", body: briefing.bulletin?.body || "", category: briefing.bulletin?.category || "" }); }}
                  className="text-[11px] text-accent hover:text-blue-400 cursor-pointer font-medium">Edit</button>
              )}
            </div>
            <div className="px-5 py-4">
              {editingBulletin ? (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input value={bulletinDraft.category} onChange={(e) => setBulletinDraft((d) => ({ ...d, category: e.target.value }))}
                      placeholder="Category (e.g. Use of Force, De-escalation)" className="flex-1 text-xs px-3 py-2 bg-surface border border-border rounded-lg text-white focus:outline-none focus:border-accent/50" />
                  </div>
                  <input value={bulletinDraft.title} onChange={(e) => setBulletinDraft((d) => ({ ...d, title: e.target.value }))}
                    placeholder="Bulletin title" className="w-full text-sm px-3 py-2 bg-surface border border-border rounded-lg text-white font-semibold focus:outline-none focus:border-accent/50" />
                  <textarea value={bulletinDraft.body} onChange={(e) => setBulletinDraft((d) => ({ ...d, body: e.target.value }))}
                    placeholder="Training content — policy updates, procedure reminders, case studies..." className="w-full h-48 bg-surface border border-border rounded-xl p-3 text-sm leading-relaxed focus:outline-none focus:border-accent/50 resize-y" />
                  <div className="flex gap-2">
                    <button onClick={saveBulletin} className="px-4 py-1.5 text-xs rounded-lg bg-accent hover:bg-blue-500 cursor-pointer font-medium">Save</button>
                    <button onClick={() => setEditingBulletin(false)} className="px-4 py-1.5 text-xs rounded-lg bg-surface-raised hover:bg-surface-hover border border-border cursor-pointer">Cancel</button>
                  </div>
                </div>
              ) : briefing.bulletin && briefing.bulletin.title ? (
                <div>
                  {briefing.bulletin.category && (
                    <div className="text-[11px] font-semibold text-accent/70 uppercase tracking-wider mb-2">{briefing.bulletin.category}</div>
                  )}
                  <h3 className="text-lg font-bold mb-3">{briefing.bulletin.title}</h3>
                  <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{briefing.bulletin.body}</div>
                  {/* Per-officer attestation detail */}
                  <div className="mt-6 pt-4 border-t border-border-subtle">
                    <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-2">Acknowledgments</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                      {briefing.attestations.map((a) => (
                        <div key={a.officerId} className="flex items-center justify-between text-xs py-1">
                          <span className={a.acknowledged ? "text-slate-300" : "text-slate-600"}>{a.officer.name}</span>
                          {a.acknowledged ? (
                            <span className="text-blue-400 text-[10px]">{a.acknowledgedAt ? new Date(a.acknowledgedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Yes"}</span>
                          ) : (
                            <span className="text-slate-700">&mdash;</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-600 mb-1">No training bulletin attached.</p>
                  <p className="text-xs text-slate-700">Click Edit to add a policy update, procedure reminder, or training point.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
