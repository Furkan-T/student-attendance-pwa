# Student Attendance PWA

A mobile-first **Progressive Web App** for tracking student attendance at a boarding school dormitory. It handles three distinct attendance types — study hall, prayer times, and school roll call — and provides student records management, historical filtering, and report export.

Built with React 19, TypeScript, and Cloud Firestore. The interface is in Turkish, as the app is used by a Turkish institution.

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

## Architecture Notes

- **Single source of real-time data** — All Firestore `onSnapshot` listeners live in `App.tsx` and flow down as props, so every screen renders from one consistent snapshot instead of opening competing subscriptions.
- **Atomic batched writes** — Saving attendance uses one query plus a single `writeBatch` rather than a request per student. A 30-student session costs 2 round trips instead of 60.
- **Soft deletes** — Deletions set an `isDeleted` flag, making destructive actions reversible and protecting against accidental data loss.
- **Versioned security rules** — Firestore access is restricted in `firestore.rules`, which is committed alongside the code rather than managed only through the console.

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
