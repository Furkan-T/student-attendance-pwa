# Student Attendance PWA

A mobile-first **Progressive Web App** for tracking student attendance at a boarding school dormitory. It handles three distinct attendance types — study hall, prayer times, and school roll call — and provides student records management, historical filtering, and report export.

Built with React 19, TypeScript, and Cloud Firestore. The interface is in Turkish, as the app is used by a Turkish institution.

<!-- SCREENSHOTS — remove this comment and uncomment the block below once the
     three PNG files exist in docs/screenshots/. Recommended: portrait phone
     captures, roughly 390x844, under ~300 KB each.

<p align="center">
  <img src="docs/screenshots/dashboard.png" width="200" alt="Dashboard" />
  <img src="docs/screenshots/attendance.png" width="200" alt="Attendance entry" />
  <img src="docs/screenshots/students.png" width="200" alt="Student records" />
</p>
-->

## Features

- **Attendance tracking** — Three session types (study hall, prayer, school) with four states: present, late, absent, and excused
- **Smart filtering** — Student lists are filtered automatically by study group or school, so only relevant students appear
- **Student management** — Turkish national ID (TC Kimlik No) checksum validation, phone number normalization, and duplicate detection
- **History view** — Filter past records by date and session type; delete individually or in bulk
- **Recoverable deletes** — Records are archived rather than destroyed and can be restored via an undo action
- **CSV export** — Excel-compatible report with summary statistics
- **Offline support** — Firestore persistent cache keeps the app usable without a connection and syncs once it returns
- **Installable** — Runs standalone from the home screen like a native app

## Tech Stack

| Layer | Technology |
|-------|------------|
| UI | React 19, TypeScript |
| Build | Vite 7 |
| Styling | Tailwind CSS 3 |
| Database | Cloud Firestore (real-time) |
| Auth | Firebase Authentication |
| PWA | vite-plugin-pwa (Workbox) |

## Architecture

There is no backend service. The client talks to Firestore directly, so the two things that keep it coherent are **where subscriptions live** and **what the security rules allow**. All real-time listeners are opened once in `App.tsx` and flow downward as props; no screen opens its own subscription.

```mermaid
flowchart TB
    subgraph Client["React PWA"]
        GATE["App.tsx — auth gate"]
        SUBS["onSnapshot listeners<br/>students · attendance"]
        MEMO["useMemo — derived stats<br/>filters archived records"]
        PAGES["Dashboard · Attendance · Students<br/>History · Settings"]
        CACHE[("IndexedDB<br/>persistent cache")]
    end

    subgraph Firebase
        AUTH["Firebase Auth"]
        RULES{{"firestore.rules<br/>UID allowlist"}}
        FS[("Cloud Firestore")]
    end

    GATE --> AUTH
    GATE --> SUBS
    SUBS --> MEMO
    MEMO -->|props| PAGES
    SUBS <-->|realtime| FS
    PAGES -->|"writeBatch · updateDoc"| FS
    FS <--> CACHE
    RULES -.->|"gates every read and write"| FS
```

### Design decisions worth noting

| Decision | Rationale |
|---|---|
| **All listeners in `App.tsx`, never in pages** | Five screens read the same two collections. Per-screen subscriptions would mean duplicate reads and screens disagreeing about state mid-update. One subscription set means every screen renders from the same snapshot, and derived stats are computed once in `useMemo`. |
| **One `writeBatch` per attendance save** | The first version issued a read plus a write per student, so a 30-student session cost 60 round trips and could half-fail, leaving a session partly recorded. Now a single query loads existing records and one batch commits every change — 2 round trips, and it either fully applies or not at all. |
| **Soft delete instead of `deleteDoc`** | Deletions here are bulk and irreversible: one mistap on "delete all" could erase a full day of attendance for every student. Writes set an `isDeleted` flag and listeners filter it out, so deletion is visually identical but recoverable through an undo action. |
| **UID allowlist in security rules** | Rules originally read `allow read, write: if request.auth != null`. Because the Firebase API key ships in the client bundle and the email/password provider is enabled, anyone could have registered an account and gained full access to minors' national ID and guardian phone numbers. Access is now restricted to explicit administrator UIDs. |
| **Firestore persistent cache** | Attendance is taken in a dormitory where connectivity is unreliable, and a session half-entered is worse than one not started. The cache keeps reads and writes working offline and syncs on reconnect. |

## Getting Started

```bash
npm install
```

Replace the configuration in `src/firebase.ts` with your own Firebase project credentials, then:

```bash
npm run dev
```

## Scripts

```bash
npm run dev      # Start the development server
npm run build    # Production build
npm run lint     # Run ESLint
npm run preview  # Preview the production build
```

Publish Firestore security rules with:

```bash
firebase deploy --only firestore:rules
```

## Data Model

```
students/                     attendance/
  name                          studentId
  school, grade, schoolNumber   studentName
  tcNo                          type      (ETUT | NAMAZ | OKUL)
  parentName, parentPhone       subType   (session name)
  etut                          status    (VAR | GEC | YOK | IZINLI)
  isActive                      date
  isDeleted                     isDeleted
```

## Screens

| Screen | Purpose |
|--------|---------|
| Dashboard | Total and active student counts, plus who was absent or late in the day's most recent session |
| Attendance | Fast attendance entry filtered by date, session type, and group |
| Students | Create, edit, and search records; quick WhatsApp link to a parent |
| History | Browse and delete past records by date and session type |
| Settings | CSV export, account details, sign out |

## Security

Firestore rules restrict all reads and writes to an explicit allowlist of administrator UIDs. The app has no public sign-up flow — accounts are provisioned manually through the Firebase console.

Note that the Firebase web configuration in `src/firebase.ts` is intentionally public; Firebase web API keys identify a project rather than authenticate it, so access control is enforced entirely through security rules.

---

Developed by **Furkan Tekiroğlu**
