# Aradhya Diagnostic — Frontend

Aradhya Diagnostic laboratory suite, built on the Cell Cited Pathology frontend
(same file structure, components, context and API workflow). Names, branding,
lab profile, login page, report format and invoice format are Aradhya's.

## Run
```
npm install
npm run dev      # http://localhost:5173  (proxies /api to http://localhost:5000)
npm run build
```

## Backend
Sign-in works on the frontend alone: username `admin`, password `Aradhya@2026` (changeable in Settings, stored in the browser). Other data calls go through the `/api/v1` backend (same contract as Cell Cited) when one is running.
Create the administrator in that backend with:
- username: `admin`
- email: `aradhyadiagnostic@gmail.com`
- password: your existing Aradhya admin password

and a laboratory record: Aradhya Diagnostic, Reg. No. RMEE2227214,
Dr. Priyanshi (MBBS, MD Pathology), Khasra No. 1441, Near Sheetla Mata Mandir,
Opp. Vinayak Hospital, Bijnaur, Lucknow – 226002,
+91-9621204754, +91-9140091585. Optional `technicians` array on the laboratory
(name, qualification, registration) overrides the technicians printed on reports.

## Assets (public/)
`aradhya-logo.jpeg`, `doctor-signature.png`
