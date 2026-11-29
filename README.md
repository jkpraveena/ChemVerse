# ChemVerse — Bilingual Samacheer Kalvi Class 11 & 12 Chemistry Platform

ChemVerse is a bilingual (**English / தமிழ்**) Higher Secondary Chemistry teaching and learning platform aligned with the **Tamil Nadu State Board (Samacheer Kalvi)** Class 11 & Class 12 syllabus.

## Core Modules

1. **AtomLab** — Full 118-element IUPAC periodic table, search/block/state filters, Bohr shell visualizer, Aufbau + NIST ground-state exceptions, Hund's rule orbital boxes, quantum numbers, and periodic trend charts.
2. **MoleculeX** — Interactive Three.js 3D molecular viewer with 2D SVG fallback, VSEPR geometry, hybridization, lone pairs, dipole polarity, bond angles, and PubChem CID references.
3. **ReactionVerse** — Exact `BigInt` matrix chemical & ionic equation balancer verifying atom and charge conservation, oxidation state solver, reaction classification, and TN syllabus organic/inorganic reaction pathways.
4. **ChemLab 360** — Interactive virtual labs led by Acid–Base Titration (burette/flask visualization, phenolphthalein/methyl orange/litmus indicators, exact charge-balance pH curve, equivalence point detector, and digital lab notebook), plus pH & Buffers, Chemical Equilibrium, Kinetics, Electrochemistry, and Solutions.
5. **ChemGraph** — Interactive Plotly scientific graphs for Rate Laws, Arrhenius Plot, Gibbs Free Energy vs Temperature, $Q$ vs $K$ Thermodynamics, Raoult's Law, and Nernst Electrochemistry.
6. **ChemQuest** — Class 11 & 12 question bank (MCQ, numerical, assertion-reason, short & long answer) with timed quiz mode, server-protected answer keys, and server-side grading.
7. **Teacher Studio, Student Classroom & Admin Console** — Classrooms with join codes, assignment creation, student submissions, teacher grading & feedback, printable exam worksheets, and bilingual translation/AI review queues.
8. **ChemMentor AI** — Optional server-side Gemini explanation assistant (`POST /api/ai/mentor`). Core scientific calculations never rely on AI; every AI explanation is clearly labeled for teacher review.

## Architecture

- **`src/chemistry-core/`**: Pure TypeScript scientific computation engine (no UI dependencies, no AI calls), unit-tested with Vitest.
- **`server.ts` & `server/`**: Express server with `vite.middlewares` in development, `scrypt` password hashing, HMAC-SHA256 Bearer sessions, RBAC enforcement (`student`, `teacher`, `admin`), server-side quiz/assignment grading, and persistent JSON store (`data/chemverse-db.json`).
- **`supabase/`**: PostgreSQL schema migration (`supabase/migrations/001_initial_schema.sql`) with Row-Level Security (RLS) policies and seed script (`supabase/seed.sql`).

## Local Setup & Commands

```bash
npm install
npm run dev       # Starts Express + Vite dev server on http://localhost:3000
npm test          # Runs Vitest unit tests for chemistry-core
npm run lint      # Runs TypeScript type checking (tsc --noEmit)
npm run build     # Builds production client bundle into dist/
npm start         # Runs Express server in production mode
```

## Environment Variables (`.env`)

- `GEMINI_API_KEY` *(optional)*: Enables the server-side ChemMentor AI assistant. Without it, all other modules and simulations operate completely offline.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` *(optional locally, recommended for Vercel)*: Connects ChemVerse to Supabase PostgreSQL for persistent classroom/quiz/lab storage across serverless deployments.
- `SESSION_SECRET` *(recommended in production)*: Signing secret for server-issued Bearer session tokens (32+ characters).

## Deploying to Vercel + Supabase (GitHub Auto-Deploy)

The repo includes `vercel.json`, `api/index.ts`, and `supabase/migrations/002_vercel_app_persistence.sql` so pushing to GitHub deploys both the Vite frontend and `/api/*` serverless backend automatically:

1. In Supabase **SQL Editor**, run:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_vercel_app_persistence.sql`
   - `supabase/seed.sql`
2. Import your GitHub repo in **Vercel** (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. Add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, and optionally `GEMINI_API_KEY` in Vercel **Environment Variables** and deploy.

## Pre-Seeded Demo Accounts

Use **Quick Demo Roles** inside the Sign In modal to test each role immediately:
- **Teacher**: Mrs. Kavitha R. (`kavitha.chemistry@chemverse.edu.in`) — classes `CHEM12A` & `CHEM11B`
- **Class 12 Student**: Ananya S. (`ananya.12a@chemverse.edu.in`)
- **Class 11 Student**: Arjun K. (`arjun.11b@chemverse.edu.in`)
- **Admin**: Curriculum Admin (`admin@chemverse.edu.in`)
