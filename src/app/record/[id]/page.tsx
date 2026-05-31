"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";

interface Officer { id: string; name: string; badgeNumber: string; }

interface Briefing {
  id: string;
  date: string;
  status: string;
  passdownText: string;
  startedAt: string | null;
  lockedAt: string | null;
  shift: { name: string };
  bulletin: { title: string; body: string; category: string } | null;
  attendances: { officerId: string; status: string; checkedInAt: string | null; officer: Officer }[];
  assignments: { officerId: string; assignment: string }[];
  attestations: { officerId: string; acknowledged: boolean; acknowledgedAt: string | null }[];
}

export default function RecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [briefing, setBriefing] = useState<Briefing | null>(null);

  useEffect(() => {
    fetch(`/api/briefings/${id}`).then((r) => r.json()).then(setBriefing);
  }, [id]);

  if (!briefing) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const assignmentMap = new Map(briefing.assignments.map((a) => [a.officerId, a.assignment]));
  const attestationMap = new Map(briefing.attestations.map((a) => [a.officerId, { acknowledged: a.acknowledged, acknowledgedAt: a.acknowledgedAt }]));

  const present = briefing.attendances.filter((a) => a.status === "present");
  const late = briefing.attendances.filter((a) => a.status === "late");
  const absent = briefing.attendances.filter((a) => a.status === "absent");
  const attested = briefing.attestations.filter((a) => a.acknowledged).length;
  const locked = briefing.lockedAt ? new Date(briefing.lockedAt) : null;

  return (
    <div className="min-h-screen bg-white text-black print:bg-white">
      {/* Screen-only toolbar */}
      <div className="print:hidden bg-slate-950 text-white border-b border-slate-800 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-sm text-slate-400 hover:text-white">&larr; Home</Link>
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="px-4 py-2 text-sm rounded-lg bg-white text-black font-semibold hover:bg-slate-200 transition-colors cursor-pointer">
              Print / Save PDF
            </button>
            <a href={`/api/briefings/${id}/export?format=csv`} className="px-4 py-2 text-sm rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors">
              Export CSV
            </a>
          </div>
        </div>
      </div>

      {/* Document */}
      <div className="max-w-3xl mx-auto px-8 py-10 print:px-0 print:py-6">
        {/* Header */}
        <div className="border-b-2 border-black pb-4 mb-6">
          <h1 className="text-2xl font-bold">Roll Call Record</h1>
          <div className="grid grid-cols-2 gap-x-8 gap-y-1 mt-3 text-sm">
            <div><span className="text-gray-500">Shift:</span> <strong>{briefing.shift.name}</strong></div>
            <div><span className="text-gray-500">Date:</span> <strong>{briefing.date}</strong></div>
            <div><span className="text-gray-500">Roll Call Started:</span> <strong>{briefing.startedAt ? new Date(briefing.startedAt).toLocaleTimeString() : "—"}</strong></div>
            <div><span className="text-gray-500">Record Locked:</span> <strong>{locked ? locked.toLocaleString() : "—"}</strong></div>
          </div>
        </div>

        {/* Attendance summary */}
        <div className="mb-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">Attendance Summary</h2>
          <div className="flex gap-8 text-center">
            <div><div className="text-3xl font-bold">{present.length}</div><div className="text-xs text-gray-500 uppercase">Present</div></div>
            <div><div className="text-3xl font-bold text-yellow-600">{late.length}</div><div className="text-xs text-gray-500 uppercase">Late</div></div>
            <div><div className="text-3xl font-bold text-gray-400">{absent.length}</div><div className="text-xs text-gray-500 uppercase">Absent</div></div>
            <div className="border-l border-gray-300 pl-8"><div className="text-3xl font-bold">{attested}<span className="text-gray-400 text-lg">/{briefing.attendances.length}</span></div><div className="text-xs text-gray-500 uppercase">Training Confirmed</div></div>
          </div>
        </div>

        {/* Roster table */}
        <div className="mb-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">Personnel Detail</h2>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b-2 border-gray-300">
                <th className="text-left py-2 pr-3 font-semibold">Name</th>
                <th className="text-left py-2 pr-3 font-semibold">Badge</th>
                <th className="text-left py-2 pr-3 font-semibold">Status</th>
                <th className="text-left py-2 pr-3 font-semibold">Assignment</th>
                <th className="text-left py-2 pr-3 font-semibold">Training</th>
                <th className="text-left py-2 font-semibold">Check-in Time</th>
              </tr>
            </thead>
            <tbody>
              {briefing.attendances.map((att, i) => {
                const attest = attestationMap.get(att.officerId);
                return (
                  <tr key={att.officerId} className={i % 2 === 0 ? "bg-gray-50 print:bg-gray-50" : ""}>
                    <td className="py-2 pr-3 font-medium">{att.officer.name}</td>
                    <td className="py-2 pr-3 font-mono text-gray-600">{att.officer.badgeNumber}</td>
                    <td className="py-2 pr-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                        att.status === "present" ? "bg-green-100 text-green-800" :
                        att.status === "late" ? "bg-yellow-100 text-yellow-800" :
                        "bg-gray-100 text-gray-500"
                      }`}>{att.status.toUpperCase()}</span>
                    </td>
                    <td className="py-2 pr-3 text-gray-700">{assignmentMap.get(att.officerId) || "—"}</td>
                    <td className="py-2 pr-3">{attest?.acknowledged ? <span className="text-green-700 font-medium">Yes</span> : <span className="text-gray-400">No</span>}</td>
                    <td className="py-2 text-gray-500 text-xs">{att.checkedInAt ? new Date(att.checkedInAt).toLocaleTimeString() : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pass-down */}
        {briefing.passdownText && (
          <div className="mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-2">Pass-Down Notes</h2>
            <div className="p-3 bg-gray-50 rounded border border-gray-200 text-sm whitespace-pre-wrap leading-relaxed">
              {briefing.passdownText}
            </div>
          </div>
        )}

        {/* Training bulletin */}
        {briefing.bulletin && (
          <div className="mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-2">
              Training Bulletin — {briefing.bulletin.category || "General"}
            </h2>
            <div className="p-3 bg-gray-50 rounded border border-gray-200">
              <h3 className="font-semibold mb-1">{briefing.bulletin.title}</h3>
              <p className="text-sm whitespace-pre-wrap leading-relaxed text-gray-700">{briefing.bulletin.body}</p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="border-t-2 border-gray-300 pt-4 mt-8 text-xs text-gray-400 flex justify-between">
          <div>Generated by Roll Call</div>
          <div>Record ID: {briefing.id}</div>
        </div>
      </div>
    </div>
  );
}
