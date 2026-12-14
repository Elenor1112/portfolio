'use client';

import { useEffect, useRef, useState } from 'react';
import type { Day } from '@/lib/health/read';
import { DAY_LABEL, ago } from '@/lib/health/labels';

/* Small live pieces shared by the public pages and /ops. Plain labels live in lib/health/labels.ts,
   so server components can read them (a client module only exports references). */

export { STATE_LABEL, ago } from '@/lib/health/labels';

/** "3 min ago", kept current while the page is open. */
export function RelativeTime({ iso, prefix = '' }: { iso: string | null; prefix?: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!iso) return <span>{prefix}not yet</span>;
  return (
    <time dateTime={iso} title={new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short' }) + ' Cairo'} suppressHydrationWarning>
      {prefix}{ago(iso)}
    </time>
  );
}

const fmtDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * A run of daily bars. The colour, the height and the tooltip all say the
 * same thing, so no one has to rely on colour. The strip is one labelled
 * image to screen readers; the per-day detail is for pointer and touch.
 */
export function UptimeStrip({
  days,
  label,
  intro = false,
  className = '',
}: {
  days: Day[];
  label: string;
  intro?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number; day: Day } | null>(null);

  const pick = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const i = Math.min(days.length - 1, Math.max(0, Math.floor(((clientX - r.left) / r.width) * days.length)));
    setTip({ x: clientX, y: r.top, day: days[i] });
  };

  return (
    <>
      <div
        ref={ref}
        className={`strip ${intro ? 'strip--intro' : ''} ${className}`}
        role="img"
        aria-label={label}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={() => setTip(null)}
      >
        {/* The entrance runs from today backwards: the newest days matter most, and on phones they are the ones in view. */}
        {days.map((d, i) => (
          <span key={d.date} className="strip__bar" data-s={d.status} style={{ ['--i' as string]: days.length - 1 - i }} />
        ))}
      </div>
      {tip && (
        <div className="tip" style={{ left: Math.min(tip.x - 20, window.innerWidth - 250), top: tip.y - 64 }} role="presentation">
          {fmtDate(tip.day.date)}: {DAY_LABEL[tip.day.status]}
          <span>
            {tip.day.total > 0
              ? `${tip.day.total - tip.day.fail} of ${tip.day.total} checks answered${tip.day.avgMs ? ` · ${tip.day.avgMs} ms average` : ''}`
              : 'The monitor did not run this day.'}
          </span>
        </div>
      )}
    </>
  );
}
