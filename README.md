# CareTrack — Quarantine & Treatment Management

A working **fictional, browser-only demonstration** of coordinated nursing, doctor and administrative care. Not a clinical product or production authentication system. No external services, API keys or paid accounts are required.

## Technology and setup
React 19, TypeScript, TanStack Start/Router, Vite, Tailwind CSS v4, shadcn/Radix UI, Lucide, Recharts, React Context and versioned LocalStorage (`caretrack-v1`). TanStack Router is retained as the platform's router instead of installing React Router. Date utilities use the native internationalization API for Asia/Kolkata calendar days.

```sh
bun install
bun run dev
bun run test -- --maxWorkers=2
```

## Demo accounts
| Role | Email | Password | Name |
|---|---|---|---|
| Nurse | nurse@caretrack.demo | Demo123! | Sarah Wilson |
| Doctor | doctor@caretrack.demo | Demo123! | Dr. James Carter |
| Administrator | admin@caretrack.demo | Demo123! | Alex Morgan |

Quick demo buttons sign in immediately. The top-right selector switches demo roles without losing shared patient data. Refresh preserves the current role and saved records. Sign out returns to `/login`.

## Working screens
- Nurse: dashboard, search/filter/sort/paginated patient queues, measurements, corrections, temperature history and charts.
- Doctor: daily consultation queues, emergency overrides, supplementary notes, clinical history, eligibility, approval/revocation, deceased outcomes and analytics.
- Administrator: dashboard, all patient records, admission forms, 74-bed ward grid, discharge completion, deceased administrative closure, analytics, immutable activity log and reset.
- Shared: event notifications with read status and destinations, account/profile screen.
- CSV export downloads the currently filtered patient list.

All role URLs are handled through TanStack's typed catch-all route and a shared workspace. Unknown pages get a friendly in-workspace message. Unauthorized role URLs return to the user's own dashboard. Action handlers separately enforce role permissions; this is demonstration permission enforcement, not a server security boundary.

## Clinical and operational assumptions
- Capacity: exactly 74 beds, split into wards A (20), B (20), C (20), D (14).
- Fever threshold: 38°C. Range: 25–45°C inclusive, with extra confirmation below 35°C or above 40°C. **These are fictional prototype assumptions, not validated guidance.**
- Eligibility derives from daily records: at least three consecutive completed facility-local calendar days below 38°C, never before admission. Missing days interrupt the streak. The unfinished current day never counts; a current-day fever invalidates eligibility immediately.
- Routine temperature and consultation records are unique per patient/local day. Corrections preserve originals and require a reason and confirmation. Corrections after consultation notify the doctor.
- Emergency consultations require a reason and confirmation and do not complete the nurse's measurement.
- Approval keeps the bed occupied. Administration revalidates approval and eligibility before discharge; only administrative completion releases a bed.
- Doctor-confirmed death counts immediately in outcomes, but beds stay occupied until administrative closure. Historical records never return to active care and cannot be deleted.
- Mortality/recovery use recovered plus confirmed deceased outcomes only. No completed outcomes means N/A. Benchmarks are 15% mortality and 85% recovery; equality is not a warning.
- Changes, refresh and a 30-second timer reconcile date-sensitive eligibility and notifications. The dataset is seeded relative to the current local day **on first use or reset**; it is not silently reset as days pass.
- Historical completion charts use the patients admitted and receiving care on that calendar day. Admission/outcome days are included; daily sampling is only a proxy for continuous fever-free status.

## Exact starting dataset
74 occupied beds; 24 unmeasured patients, 30 ready for consultation, 15 consulted/not eligible, 3 consulted/eligible pending approval, 2 already approved. 16 historical recovered and 4 historical deceased patients. Total admissions 94; outcomes 20; recovery 80%; mortality 20%.

## Five-minute evaluator walkthrough
1. Quick-login as Nurse. Search PT-0001 and record **37.2°C**.
2. Switch to Doctor. PT-0001 is now in the ready queue. Complete consultation with observations or assessment.
3. Open `/doctor/patients/PT-0003`. Review the three completed fever-free days and approve discharge with confirmation.
4. Switch to Administrator. Open the bell to see the discharge notification.
5. Open Discharges, find PT-0003 and complete discharge with confirmation.
6. Open Bed Management. Occupied beds are **73**, available beds **1**. Bed **B-003** is available.
7. Click B-003 and admit a fictional patient. Occupancy returns to **74**. The next unique ID is PT-0095.
8. Switch to Nurse and search the new patient. Their measurement is pending.
9. Refresh to verify persistence. Administrator → My Profile → Reset Demo Data restores the original demonstration after confirmation.

## Testing and deployment
`src/features/caretrack/engine.test.ts` covers concrete rules, exact seeded scenarios, role restrictions, duplicates, emergency override, fever-day arithmetic, approval invalidation, capacity, admissions, outcomes and serialization. Browser verification exercises the evaluator flow and desktop/tablet/mobile views.

Publish from Lovable's **Publish** control. This TanStack Start application uses the platform's managed runtime; no backend setup is needed. Other hosts need a TanStack Start-compatible deployment adapter, not a plain Vite static-site upload.

## Limitations
Data is scoped to the current browser/origin, and roles are deliberately simulated. Same-origin tabs share updates, but there is no cross-device sync or concurrent-user conflict resolution. Clearing browser data removes the demo. Do not enter real patient information. A production system needs authenticated server-side permissions, a durable database, privacy/compliance review, clinical validation, and concurrency-safe audit storage. The pure model/engine and store are separated so a persistent repository can replace browser storage later.
