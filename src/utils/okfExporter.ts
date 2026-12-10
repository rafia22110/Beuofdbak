import { ThreeWaySession } from '../types';

export function buildSessionExport(session: ThreeWaySession): object {
  return {
    app: 'OculoFlow',
    notice: 'Wellness/entertainment data. Not a medical device. Not for diagnosis or treatment. Values are experimental.',
    session,
  };
}

export function downloadJsonFile(filename: string, data: object) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
