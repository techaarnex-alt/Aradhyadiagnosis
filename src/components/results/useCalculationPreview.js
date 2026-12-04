import { useEffect, useState } from 'react';
import { api } from '../../api';

export function useCalculationPreview(report, values) {
  const [preview, setPreview] = useState({});
  useEffect(() => {
    const id = report.backendId || report.id;
    if (!id || !report.tests?.some((row) => row.formulaSnapshot)) return;
    const controller = new AbortController();
    setPreview({});
    const timer = setTimeout(async () => {
      const items = report.tests.filter((row) => row.reportItemId && !row.formulaSnapshot).map((row) => {
        const input = values[row.reportItemId] || {};
        return { reportItemId: row.reportItemId,
          ...(Array.isArray(input.optionIds) ? { optionIds: input.optionIds } : { value: input.value || '' }) };
      });
      try {
        const rows = await api.previewReportResults(id, items, controller.signal);
        if (!controller.signal.aborted) setPreview(Object.fromEntries(rows.map((row) => [row._id, row])));
      } catch (error) {
        if (!controller.signal.aborted) setPreview({ error: error.message });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [report, values]);
  return preview;
}
