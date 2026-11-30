import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { patientName } from '../../utils/helpers';
import ReportList from '../reports/ReportList';
import ResultForm from './ResultForm';
import './ResultEntry.css';

export default function ResultEntry() {
  const { data, finalise } = useApp();
  const [search, setSearch] = useState('');
  const [selectedReportId, setSelectedReportId] = useState(null);

  const patientsById = new Map(data.patients.map((patient) => [patient.id, patient]));
  const pendingReports = data.reports
    .filter((report) => report.status === 'Draft' || report.status === 'Pending')
    .map((report) => {
      const patient = patientsById.get(report.patientId) || report.patientSnapshot;
      return { report, patient, name: patientName(patient) };
    });
  const selected = pendingReports.find(({ report }) => report.id === selectedReportId);
  const query = search.trim().toLowerCase();
  const visibleReports = pendingReports.filter(({ report, patient, name }) =>
    [name, report.number, patient?.patientNumber || report.patientId, patient?.mobile]
      .some((value) => String(value ?? '').toLowerCase().includes(query))
  );

  return (
    <div className="page-container result-entry-container">
      <header className="page-head">
        <div>
          <span className="eyebrow">RESULT ENTRY</span>
        </div>
      </header>

      {selected ? (
        <>
          <button type="button" className="result-entry-back" onClick={() => setSelectedReportId(null)}>
            Back to pending results
          </button>
          <ResultForm
            key={selected.report.id}
            report={selected.report}
            patient={selected.patient}
            onFinalise={finalise}
          />
        </>
      ) : (
        <section className="panel result-queue">
          <div className="result-queue-header">
            <h2>Pending results ({pendingReports.length})</h2>
            <label>
              Search pending results
              <input
                type="search"
                placeholder="Patient name, ID, mobile or report number"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>
          <ReportList
            reports={visibleReports.map(({ report }) => report)}
            patients={data.patients}
            onResults={(report) => setSelectedReportId(report.id)}
            emptyMessage={pendingReports.length ? 'No pending reports match your search.' : 'No reports waiting for results.'}
          />
        </section>
      )}
    </div>
  );
}
