export const STORAGE_KEY = 'aradhya-diagnostic-workflow-v1';
export const CATALOGUE_VERSION = 3;

export const SAMPLE_TYPES = [
  'Blood',
  'Body Fluid',
  'Bone Marrow',
  'Cytology',
  'Other Specimens',
  'Pus / Discharge',
  'Semen',
  'Skin / Hair / Nail',
  'Sputum',
  'Stool',
  'Swab',
  'Tissue / Biopsy',
  'Urine',
];

export const DEFAULT_USER = {
  id: 'aradhya-admin',
  name: 'Administrator',
  username: 'admin',
  email: 'aradhyadiagnostic@gmail.com',
  role: 'administrator',
  laboratory: {
    _id: 'aradhya-diagnostic',
    name: 'Aradhya Diagnostic',
    code: 'AD',
    address:
      'Khasra No. 1441, Near Sheetla Mata Mandir, Opp. Vinayak Hospital, Bijnaur, Lucknow – 226002',
    phones: ['+91-9621204754', '+91-9140091585'],
    email: 'aradhyadiagnostic@gmail.com',
    medicalCertificate: 'RMEE2227214',
    authorisedSignatory: 'Dr. Priyanshi, MBBS, MD (Pathology)',
    registrationDetails: 'Valid through 13 November 2030',
    services:
      'Pathology, Haematology, Biochemistry, Microbiology, Sample Collection Centre',
    timezone: 'Asia/Kolkata',
    isActive: true,
  },
};

export const DEFAULT_DOCTORS = [];
export const TESTS = [];
export const TEST_GROUPS = [];

export const GROUP_CATEGORIES = {
  cbc: 'Haematology',
  diabetes: 'Biochemistry',
  lft: 'Biochemistry',
  rft: 'Biochemistry',
  lipid: 'Biochemistry',
  thyroid: 'Hormones',
  coagulation: 'Haematology',
  urine: 'Clinical Pathology',
  stool: 'Clinical Pathology',
  iron: 'Biochemistry',
  dengue: 'Serology',
  widal: 'Serology',
};

export const DEFAULT_LAB_PROFILE = {
  name: 'Aradhya Diagnostic',
  tagline: 'Pathology & Diagnostic Centre',
  address:
    'Khasra No. 1441, Near Sheetla Mata Mandir, Opp. Vinayak Hospital, Bijnaur, Lucknow – 226002',
  phones: ['+91-9621204754', '+91-9140091585'],
  email: 'aradhyadiagnostic@gmail.com',
  certificateNumber: 'RMEE2227214',
  registrationAuthority: 'Valid through 13 November 2030',
  services:
    'Pathology, Haematology, Biochemistry, Microbiology, Sample Collection Centre',
  signatory: {
    name: 'Dr. Priyanshi',
    degrees: 'M.B.B.S., MD (PATH)',
    designation: 'Pathologist',
  },
  authorisedSignatory: 'Dr. Priyanshi, MBBS, MD (Pathology)',
  technicians: [
    {
      name: 'Indresh Yadav',
      qualification: 'DMLT, X RAY (TECH)',
      registration: 'Reg- UPSMF/-4779',
    },
    {
      name: 'Miss Saumya Mishra',
      qualification: 'D.M.C.T',
      registration: 'Reg-UPSMF/-16642',
    },
  ],
};

// Frontend-only sign-in (no backend needed). The password can be changed from
// Settings and is then kept in this browser's localStorage.
export const LOCAL_AUTH = {
  username: 'admin',
  email: 'aradhyadiagnostic@gmail.com',
  defaultPassword: 'Aradhya@2026',
  passwordKey: 'aradhya-diagnostic-password',
  modeKey: 'aradhya-diagnostic-auth-mode',
};
