import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
      const signature = sheet.querySelector('.ar-sign');
      if (!table) return [];
      const pageStyle = getComputedStyle(sheet);
      const pageBottom = sheet.getBoundingClientRect().bottom
        - parseFloat(pageStyle.paddingBottom) - parseFloat(pageStyle.borderBottomWidth);
      const footerTop = signature?.getClientRects().length ? signature.getBoundingClientRect().top : pageBottom;
      const tableBottom = table.getBoundingClientRect().bottom;
      const limit = Math.min(footerTop, pageBottom) - 4;
      if (tableBottom <= limit) return [];

      const results = Array.from(table.querySelectorAll('[data-result-row]'));
      const firstOverflow = results.findIndex((row, rowIndex) => {
        const nextRow = results[rowIndex + 1];
        const bottom = nextRow ? nextRow.getBoundingClientRect().top : tableBottom;
        return bottom > limit;
      });
      return [{ index, fittingRows: firstOverflow < 0 ? results.length - 1 : firstOverflow }];
    });
    if (!overflowingPages.length) {
      setLayout({ initial, pages, ready: true });
      return;
    }
    const next = overflowingPages.reduceRight((plan, { index, fittingRows }) => splitReportPage(plan, index, fittingRows), pages);
    if (next === pages) {
      setLayout({ initial, pages, ready: true, overflow: true });
      return;
    }
    const frame = requestAnimationFrame(() => setLayout({ initial, pages: next }));
    return () => cancelAnimationFrame(frame);
  }, [initial, measured, pages]);

  if (!report || !patient) return null;

  const labPhones = import.meta.env.VITE_REPORT_HEADER_PHONES?.trim() ||
    (Array.isArray(labProfile?.phones) ? labProfile.phones.join(', ') : '');
  const labEmail = labProfile?.email || '';
  const labAddress = import.meta.env.VITE_REPORT_HEADER_ADDRESS?.trim() || labProfile?.address || '';
  const labRegNo = String(labProfile?.certificateNumber || labProfile?.medicalCertificate || '').trim();
  const labNameWords = String(labProfile?.name || 'Diagnostic Laboratory').trim().toUpperCase().split(/\s+/);
  const signatory = labProfile?.signatory || {};
  const pathologistName =
    signatory.name ||
    String(labProfile?.authorisedSignatory || '').split(',')[0];
  const pathologistDegrees = signatory.degrees || '';
  const technicians = Array.isArray(labProfile?.technicians) ? labProfile.technicians : [];

  const addressParts = String(labAddress).split(',').map((part) => part.trim()).filter(Boolean);
  const addressLine1 = addressParts.slice(0, Math.max(1, addressParts.length - 1)).join(', ');
  const addressLine2 = addressParts.length > 1 ? addressParts.at(-1) : '';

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
        const lastInPanel = pages[index + 1]?.sectionIndex !== chunk.sectionIndex;
        const continued = index > 0 && pages[index - 1].sectionIndex === chunk.sectionIndex;
        const heading = chunk.title + (continued ? ' (Continued)' : '');
        return (
          <article key={index} className="ar-report-page">
            <div className="ar-report-watermark" aria-hidden="true" />
            <div className="ar-report-inner">
              <header className="ar-letterhead">
                <div className="ar-letterhead-crest">
                  {labRegNo && <div className="ar-reg">Reg.No {labRegNo}</div>}
                  <LetterheadLogo labName={labProfile?.name} />
                </div>
                <h1 className="ar-letterhead-name">
                  {labNameWords.map((word, wordIndex) => (
                    <React.Fragment key={wordIndex}>
                      {wordIndex > 0 && ' '}
                      <span><strong>{word.charAt(0)}</strong>{word.slice(1)}</span>
                    </React.Fragment>
                  ))}
                </h1>
                <address className="ar-address">
                  {addressLine1 && <div><span aria-hidden="true">&#x2316; </span>{addressLine1}</div>}
                  {addressLine2 && <div>{addressLine2}</div>}
                  {labPhones && <div><span>Phone: </span>{labPhones}</div>}
                  {labEmail && <div><span className="ar-letterhead-mail" aria-hidden="true">&#x2709; </span>{labEmail}</div>}
                </address>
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
                          data-result-row=""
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
            </div>
            <footer className="ar-sign">
              {lastInPanel && <div className="ar-end">End of Report</div>}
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
                {/* <div>Collected Sample Received</div> */}
                <div>Sample Processed and Reported at {labProfile?.name || 'Aradhya Diagnostic'}</div>
              </div>
              <div className="ar-path">
                <DoctorSignature signatoryName={pathologistName || 'Authorised Signatory'} />
                <b>Pathologist</b>
                <br />
                {pathologistName && <strong className="doctor-title">{pathologistName}</strong>}
                {pathologistName && pathologistDegrees && <br />}
                {pathologistDegrees}
                {/* <div className="ar-verification">
                  Computer-generated report · Authorised signatory
                </div> */}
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
