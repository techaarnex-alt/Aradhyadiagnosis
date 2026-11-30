import React from 'react';
import {
  TEST_GROUPS as FALLBACK_TEST_GROUPS,
  DEFAULT_LAB_PROFILE,
} from '../../constants';
import {
  testKey,
  categoryForTest,
  patientName,
  date,
  isOutsideReferenceRange,
  sortTestsByCatalogueOrder,
} from '../../utils/helpers';
import { DoctorSignature, LetterheadLogo } from '../common/Icons';
import './ReportDocument.css';

export default function ReportDocument({
  report,
  patient,
  testGroups = FALLBACK_TEST_GROUPS,
  labProfile = {},
  withoutLetterhead = false,
  pdfExport = false,
}) {
  if (!report || !patient) return null;

  const rawRows = report.tests || [];
  const groupsList =
    Array.isArray(testGroups) && testGroups.length
      ? testGroups
      : FALLBACK_TEST_GROUPS;

  // Preserve custom saved sequence if present; otherwise default to Catalogue order
  const effectiveRows = report.hasCustomItemOrder
    ? [...rawRows].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
    : report.status !== 'Final'
    ? sortTestsByCatalogueOrder(rawRows, groupsList)
    : rawRows;

  const PAGE_SIZE = 10;
  const chunks = [];

  const getProfileForTest = (test) => {
    const cat = String(test.category || '').trim();
    if (cat && cat.toLowerCase() !== 'general') {
      return cat;
    }
    const matchedGroup = groupsList.find((g) =>
      (g.catalogTests || g.tests || []).some((t) => {
        const tName = typeof t === 'string' ? t : t?.name || t?.investigation || '';
        if (testKey(tName) === testKey(test.name)) return true;
        if (t?.parameters && Array.isArray(t.parameters)) {
          return t.parameters.some((p) => testKey(p.name) === testKey(test.name));
        }
        return false;
      })
    );
    if (matchedGroup) {
      return matchedGroup.name;
    }
    const fallbackCategory = categoryForTest(test.name, groupsList);
    if (fallbackCategory && fallbackCategory.toLowerCase() !== 'general') {
      return fallbackCategory;
    }
    return 'Clinical Pathology';
  };

  // Group consecutive rows sharing the same department so the saved row sequence is strictly preserved
  const consecutiveSections = [];
  effectiveRows.forEach((test) => {
    const dept = getProfileForTest(test);
    const lastSection = consecutiveSections[consecutiveSections.length - 1];
    if (lastSection && lastSection.department === dept) {
      lastSection.tests.push(test);
    } else {
      consecutiveSections.push({
        department: dept,
        tests: [test],
      });
    }
  });

  consecutiveSections.forEach((section) => {
    const { department, tests } = section;
    if (!tests.length) return;

    for (let i = 0; i < tests.length; i += PAGE_SIZE) {
      chunks.push({
        rows: tests.slice(i, i + PAGE_SIZE),
        department: i > 0 ? `${department} (Continued)` : department,
        isProfileEnd: i + PAGE_SIZE >= tests.length,
      });
    }
  });

  if (!chunks.length) {
    chunks.push({
      rows: [],
      department: 'Clinical Pathology',
      isProfileEnd: true,
    });
  }

  const labPhones =
    labProfile.phones && labProfile.phones.length
      ? labProfile.phones.join(', ')
      : DEFAULT_LAB_PROFILE.phones.join(', ');
  const labEmail = labProfile.email || DEFAULT_LAB_PROFILE.email;
  const labAddress = labProfile.address || DEFAULT_LAB_PROFILE.address;
  const labRegNo =
    labProfile.certificateNumber || DEFAULT_LAB_PROFILE.certificateNumber;
  const signatory = labProfile.signatory || DEFAULT_LAB_PROFILE.signatory;
  const pathologistName =
    signatory.name ||
    String(
      labProfile.authorisedSignatory || DEFAULT_LAB_PROFILE.authorisedSignatory
    ).split(',')[0];
  const pathologistDegrees =
    signatory.degrees || DEFAULT_LAB_PROFILE.signatory.degrees;
  const technicians =
    Array.isArray(labProfile.technicians) && labProfile.technicians.length
      ? labProfile.technicians
      : DEFAULT_LAB_PROFILE.technicians;

  // Aradhya header: address split across "street" and "locality" lines
  const addressParts = String(labAddress).split(',');
  const addressLine1 = addressParts.slice(0, 2).join(',').trim();
  const addressLine2 = addressParts.slice(2).join(',').trim();

  const ageUnitShort = {
    years: 'Yrs',
    year: 'Yrs',
    months: 'Mths',
    month: 'Mths',
    days: 'Days',
    day: 'Days',
  };
  const ageLabel = `${patient.age ?? '—'} ${
    ageUnitShort[String(patient.ageUnit || 'Years').toLowerCase()] ||
    patient.ageUnit ||
    'Yrs'
  }`;

  return (
    <div
      className={`report-stack ${
        withoutLetterhead ? 'without-letterhead' : ''
      } ${pdfExport ? 'pdf-export' : ''}`}
    >
      {chunks.map((chunk, index) => {
        const first = index === 0;
        const last = index === chunks.length - 1;
        return (
          <article
            key={index}
            className={`ar-report-page ${
              first ? 'first-page' : 'continuation-page'
            }`}
          >
            <div className="ar-report-watermark" aria-hidden="true" />
            <div className="ar-report-inner">
              {first ? (
                <>
                  <header className="ar-letterhead">
                    <div className="ar-reg">Reg. No. {labRegNo}</div>
                    <div className="ar-logo-box">
                      <LetterheadLogo />
                      <h1>
                        <span>ARADHYA</span> DIAGNOSTIC
                      </h1>
                    </div>
                    <div className="ar-address">
                      <b>⌖ {addressLine1}</b>
                      <br />
                      {addressLine2}
                      <br />☎ {labPhones}
                      <br />✉ {labEmail}
                    </div>
                  </header>
                  <section className="ar-patient-box">
                    <div>
                      <p>
                        <strong>Patient ID</strong>: {patient.id || '—'}
                      </p>
                      <p>
                        <strong>Patient Name</strong>:{' '}
                        {patientName(patient) || '—'}
                      </p>
                      <p>
                        <strong>Referred By</strong>:{' '}
                        {patient.reference || 'Self'}
                      </p>
                      <p>
                        <strong>Collected By</strong>: Self
                      </p>
                    </div>
                    <div>
                      <p>
                        <strong>Date of Collection</strong>:{' '}
                        {report.collectedOn || report.createdOn || date()}
                      </p>
                      <p>
                        <strong>Age / Gender</strong>: {ageLabel} &nbsp; /
                        &nbsp;{String(patient.gender || '—').toUpperCase()}
                      </p>
                      <p>
                        <strong>Date of Printed</strong>:{' '}
                        {report.reportedOn || date()}
                      </p>
                    </div>
                  </section>
                </>
              ) : (
                <div className="ar-continuation-title">
                  <b>
                    {patientName(patient)} · {patient.id}
                  </b>
                  <span>Report continued</span>
                </div>
              )}
              <table className="ar-report-table">
                <thead>
                  <tr>
                    <th>Test Description</th>
                    <th>Observe Value</th>
                    <th>Units</th>
                    <th>Biological Reference Range</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="ar-department-row">
                    <td colSpan="4">
                      <div className="ar-department">
                        {String(chunk.department).toUpperCase()}
                      </div>
                    </td>
                  </tr>
                  {chunk.rows.map((test) => {
                    const isOutOfRange = isOutsideReferenceRange(test);
                    return (
                      <tr
                        key={test.name}
                        className={isOutOfRange ? 'out-of-range' : ''}
                      >
                        <td>
                          <b className="test-name">
                            {test.name.toUpperCase()}
                          </b>
                          <br />
                          <span className="ar-method">
                            Method / As per laboratory protocol
                          </span>
                        </td>
                        <td>
                          <b>{test.value || '—'}</b>
                        </td>
                        <td>{test.unit}</td>
                        <td>{test.range}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {(chunk.isProfileEnd || last) && (
                <div className="ar-end">End of Report</div>
              )}
            </div>
            <footer className="ar-sign">
              <div className="ar-tech">
                <div
                  className="technician-signature-space"
                  aria-label="Space for lab technician signature"
                />
                <b>Laboratory Technicians</b>
                <br />
                {technicians.map((tech) => (
                  <React.Fragment key={tech.name}>
                    <strong>{tech.name}</strong>
                    <br />
                    {tech.qualification}
                    <br />
                    {tech.registration}
                    <br />
                  </React.Fragment>
                ))}
                <span className="sub">
                  Collected Sample Received
                  <br />
                  Sample Processed and Reported at Aradhya Diagnostic
                </span>
              </div>
              <div className="ar-path">
                <DoctorSignature />
                <b>Pathologist</b>
                <br />
                <span className="doctor-title">{pathologistName}</span>
                <br />
                {pathologistDegrees}
                <div className="ar-verification">
                  Computer-generated report · Authorised signatory
                </div>
              </div>
            </footer>
            <div className="ar-page-number">
              Page {index + 1} of {chunks.length}
            </div>
          </article>
        );
      })}
    </div>
  );
}
