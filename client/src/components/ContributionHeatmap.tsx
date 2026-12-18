import { useEffect, useMemo, useState } from 'react';

interface HeatmapCell {
  date: string;
  count: number;
  xp: number;
  level: 0 | 1 | 2 | 3 | 4;
  monthIndex: number;
}

interface ContributionHeatmapProps {
  heatmap: Record<string, { count: number; xp: number }>;
  activeDays: number;
  totalXp: number;
  todayWib: string;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

function buildWeeks(
  heatmap: Record<string, { count: number; xp: number }>,
  todayWib: string
): { weeks: HeatmapCell[][]; monthHeaders: Array<{ col: number; label: string }> } {
  const [ty, tm, td] = todayWib.split('-').map(Number);
  const endUtc = new Date(Date.UTC(ty, tm - 1, td));
  const endDow = endUtc.getUTCDay();
  const totalDays = 52 * 7 + endDow + 1;
  const startUtc = new Date(Date.UTC(ty, tm - 1, td - (totalDays - 1)));

  const weeks: HeatmapCell[][] = [];
  const monthHeaders: Array<{ col: number; label: string }> = [];
  let lastMonth = -1;

  for (let i = 0; i < totalDays; i += 1) {
    const dt = new Date(startUtc.getTime() + i * 86400000);
    const yy = dt.getUTCFullYear();
    const mm = dt.getUTCMonth();
    const dd = dt.getUTCDate();
    const iso = `${yy}-${String(mm + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}`; // taste-skill-ignore: ISO date format
    const weekIdx = Math.floor(i / 7);
    if (!weeks[weekIdx]) weeks[weekIdx] = [];

    const entry = heatmap[iso] || { count: 0, xp: 0 };
    weeks[weekIdx].push({
      date: iso,
      count: entry.count,
      xp: entry.xp,
      level: toLevel(entry.count),
      monthIndex: mm,
    });

    if (dd <= 7 && mm !== lastMonth) {
      monthHeaders.push({ col: weekIdx, label: MONTH_NAMES[mm] });
      lastMonth = mm;
    }
  }

  return { weeks, monthHeaders };
}

export function ContributionHeatmap({
  heatmap,
  activeDays,
  totalXp,
  todayWib,
}: ContributionHeatmapProps) {
  const { weeks, monthHeaders } = useMemo(
    () => buildWeeks(heatmap, todayWib),
    [heatmap, todayWib]
  );
  const [selected, setSelected] = useState<HeatmapCell | null>(() => {
    const todayEntry = heatmap[todayWib];
    if (todayEntry) {
      return {
        date: todayWib,
        count: todayEntry.count,
        xp: todayEntry.xp,
        level: toLevel(todayEntry.count),
        monthIndex: Number(todayWib.split('-')[1]) - 1,
      };
    }
    return null;
  });

  useEffect(() => {
    const todayEntry = heatmap[todayWib];
    if (todayEntry && !selected) {
      setSelected({
        date: todayWib,
        count: todayEntry.count,
        xp: todayEntry.xp,
        level: toLevel(todayEntry.count),
        monthIndex: Number(todayWib.split('-')[1]) - 1,
      });
    }
  }, [heatmap, todayWib, selected]);

  const totalActions = useMemo(
    () => Object.values(heatmap).reduce((sum, v) => sum + v.count, 0),
    [heatmap]
  );

  const monthByCol = useMemo(() => {
    const map = new Map<number, string>();
    for (const h of monthHeaders) {
      if (!map.has(h.col)) map.set(h.col, h.label);
    }
    return map;
  }, [monthHeaders]);

  return (
    <div
      className="wb-panel-recessed"
      style={{ padding: '14px 16px', minWidth: 0 }}
      aria-label="Grafik Aktivitas Belajar 52 Minggu"
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
          Aktivitas Belajar (WIB)
        </div>
        <div className="wb-num" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {activeDays} hari aktif · {totalActions} aktivitas · {totalXp} XP
        </div>
      </div>

      <div style={{ overflowX: 'auto', paddingBottom: 2 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '30px minmax(640px, 1fr)',
            gap: '4px 8px',
            alignItems: 'start',
          }}
        >
          <div />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${weeks.length}, minmax(10px, 1fr))`,
              gap: 3,
            }}
          >
            {weeks.map((_, colIdx) => (
              <span
                key={colIdx}
                style={{
                  fontSize: 11,
                  color: 'var(--text-muted)',
                  height: 15,
                  lineHeight: '15px',
                  overflow: 'visible',
                  whiteSpace: 'nowrap',
                }}
              >
                {monthByCol.get(colIdx) || ''}
              </span>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateRows: 'repeat(7, 1fr)',
              gap: 3,
              fontSize: 11,
              color: 'var(--text-muted)',
              alignItems: 'center',
              height: '100%',
            }}
          >
            <span />
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${weeks.length}, minmax(10px, 1fr))`,
              gap: 3,
            }}
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gap: 3 }}>
                {week.map((cell) => {
                  const isPicked = selected?.date === cell.date;
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onClick={() => setSelected(cell)}
                      onFocus={() => setSelected(cell)}
                      onMouseEnter={() => setSelected(cell)}
                      aria-label={`${cell.date}: ${cell.count} aktivitas (+${cell.xp} XP)`}
                      style={{
                        width: '100%',
                        aspectRatio: '1 / 1',
                        minWidth: 10,
                        maxWidth: 14,
                        padding: 0,
                        borderRadius: 2.5,
                        border: isPicked ? '1.5px solid var(--text-primary)' : '1px solid transparent',
                        background: `var(--heat-${cell.level})`,
                        display: 'block',
                        transition: 'transform 100ms ease',
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 10,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
        }}
      >
        <div
          data-testid="heatmap-detail"
          aria-live="polite"
          className="wb-num"
          style={{ color: 'var(--text-secondary)' }}
        >
          {selected ? (
            <>
              <strong style={{ color: 'var(--text-primary)' }}>{selected.date}</strong>:{' '}
              {selected.count} aktivitas (+{selected.xp} XP)
            </>
          ) : (
            'Ketuk atau sorot kotak tanggal untuk melihat rincian latihan.'
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
          <span>Rendah</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              aria-hidden="true"
              style={{
                width: 10,
                height: 10,
                borderRadius: 2,
                background: `var(--heat-${lvl})`,
                display: 'inline-block',
              }}
            />
          ))}
          <span>Tinggi</span>
        </div>
      </div>

      {activeDays === 0 && (
        <p
          data-testid="heatmap-empty"
          style={{
            margin: '8px 0 0',
            fontSize: 12.5,
            color: 'var(--text-secondary)',
          }}
        >
          Belum ada aktivitas tercatat. Selesaikan 1 modul atau 1 latihan hari ini untuk menyalakan kotak hijau pertama.
        </p>
      )}
    </div>
  );
}
