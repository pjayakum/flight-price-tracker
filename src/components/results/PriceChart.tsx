"use client";

import { Bar, BarChart, CartesianGrid, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { BarShapeProps, TooltipContentProps } from "recharts";
import { formatAxisDate, formatDate, formatMoney } from "@/lib/format";
import type { DailyLowestFare, IsoDate } from "@/shared/types";

interface Props {
  dailyLowest: DailyLowestFare[];
  /** The day the user picked; null means "all dates". */
  selectedDate: IsoDate | null;
  onSelectDate: (date: IsoDate | null) => void;
}

interface ChartPoint {
  date: IsoDate;
  /** Recharts plots numbers, so convert cents to dollars only here, at the edge. */
  dollars: number | null;
  fare: DailyLowestFare;
}

/**
 * Lowest fare per day as columns. One series, so no legend.
 * The highlighted bar is the selected day, or the cheapest day when
 * nothing is selected. It's also named in text below, so the
 * highlight never depends on color alone.
 */
export function PriceChart({ dailyLowest, selectedDate, onSelectDate }: Props) {
  const data: ChartPoint[] = dailyLowest.map((fare) => ({
    date: fare.date,
    dollars: fare.lowest ? fare.lowest.amountMinor / 100 : null,
    fare,
  }));

  const cheapest = findCheapest(dailyLowest);
  const highlighted = selectedDate ?? cheapest?.date ?? null;

  return (
    <figure className="rounded-lg border border-slate-200 bg-white p-4">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold text-slate-900">Lowest fare by departure date</span>
        {cheapest?.lowest && (
          <span className="text-sm text-slate-600">
            Cheapest day: <strong className="text-slate-900">{formatDate(cheapest.date)}</strong> at{" "}
            <strong className="text-slate-900">{formatMoney(cheapest.lowest)}</strong>
          </span>
        )}
      </figcaption>

      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="date"
              tickFormatter={formatAxisDate}
              tick={{ fill: "var(--chart-text-muted)", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "var(--chart-grid)" }}
              interval="preserveStartEnd"
              minTickGap={12}
            />
            <YAxis
              tickFormatter={(v: number) => `$${v}`}
              tick={{ fill: "var(--chart-text-muted)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <Tooltip content={ChartTooltip} cursor={{ fill: "rgba(15, 23, 42, 0.04)" }} />
            <Bar
              dataKey="dollars"
              maxBarSize={24}
              isAnimationActive={false}
              cursor="pointer"
              onClick={(item) => {
                const date = (item.payload as ChartPoint).date;
                onSelectDate(date === selectedDate ? null : date);
              }}
              shape={(props: BarShapeProps) => (
                <Rectangle
                  {...props}
                  radius={[4, 4, 0, 0]}
                  fill={
                    (props.payload as ChartPoint).date === highlighted
                      ? "var(--chart-bar-selected)"
                      : "var(--chart-bar)"
                  }
                />
              )}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-2 text-xs text-slate-500">Click a bar to see only that day&apos;s flights.</p>

      {/* The same numbers as a table, for screen readers and anyone who prefers it. */}
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-slate-600 hover:text-slate-900">Show as table</summary>
        <table className="mt-2 w-full max-w-sm text-left">
          <thead>
            <tr className="text-slate-500">
              <th className="py-1 font-medium">Date</th>
              <th className="py-1 font-medium">Lowest fare</th>
              <th className="py-1 font-medium">Flights</th>
            </tr>
          </thead>
          <tbody>
            {dailyLowest.map((d) => (
              <tr key={d.date} className="border-t border-slate-100">
                <td className="py-1">{formatDate(d.date)}</td>
                <td className="py-1">{d.lowest ? formatMoney(d.lowest) : "—"}</td>
                <td className="py-1">{d.offerCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function ChartTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as ChartPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm">
      <p className="font-medium text-slate-900">{formatDate(point.date)}</p>
      <p className="text-slate-600">
        {point.fare.lowest ? `From ${formatMoney(point.fare.lowest)}` : "No flights"} · {point.fare.offerCount} flights
      </p>
    </div>
  );
}

export function findCheapest(days: DailyLowestFare[]): DailyLowestFare | null {
  return days.reduce<DailyLowestFare | null>((best, d) => {
    if (!d.lowest) return best;
    if (!best?.lowest || d.lowest.amountMinor < best.lowest.amountMinor) return d;
    return best;
  }, null);
}
