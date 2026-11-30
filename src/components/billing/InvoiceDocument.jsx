import React from 'react';
import { patientName } from '../../utils/helpers';
import { DEFAULT_LAB_PROFILE } from '../../constants';
import { DoctorSignature } from '../common/Icons';
import './InvoiceDocument.css';

export default function InvoiceDocument({
  report,
  patient,
  labProfile = {},
}) {
  if (!report) return null;

  const rawTests = report.tests || [];
  
  // Authoritative line items:
  // 1. If report has bookedServices, use them (1 line item per booked service or panel)
  // 2. Else if report has invoice.itemSnapshots, use them
  // 3. Else fallback to report.tests with explicit test rates
  const lineItems = Array.isArray(report.bookedServices) && report.bookedServices.length > 0
    ? report.bookedServices.map((s) => ({
        name: s.name,
        rate: Number(s.rateSnapshot != null ? s.rateSnapshot : (s.name?.toLowerCase() === 'hemoglobin' ? 500 : 0)),
        testType: s.testType,
      }))
    : (Array.isArray(report.invoice?.itemSnapshots) && report.invoice.itemSnapshots.length > 0
        ? report.invoice.itemSnapshots.map((s) => ({
            name: s.testName,
            rate: Number(s.rate != null ? s.rate : (s.testName?.toLowerCase() === 'hemoglobin' ? 500 : 0)),
            testType: s.testType,
          }))
        : rawTests.map((t) => ({
            name: t.name,
            rate: Number(t.rate != null ? t.rate : t.rateSnapshot != null ? t.rateSnapshot : (t.name?.toLowerCase() === 'hemoglobin' ? 500 : 0)),
            testType: t.testType,
          }))
      );

  const computedSubtotal = lineItems.reduce((sum, item) => sum + Number(item.rate || 0), 0);
  const fee = computedSubtotal > 0 ? computedSubtotal : Number(report.fee || 0);
  const discount = Number(report.discount || 0);
  const paid = Number(report.paid || 0);
  const netFee = Math.max(0, fee - discount);
  const due = Math.max(0, netFee - paid);
  const invoiceNo = `AD/INV/${String(report.number || '')
    .replace(/\D/g, '')
    .padStart(4, '0')}`;
  const labPhones =
    labProfile.phones && labProfile.phones.length
      ? labProfile.phones.join(', ')
      : DEFAULT_LAB_PROFILE.phones.join(', ');
  const labEmail = labProfile.email || DEFAULT_LAB_PROFILE.email;
  const labAddress = labProfile.address || DEFAULT_LAB_PROFILE.address;
  const labName = String(
    labProfile.name || DEFAULT_LAB_PROFILE.name
  ).toUpperCase();

  const PAGE_SIZE = 10;
  const chunks = [];
  if (lineItems.length <= PAGE_SIZE) {
    chunks.push(lineItems);
  } else {
    for (let i = 0; i < lineItems.length; i += PAGE_SIZE) {
      chunks.push(lineItems.slice(i, i + PAGE_SIZE));
    }
  }
  if (!chunks.length) chunks.push([]);

  return (
    <div className="invoice-stack">
      {chunks.map((chunk, index) => {
        const isLast = index === chunks.length - 1;
        return (
          <article
            key={index}
            className={`invoice-document ${
              index === 0 ? 'first-page' : 'continuation-page'
            }`}
          >
            <div className="invoice-watermark" aria-hidden="true" />
            <header className="invoice-header">
              <div className="invoice-mark">
                <img
                  src={`${import.meta.env.BASE_URL}aradhya-logo.jpeg`}
                  alt={labName}
                  className="invoice-logo-img"
                />
              </div>
              <div>
                <h2>{labName}</h2>
                <p>{labAddress}</p>
                <p>
                  ☎ {labPhones} &nbsp; | &nbsp; {labEmail}
                </p>
              </div>
              <div className="invoice-title">
                <b>TAX INVOICE</b>
                <span>Invoice no. {invoiceNo}</span>
                <span>
                  Date: {report.createdOn}
                  {chunks.length > 1
                    ? ` · Page ${index + 1} of ${chunks.length}`
                    : ''}
                </span>
              </div>
            </header>
            <section className="invoice-info">
              <div>
                <p>
                  <strong>Patient name</strong>:{' '}
                  {patientName(patient) || '—'}
                </p>
                <p>
                  <strong>Patient ID</strong>:{' '}
                  {patient?.id || report.patientId}
                </p>
                <p>
                  <strong>Age / Gender</strong>: {patient?.age || '—'}{' '}
                  {patient?.ageUnit || 'Years'} / {patient?.gender || '—'}
                </p>
              </div>
              <div>
                <p>
                  <strong>Report no.</strong>: {report.number}
                </p>
                <p>
                  <strong>Referred by</strong>: {patient?.reference || 'Self'}
                </p>
                <p>
                  <strong>Payment mode</strong>:{' '}
                  {report.paymentMethod || 'Cash'}
                </p>
                <p>
                  <strong>Payment status</strong>:{' '}
                  <span className={`invoice-status ${due ? 'due' : 'paid'}`}>
                    {due ? 'PART PAYMENT / DUE' : 'PAID IN FULL'}
                  </span>
                </p>
              </div>
            </section>
            <div className="invoice-content-body">
              <table className="invoice-table">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Laboratory service / investigation</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {chunk.map((item, itemIdx) => {
                    const globalIdx = index * PAGE_SIZE + itemIdx;
                    return (
                      <tr key={`${item.name}-${globalIdx}`}>
                        <td>{globalIdx + 1}</td>
                        <td>
                          <b>{item.name}</b>
                          <br />
                          <small>
                            {item.testType === 'panel'
                              ? 'Laboratory Panel'
                              : 'Laboratory Investigation'}
                          </small>
                        </td>
                        <td>₹{Number(item.rate || 0).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {isLast && (
              <div className="invoice-bottom-section">
                <section className="invoice-summary">
                  <p>
                    <span>Subtotal</span>
                    <b>₹{fee.toFixed(2)}</b>
                  </p>
                  <p>
                    <span>Discount</span>
                    <b>₹{discount.toFixed(2)}</b>
                  </p>
                  <p className="grand">
                    <span>Grand total</span>
                    <span>₹{netFee.toFixed(2)}</span>
                  </p>
                  <p>
                    <span>Received</span>
                    <b>₹{paid.toFixed(2)}</b>
                  </p>
                  <p>
                    <span>Balance due</span>
                    <b>₹{due.toFixed(2)}</b>
                  </p>
                </section>
                <footer className="invoice-foot">
                  <div>
                    <b>
                      Thank you for choosing Aradhya Diagnostic.
                    </b>
                    <br />
                    This is a computer-generated invoice and does not require a
                    physical stamp.
                    <br />
                    Services once rendered are subject to laboratory terms and
                    conditions.
                  </div>
                  <div className="invoice-sign">
                    <DoctorSignature />
                    <b>Authorised Signatory</b>
                  </div>
                </footer>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
