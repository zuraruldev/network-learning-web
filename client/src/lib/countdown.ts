export interface CountdownInfo {
  penyisihanDays: number;
  finalDays: number;
  penyisihanLabel: string;
  finalLabel: string;
}

function diffDaysWib(targetIso: string, todayWib: string): number {
  const [ty, tm, td] = targetIso.split('-').map(Number);
  const [cy, cm, cd] = todayWib.split('-').map(Number);
  const targetMs = Date.UTC(ty, tm - 1, td);
  const currentMs = Date.UTC(cy, cm - 1, cd);
  return Math.max(0, Math.round((targetMs - currentMs) / (24 * 60 * 60 * 1000)));
}

export function getNetcompCountdown(todayWib: string): CountdownInfo {
  const penyisihanDays = diffDaysWib('2027-01-11', todayWib);
  const finalDays = diffDaysWib('2027-01-31', todayWib);
  return {
    penyisihanDays,
    finalDays,
    penyisihanLabel: penyisihanDays === 0 ? 'Hari-H Penyisihan' : `${penyisihanDays} Hari`,
    finalLabel: finalDays === 0 ? 'Hari-H Final' : `${finalDays} Hari`,
  };
}
