# Roll Call — Product Requirements (MVP / Prototype)

## One-line definition
A tool that lets a patrol sergeant run shift roll call in under 10 minutes and automatically produces a timestamped, attested record of who was present, what they were briefed on, and what training they received.

## The core insight (don't lose this while building)
The sergeant *experiences* a faster morning. The agency *buys* the defensible record. The training nugget is what makes that record more than an attendance sheet. **The output of a roll call — the locked record — is the actual product.** Build record-keeping as a first-class feature, not an afterthought.

## Primary user
Patrol sergeant (or shift supervisor) running roll call for a squad of ~5–25 officers, standing up, half-distracted, ~10 minutes, possibly on a wall-mounted display or a tablet.

## Secondary users
- **Officers** — check in and attest to the training point from their own phones.
- **Admin / command** (later, not MVP) — pulls compliance reports.

---

## MVP scope (build exactly this, nothing more)

### 1. Roster & shift setup
- A shift has a date, a name (e.g. "A-Shift Days"), and an assigned roster of officers.
- Roster persists between days; sergeant edits rather than rebuilds.
- Each officer: name, badge/ID number, default assignment (beat/unit).

### 2. The prep screen (auto-builds before roll call)
- Today's briefing opens ~80% pre-filled: roster loaded, assignments carried from yesterday, pass-down carried forward from the prior shift's notes.
- Sergeant can edit assignments inline and add today's pass-down notes.
- **One** training point is attached to the briefing. For MVP this is a short text bulletin (title + body, ~2 min read) with a tag for a mandated training category (e.g. "Use of Force," "De-escalation," "Pursuit Policy"). Free-text category is fine for v1.

### 3. The live-run screen (the thing to prototype FIRST)
- Single screen, big touch targets, glanceable.
- Roster shown as a board. Each officer is one of: Present / Late / Absent — togglable in one tap by the sergeant, OR self-checked by the officer (see #4).
- Assignments visible inline next to each name.
- Pass-down notes visible.
- The training bulletin visible, with a clear count of who has attested.
- A single **"End Roll Call"** action that locks the record.

### 4. Officer self check-in + attestation (phone)
- Officer opens a simple view (link / code for the shift — no heavy auth for MVP).
- Marks themselves present.
- Reads the training bulletin, taps **"I acknowledge"** to attest.
- Their status and attestation flow to the sergeant's live board in real time (or near-real-time).

### 5. The locked record (the deliverable)
- On "End Roll Call," the briefing freezes into an immutable record containing: shift name + date, timestamp, who was Present/Late/Absent, assignments, pass-down text, the training bulletin text + category, and per-officer attestation (yes/no + timestamp).
- Record is viewable later and **exportable** (PDF and/or CSV) as a clean compliance document.

### 6. History
- List of past locked records, filterable by date. That's it for MVP.

---

## Explicitly OUT of scope for MVP (do NOT build)
- Jail / corrections muster variant (different content + buyer — separate decision, not now).
- A full training library / LMS / quizzes / video. One text bulletin only.
- AI-generated training content. (Hook for later, not v1.)
- Role/permission hierarchies beyond "sergeant" and "officer."
- SSO, CJIS-grade security architecture, audit logging beyond the record itself. (Real later; not for a prototype.)
- Multi-agency / org management, billing, admin dashboards.
- Native mobile apps. Build responsive web; phone view must work well in a browser.

---

## Non-functional requirements (these are make-or-break)
- **Fast.** Live screen loads and responds in seconds, every time. A stutter sends the sergeant back to the whiteboard.
- **Offline-tolerant.** Roll call rooms have bad wifi. The live run should not break if the connection drops mid-roll-call; sync when it returns.
- **Glanceable.** Live screen readable across a room on a wall display. Large type, high contrast, minimal chrome.
- **Low-friction entry.** No login dance to start a roll call. Officer check-in via shift link/code, not account creation.
- **Doesn't feel like surveillance.** Default framing is "today's briefing," not "tardiness tracker." Self-check-in is the default path. What officers see about each other is minimal.

---

## Suggested data model (starting point, adjust freely)
- **Officer**: id, name, badge_number, default_assignment
- **Shift**: id, name, default_roster (list of officer ids)
- **Briefing**: id, shift_id, date, status (draft | live | locked), passdown_text, assignments (officer_id → assignment), created_at, locked_at
- **TrainingBulletin**: id, briefing_id, title, body, category
- **Attendance**: briefing_id, officer_id, status (present | late | absent), checked_in_at
- **Attestation**: briefing_id, officer_id, bulletin_id, acknowledged (bool), acknowledged_at

## Suggested build order
1. Live-run screen with a hardcoded roster (prove the core experience first).
2. Lock → record → export.
3. Officer phone check-in + attestation feeding the board.
4. Prep screen with carry-forward of roster / assignments / pass-down.
5. History list.

## Success criteria for the prototype
- A sergeant can run a full roll call for a 10-person squad in under 10 minutes on first use, with no training.
- Ending roll call produces a clean, exportable record that a non-technical person (a city attorney, an auditor) would accept as proof of "who was here and what they were briefed on."
- It works when the wifi drops.

## Tech notes (suggestions, not requirements)
- Responsive web app. Phone + tablet + large display from one codebase.
- Local-first / offline-capable state for the live run, syncing to a backend.
- Keep auth minimal for the prototype; shift access via link or short code.