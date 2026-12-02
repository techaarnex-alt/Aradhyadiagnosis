import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_LAB_PROFILE } from '../../constants';
import { patientName, date } from '../../utils/helpers';
import { planReportPages, splitReportPage } from '../../utils/reportPagination';
import { getResultFlag } from '../../utils/referenceRange';
import { DoctorSignature, LetterheadLogo } from '../common/Icons';
import './ReportDocument.css';

export default function ReportDocument({
  report,
  patient,
  labProfile = {},
  withoutLetterhead = false,
  pdfExport = false,
}) {
  const stackRef = useRef(null);
  const initial = useMemo(() => planReportPages(report || {}), [report, withoutLetterhead, pdfExport]);
  const [layout, setLayout] = useState(null);
  const measured = layout?.initial === initial ? layout : null;
  const pages = measured?.pages || initial;

  useEffect(() => {
    let mounted = true;
    document.fonts?.ready.then(() => { if (mounted) setLayout(null); });
    const reflow = () => setLayout(null);
    window.addEventListener('resize', reflow);
    return () => { mounted = false; window.removeEventListener('resize', reflow); };
  }, [initial]);

  // Measure each A4 page and move rows to the next page when they overflow.
  useLayoutEffect(() => {
    if (!stackRef.current || measured?.ready) return;
    const sheets = Array.from(stackRef.current.querySelectorAll('.ar-report-page'));
    const overflowingPages = sheets.flatMap((sheet, index) => {
      const table = sheet.querySelector('.ar-report-table');
      const end = sheet.querySelector('.ar-end');
      const signature = sheet.querySelector('.ar-sign');
      const footerTop = Math.min(
        signature?.getBoundingClientRect().top ?? Infinity,
        end?.getBoundingClientRect().top ?? Infinity
      );
      return table && table.getBoundingClientRect().bottom > footerTop - 4 ? [index] : [];
    });
    if (!overflowingPages.length) {
      setLayout({ initial, pages, ready: true });
      return;
    }
    const next = overflowingPages.reduceRight((plan, index) => splitReportPage(plan, index), pages);
    if (next === pages) {
      setLayout({ initial, pages, ready: true, overflow: true });
      return;
    }
    const frame = requestAnimationFrame(() => setLayout({ initial, pages: next }));
    return () => cancelAnimationFrame(frame);
  }, [initial, measured, pages]);

  if (!report || !patient) return null;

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
      ref={stackRef}
      data-pagination-state={measured?.overflow ? 'overflow' : measured?.ready ? 'ready' : 'measuring'}
      className={`report-stack ${withoutLetterhead ? 'without-letterhead' : ''} ${pdfExport ? 'pdf-export' : ''}`}
    >
      {pages.map((chunk, index) => {
        const last = index === pages.length - 1;
        const continued = index > 0 && pages[index - 1].sectionIndex === chunk.sectionIndex;
        const heading = chunk.title + (continued ? ' (Continued)' : '');
        return (
          <article key={index} className="ar-report-page">
            <div className="ar-report-watermark" aria-hidden="true" />
            <div className="ar-report-inner">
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
              <table className="ar-report-table">
                <thead>
                  <tr>
                    <th>Test Description</th>
                    <th>
                      <span className="report-observed">
                        <span className="report-observed-value">Observe Value</span>
                      </span>
                    </th>
                    <th>Units</th>
                    <th>Biological Reference Range</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="ar-department-row">
                    <td colSpan="4">
                      <div className="ar-department">{String(heading).toUpperCase()}</div>
                    </td>
                  </tr>
                  {chunk.rows.map(({ row: test, key, continuation }) => {
                    const flag = continuation ? '' : (test.resultFlag ?? getResultFlag(test.value, test.range, test.alertable, patient.gender));
                    const observed = test.resultDisplay ?? test.value;
                    const narrative = test.testType === 'document' || test.inputType === 'multiline' ||
                      test.resultConfig?.control === 'document' || String(observed ?? '').length > 200;
                    return (
                      <React.Fragment key={key}>
                        <tr
                          data-report-item-id={continuation ? undefined : test.reportItemId}
                          className={flag ? 'out-of-range' : ''}
                        >
                          <td>
                            <b className="test-name report-test-name">
                              {(test.name || 'Investigation').toUpperCase()}{continuation ? ' (Continued)' : ''}
                            </b>
                          </td>
                          <td>
                            <span className="report-observed">
                              {flag && <span className="report-observed-flag">{flag}</span>}
                              {!narrative && <b className="report-observed-value">{observed || (continuation ? '' : '—')}</b>}
                            </span>
                          </td>
                          <td>{continuation ? '' : test.unit}</td>
                          <td>{continuation ? '' : test.range}</td>
                        </tr>
                        {((narrative && observed) || test.remark) && (
                          <tr className="report-narrative-row">
                            <td colSpan="4">
                              {narrative && observed && <div>{observed}</div>}
                              {test.remark && <small className="report-row-remark">{test.remark}</small>}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
              {last && <div className="ar-end">End of Report</div>}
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
              Page {index + 1} of {pages.length}
            </div>
          </article>
        );
      })}
    </div>
  );
}
