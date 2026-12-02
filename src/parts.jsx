// Small pieces shared by all pages: cards, badges, charts, the services table.
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { StackItem } from '@astryxdesign/core/Layout';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Icon } from '@astryxdesign/core/Icon';
import { StopIcon } from '@heroicons/react/24/solid';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Table, pixel, proportional } from '@astryxdesign/core/Table';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import { D, LEVEL_BADGE, capitalize, fmtDate, gb, round0, round1, sum } from './model.js';

// A titled card, like every widget on a real dashboard. `action` sits top right (e.g. "View all").
export function WidgetCard({ title, subtitle, action, children, padding = 6 }) {
  return (
    <Card padding={padding}>
      <VStack gap={4}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            <VStack gap={1}>
              <Heading level={3}>{title}</Heading>
              {subtitle && <Text type="supporting" color="secondary">{subtitle}</Text>}
            </VStack>
          </StackItem>
          {action}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

// Per-service readiness with the contract target marked on each bar.
export function ServicesTable({ M, isCompact, isCustomer }) {
  const columns = [
    { key: 'name', header: 'Service', width: proportional(1) },
    {
      key: 'now', header: 'Readiness', width: proportional(1.2),
      renderCell: (s) => (
        <VStack gap={1}>
          <ProgressBar
            label={`${s.name} readiness`}
            isLabelHidden
            value={s.now}
            variant={s.now >= M.target ? 'success' : 'accent'}
            marks={[{ value: M.target, label: `Target ${M.target}` }]}
          />
          <Text type="supporting">{round1(s.now)} / 100{!isCustomer && s.deduction > 0 ? ` (−${round1(s.deduction)} affected library)` : ''}</Text>
        </VStack>
      ),
    },
    { key: 'gain', header: isCompact ? '3 mo.' : '3-month gain', width: pixel(isCompact ? 64 : 110), align: 'end', renderCell: (s) => `+${s.gain}` },
    ...(isCompact ? [] : [{ key: 'exp', header: 'Sensitive GB/wk', width: pixel(130), align: 'end', renderCell: (s) => gb(s.exposureGB) }]),
  ];
  return <Table data={M.perService} columns={columns} idKey="id" density="compact" />;
}

// Severity / risk level as a status badge.
export function LevelBadge({ level, prefix = '' }) {
  return <Badge variant={LEVEL_BADGE[level]} label={prefix + capitalize(level)} />;
}

// "What this can and cannot tell" for one indicator (text lives in pqc-data.json -> indicators).
export function CanCannot({ k }) {
  const i = D.indicators[k];
  return (
    <MetadataList>
      <MetadataListItem label="Can tell">{i.can}</MetadataListItem>
      <MetadataListItem label="Cannot tell">{i.cannot}</MetadataListItem>
    </MetadataList>
  );
}

// The three status checks with a pass/fail dot each.
export function ChecksList({ checks }) {
  return (
    <List density="compact">
      {checks.map((c) => (
        <ListItem
          key={c.text}
          label={c.text}
          startContent={<StatusDot variant={c.ok ? 'success' : 'error'} label={c.ok ? 'Passes' : 'Fails'} />}
        />
      ))}
    </List>
  );
}

// Planned migration steps with their outage risk.
export function StepsList({ steps, customerWording }) {
  if (!steps.length) return <Text color="secondary">No planned steps.</Text>;
  return (
    <List hasDividers edge="flush">
      {steps.map((s) => (
        <ListItem
          key={s.date + s.title}
          align="start"
          label={<Text weight="medium">{`${fmtDate(s.date)} · ${s.title}`}</Text>}
          description={<Text type="supporting" color="secondary">{s.customer_impact}</Text>}
          endContent={<LevelBadge level={s.outage_risk} prefix={customerWording ? 'Impact: ' : 'Outage risk: '} />}
        />
      ))}
    </List>
  );
}

// Chart colours come from Astryx data-visualisation tokens.
const chartColors = {
  line: 'var(--color-data-categorical-blue)',
  grid: 'var(--color-border)',
  text: 'var(--color-text-secondary)',
  target: 'var(--color-text-primary)',
};

// Readiness history (solid), forecast to the contract deadline (dashed) and the contract target.
export function TrendChart({ M }) {
  const n = M.series.length;
  // Last month: the reported score (history) and the honest score after the advisory (Sprint 3).
  const data = D.readiness_months.map((m, i) => ({
    x: m,
    history: Number(round1(M.series[i])),
    honest: i === n - 1 && M.deduction > 0 ? Number(round1(M.now)) : null,
    forecast: i === n - 1 ? Number(round1(M.now)) : null,
  }));
  data.push({ x: 'Deadline', history: null, forecast: Number(round1(M.forecast)) });
  const tick = { fontSize: 12, fill: chartColors.text };

  return (
    <VStack gap={3}>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 10, right: 28, left: 0, bottom: 5 }}>
          <CartesianGrid horizontal vertical={false} stroke={chartColors.grid} />
          <XAxis dataKey="x" tick={tick} axisLine={false} tickLine={false} interval={0} />
          <YAxis domain={[30, 100]} ticks={[40, 60, 80, 100]} tick={tick} axisLine={false} tickLine={false} width={36} />
          <Tooltip />
          <ReferenceLine
            y={M.target}
            stroke={chartColors.target}
            strokeDasharray="5 4"
            label={{ value: `Contract target ${M.target}`, position: 'insideTopLeft', fontSize: 12, fill: chartColors.text }}
          />
          <Line type="linear" dataKey="history" name="Readiness" stroke={chartColors.line} strokeWidth={3} dot={false} connectNulls={false} isAnimationActive={false} />
          <Line type="linear" dataKey="honest" name="Honest score (affected libraries not counted)" stroke="var(--color-data-categorical-red)" strokeWidth={0} dot={{ r: 5 }} isAnimationActive={false} />
          <Line type="linear" dataKey="forecast" name="Forecast" stroke={chartColors.line} strokeWidth={2} strokeDasharray="3 4" dot connectNulls isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
      <HStack gap={4} wrap="wrap">
        <Text type="supporting" color="secondary">Solid: reported readiness, {round1(M.rawNow)}</Text>
        {M.deduction > 0 && <Text type="supporting" color="secondary">Red dot: honest score today {round1(M.now)}</Text>}
        <Text type="supporting" color="secondary">Dashed: forecast {round1(M.forecast)} at the deadline</Text>
      </HStack>
    </VStack>
  );
}

// Tiny trend line for a KPI tile. The scale fits the data so small changes stay visible.
export function Sparkline({ data, color = chartColors.line }) {
  const chartData = data.map((v, i) => ({ i, v }));
  return (
    <ResponsiveContainer width="100%" height={40}>
      <LineChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 2 }}>
        <YAxis hide domain={['dataMin', 'dataMax']} />
        <Line type="linear" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

const HIGH_COLOR = 'var(--color-data-categorical-red)';
const MEDIUM_COLOR = 'var(--color-data-categorical-orange)';
const LOW_COLOR = 'var(--color-data-categorical-green)';

// Legend swatch in the same colour as the bars (Icon's color prop only takes semantic names,
// so the data colour goes inline, as in the Astryx monitoring template).
function LegendItem({ color, label }) {
  return (
    <HStack gap={1.5} vAlign="center">
      <Icon icon={StopIcon} size="xsm" style={{ color }} />
      <Text type="supporting" color="secondary">{label}</Text>
    </HStack>
  );
}

// Weekly fallback traffic per service, stacked by HNDL rating.
export function ExposureByServiceChart({ M }) {
  const tick = { fontSize: 12, fill: chartColors.text };
  const data = M.perService.map((s) => {
    const list = M.conns.filter((c) => c.service === s.id);
    const by = (r) => Number(gb(sum(list.filter((c) => c.rating === r), 'gb_week')));
    return { name: s.name, high: by('high'), medium: by('medium'), low: by('low') };
  });
  return (
    <VStack gap={3}>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} layout="vertical" margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
          <CartesianGrid horizontal={false} vertical stroke={chartColors.grid} />
          <XAxis type="number" tick={tick} axisLine={false} tickLine={false} unit=" GB" />
          <YAxis type="category" dataKey="name" tick={tick} axisLine={false} tickLine={false} width={150} />
          <Tooltip />
          <Bar dataKey="high" name="HNDL high (GB/wk)" stackId="s" fill={HIGH_COLOR} isAnimationActive={false} />
          <Bar dataKey="medium" name="HNDL medium (GB/wk)" stackId="s" fill={MEDIUM_COLOR} isAnimationActive={false} />
          <Bar dataKey="low" name="HNDL low (GB/wk)" stackId="s" fill={LOW_COLOR} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
      <HStack gap={4} wrap="wrap">
        <LegendItem color={HIGH_COLOR} label="HNDL high" />
        <LegendItem color={MEDIUM_COLOR} label="HNDL medium" />
        <LegendItem color={LOW_COLOR} label="HNDL low" />
      </HStack>
    </VStack>
  );
}
