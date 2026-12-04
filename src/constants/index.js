// Pure frontend UI helpers only — all laboratory, user, catalogue, and domain data comes from backend APIs.

export const EMPTY_LAB_PROFILE = {
  id: '',
  code: '',
  name: '',
  tagline: '',
  address: '',
  phones: [],
  email: '',
  certificateNumber: '',
  medicalCertificate: '',
  registrationDetails: '',
  registrationAuthority: '',
  authorisedSignatory: '',
  services: [],
  signatory: {
    name: '',
    degrees: '',
    designation: '',
  },
  technicians: [],
  letterheadAssetUrl: '',
  watermarkAssetUrl: '',
};
