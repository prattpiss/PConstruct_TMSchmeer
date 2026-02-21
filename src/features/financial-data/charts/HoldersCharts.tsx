/* ============================================================
   HOLDERS DONUT CHART
   ============================================================
   Donut showing ownership breakdown:
   Insiders vs Institutional vs Public Float.
   ============================================================ */

import { type FC, useMemo } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import type { StockHolders } from '../../../domain/stockData.types';
import { getChartColors, getSemanticColors, tooltipStyle } from './chartUtils';

interface HoldersDonutProps {
  holders: StockHolders;
}

export const HoldersDonut: FC<HoldersDonutProps> = ({ holders }) => {
  const data = useMemo(() => {
    const mh = holders.major_holders;
    const entries: Array<{ name: string; value: number }> = [];

    // Try to extract percentages from major_holders
    for (const [, item] of Object.entries(mh)) {
      const pct = item.value;
      if (typeof pct === 'number' && pct > 0 && pct <= 100) {
        entries.push({ name: item.label, value: pct });
      }
    }

    // If we have "% Held by Insiders" and "% Held by Institutions", derive public float
    const insiderEntry = entries.find((e) => e.name.toLowerCase().includes('insider'));
    const instEntry = entries.find((e) => e.name.toLowerCase().includes('institution'));

    if (insiderEntry && instEntry) {
      const publicFloat = Math.max(0, 100 - insiderEntry.value - instEntry.value);
      return [
        { name: 'Insiders', value: insiderEntry.value },
        { name: 'Institutions', value: instEntry.value },
        { name: 'Public Float', value: publicFloat },
      ].filter((e) => e.value > 0);
    }

    return entries.length > 0 ? entries : null;
  }, [holders]);

  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  if (!data) return null;

  return (
    <div className="chart-container chart-container--donut">
      <h4 className="chart-title">Ownership Breakdown</h4>
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={2}
            dataKey="value"
            nameKey="name"
            stroke={semantic.bgSurface}
            strokeWidth={2}
          >
            {data.map((_entry, index) => (
              <Cell key={index} fill={colors[index % colors.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(val) => `${Number(val).toFixed(1)}%`}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: semantic.textMuted }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

/* ============================================================
   TOP HOLDERS BAR CHART
   ============================================================ */

interface TopHoldersBarProps {
  holders: Array<{ holder: string; percent_out: number }>;
  title: string;
}

export const TopHoldersBar: FC<TopHoldersBarProps> = ({ holders, title }) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  // Top 8 only
  const top = holders.slice(0, 8).map((h) => ({
    name: h.holder.length > 25 ? h.holder.slice(0, 22) + '…' : h.holder,
    pct: h.percent_out,
  }));

  if (top.length === 0) return null;

  return (
    <div className="chart-container chart-container--holders-bar">
      <h4 className="chart-title">{title}</h4>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={top} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '60'} horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(v: number) => `${v}%`}
            tick={{ fill: semantic.textMuted, fontSize: 11 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={140}
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
          />
          <Tooltip
            formatter={(val) => `${Number(val).toFixed(2)}%`}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
          />
          <Bar dataKey="pct" name="% Outstanding" fill={colors[0]} radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
