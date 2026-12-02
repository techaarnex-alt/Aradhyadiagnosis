import React, { useState } from 'react';
import { api } from '../../../api';

export default function CalculationInputs({ reportId, rows, version, busy, preview, canResolve, onSaved }) {
  const [selection, setSelection] = useState('');
  const [context, setContext] = useState({});
  const [values, setValues] = useState({});
  const [sourceId, setSourceId] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const external = (row) => row?.formulaSnapshot?.bindings?.filter((binding) => binding.sourceType && binding.sourceType !== 'local') || [];
  if (!rows.some((row) => external(row).length)) return null;
  const row = rows.find((entry) => entry.reportItemId === selection);
  const ambiguous = (preview[selection]?.calculation || row?.calculation);
  const selectable = canResolve && ambiguous?.status === 'AMBIGUOUS_INPUT' ? ambiguous.candidates : null;
  const submit = async () => {
    setSaving(true);
    setMessage('');
    try {
      const collectedAt = new Date(context.collectedAt).toISOString();
      const updated = await api.saveCalculationInputs(reportId, {
        expectedVersion: version, reportItemId: selection, specimenContext: { ...context, collectedAt },
        ...(selectable && sourceId ? { sourceSelections: [{ variable: ambiguous.variable, reportItemId: sourceId }] } : {}),
        inputs: Object.entries(values).filter(([, value]) => value.trim()).map(([variable, value]) => ({ variable, value: Number(value) })),
      });
      onSaved(updated);
      setMessage('Collection context and measurements saved.');
    } catch (error) { setMessage(error.message); }
    finally { setSaving(false); }
  };
  return <details className="rounded border border-slate-200 p-3">
    <summary className="cursor-pointer font-semibold">Required calculation inputs and specimen details</summary>
    <div className="mt-2 grid gap-2">
      <label>Booked row <select value={selection} onChange={(event) => {
        setSelection(event.target.value);
        setContext({});
        setValues({});
        setSourceId('');
        setMessage('');
      }}>
        <option value="">Select a row</option>
        {rows.map((entry) => <option key={entry.reportItemId} value={entry.reportItemId}>{entry.name} · {entry.parentPanelName || entry.category}</option>)}
      </select></label>
      {row && <>
        <p>Record the verified specimen and method used for this observation. Enter values only for measurements actually performed.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {[['specimenId', 'Specimen ID'], ['specimenType', 'Specimen type'], ['collectedAt', 'Collection time'], ['method', 'Method / compatibility code']]
            .map(([key, label]) => <label key={key}>{label}<input type={key === 'collectedAt' ? 'datetime-local' : 'text'}
              value={context[key] || ''} onChange={(event) => setContext({ ...context, [key]: event.target.value })} /></label>)}
          {external(row).map((binding) => <label key={binding.variable}>{binding.sourceName || binding.variable} ({binding.sourceUnit || 'unitless'})
            <input type="number" step="any" value={values[binding.variable] || ''}
              onChange={(event) => setValues({ ...values, [binding.variable]: event.target.value })} /></label>)}
        </div>
        {selectable?.length > 0 && <label>Verified observation for {ambiguous.variable}
          <select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
            <option value="">Select a compatible observation</option>
            {rows.filter((entry) => selectable.includes(entry.reportItemId)).map((entry) =>
              <option key={entry.reportItemId} value={entry.reportItemId}>{entry.name} · {entry.parentPanelName || entry.category} · {entry.reportItemId}</option>)}
          </select>
        </label>}
        <button type="button" disabled={saving || busy || !version || !['specimenId', 'specimenType', 'collectedAt', 'method'].every((key) => context[key]?.trim())}
          onClick={submit}>Save specimen and measured inputs</button>
      </>}
      {message && <p role="status">{message}</p>}
    </div>
  </details>;
}
