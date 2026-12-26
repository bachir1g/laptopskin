const W = 680;
const H = 214;
const PAD_L = 52;
const PAD_R = 10;
const PAD_T = 18;
const PAD_B = 34;

function compact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1000)}k`;
  return String(Math.round(value));
}

function dayLabel(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(d)}/${Number(m)}`;
}

/** Fills the gaps so every day of the window appears, even with no orders. */
export function buildDailySeries(rows: { day: string; value: number }[], days = 14): { date: string; value: number }[] {
  const byDay = new Map(rows.map((r) => [r.day, r.value]));
  const out: { date: string; value: number }[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    out.push({ date: iso, value: byDay.get(iso) ?? 0 });
  }
  return out;
}

/**
 * Server-rendered sales chart. No chart dependency: the whole plot is static
 * SVG, so it costs nothing on the client and stays crisp at any width.
 */
export function SalesChart({
  data,
  emptyLabel = "Aucune vente sur la période.",
  valueSuffix = "DA",
}: {
  data: { date: string; value: number }[];
  emptyLabel?: string;
  valueSuffix?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const peak = data.reduce((best, d) => (d.value > best.value ? d : best), data[0] ?? { date: "", value: 0 });

  if (data.length === 0 || total === 0) {
    return (
      <div className="flex h-[190px] items-center justify-center rounded-xl border border-dashed border-ink/15 bg-paper-2/40 px-4 text-center text-[12px] text-muted">
        {emptyLabel}
      </div>
    );
  }

  const rawMax = Math.max(...data.map((d) => d.value), 1);
  const magnitude = 10 ** Math.floor(Math.log10(rawMax));
  const niceMax = Math.ceil(rawMax / magnitude) * magnitude;

  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;
  const band = innerW / data.length;
  const barW = Math.max(6, band * 0.6);
  const y = (v: number) => PAD_T + innerH - (v / niceMax) * innerH;

  const gridValues = [0, 0.25, 0.5, 0.75, 1].map((t) => niceMax * t);
  const labelEvery = data.length > 10 ? 2 : 1;

  return (
    <figure className="m-0">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Ventes des ${data.length} derniers jours, total ${total} ${valueSuffix}`}
      >
        <title>{`Ventes des ${data.length} derniers jours`}</title>

        {gridValues.map((v) => (
          <g key={v}>
            <line
              x1={PAD_L}
              x2={W - PAD_R}
              y1={y(v)}
              y2={y(v)}
              stroke="#101418"
              strokeOpacity={v === 0 ? 0.35 : 0.09}
              strokeWidth={1}
            />
            <text
              x={PAD_L - 8}
              y={y(v) + 3.5}
              textAnchor="end"
              fontSize="9.5"
              fill="#6e6a61"
              fontFamily="var(--font-mono)"
            >
              {compact(v)}
            </text>
          </g>
        ))}

        {data.map((d, i) => {
          const barH = Math.max(d.value > 0 ? 2 : 0, PAD_T + innerH - y(d.value));
          const isPeak = d.value > 0 && d.date === peak.date;
          const x = PAD_L + i * band + (band - barW) / 2;
          return (
            <g key={d.date}>
              <rect
                x={x}
                y={PAD_T + innerH - barH}
                width={barW}
                height={barH}
                rx={Math.min(4, barW / 2)}
                fill={isPeak ? "#c6f135" : "#101418"}
                fillOpacity={isPeak ? 1 : 0.82}
                stroke={isPeak ? "#101418" : "none"}
                strokeWidth={isPeak ? 1.2 : 0}
              >
                <title>{`${dayLabel(d.date)} · ${d.value.toLocaleString("fr-FR")} ${valueSuffix}`}</title>
              </rect>
              {(i % labelEvery === 0 || i === data.length - 1) && (
                <text
                  x={x + barW / 2}
                  y={H - PAD_B + 16}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#6e6a61"
                  fontFamily="var(--font-mono)"
                >
                  {dayLabel(d.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <figcaption className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
        <span>
          Pic : <strong className="font-semibold text-ink">{dayLabel(peak.date)}</strong> ·{" "}
          {peak.value.toLocaleString("fr-FR")} {valueSuffix}
        </span>
        <span>
          Moyenne : {Math.round(total / data.length).toLocaleString("fr-FR")} {valueSuffix}/jour
        </span>
      </figcaption>
    </figure>
  );
}
