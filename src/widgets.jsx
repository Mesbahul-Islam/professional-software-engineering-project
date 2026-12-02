// Detail widgets used on the dashboard pages (risks, notifications, blockers, exceptions,
// HNDL matrix, connections, alerts, contract change, fallback trade-off).
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Token } from '@astryxdesign/core/Token';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table, pixel, proportional } from '@astryxdesign/core/Table';
import {
  D, compute, gb, plural, round0, round1, fmtDate, fmtLife, service, capitalize, hndlRating, sum, daysBetween,
  DEADLINE_WORD, DEADLINE_TONE, TONE_DOT,
} from './model.js';
import { LevelBadge } from './parts.jsx';

// ---------- Executive ----------
export function RisksList({ risks }) {
  return (
    <List hasDividers edge="flush">
      {risks.map((r) => (
        <ListItem
          key={r.id}
          align="start"
          label={<Text weight="medium">{r.title}</Text>}
          description={
            <VStack gap={1}>
              <Text type="supporting">{r.plain}</Text>
              <Text type="supporting" color="secondary">Decision: {r.decision}</Text>
            </VStack>
          }
          endContent={<LevelBadge level={r.severity} />}
        />
      ))}
    </List>
  );
}

export function NotificationRules() {
  const boardDays = daysBetween(D.meta.as_of, D.meta.next_board_report);
  return (
    <VStack gap={3}>
      <Text type="supporting" color="secondary">
        Next board report: {fmtDate(D.meta.next_board_report)} (in {boardDays} days).
      </Text>
      <List density="compact" edge="flush" hasDividers>
        {D.notification_rules.map((r) => (
          <ListItem key={r.when} label={<Text>{r.when}</Text>} description={r.channel} />
        ))}
      </List>
    </VStack>
  );
}

export function ProposedChange() {
  const pc = D.contract.proposed_change;
  const rows = [
    { id: 'now', label: 'Current agreement', m: compute('customer', false) },
    { id: 'with', label: 'With the change', m: compute('customer', true) },
  ];
  const columns = [
    { key: 'label', header: '', width: proportional(1) },
    { key: 'today', header: 'Today', width: pixel(70), align: 'end', renderCell: (r) => round0(r.m.now) },
    { key: 'forecast', header: 'Forecast', width: pixel(80), align: 'end', renderCell: (r) => round1(r.m.forecast) },
    {
      key: 'deadline', header: 'Deadline', width: pixel(110),
      renderCell: (r) => <Badge variant={TONE_DOT[DEADLINE_TONE[r.m.deadline]]} label={DEADLINE_WORD[r.m.deadline]} />,
    },
  ];
  return (
    <VStack gap={3}>
      <Text>{pc.summary}</Text>
      <Text type="supporting" color="secondary">Received {fmtDate(pc.received)} · {pc.status}</Text>
      <Table data={rows} columns={columns} idKey="id" density="compact" />
      <Text type="supporting" color="secondary">Turn on "Include proposed change" in the header to see every page with the change.</Text>
    </VStack>
  );
}

// ---------- Project ----------
export function Blockers({ M }) {
  return (
    <VStack gap={3}>
      <List hasDividers edge="flush">
        {M.blockers.map((b) => {
          const dates = [...new Set(b.devices.map((d) => d.unblocks).filter(Boolean))];
          const covered = b.devices.filter((d) => d.covered).length;
          return (
            <ListItem
              key={b.code}
              align="start"
              label={<Text weight="medium">{b.label}</Text>}
              description={
                <VStack gap={2}>
                  <Text type="supporting" color="secondary">
                    Owner: {b.owner} · Unblocks: {dates.length ? dates.join(', ') : 'unknown'} · {covered} of {b.devices.length} serve {D.contract.short_name}
                  </Text>
                  <HStack gap={1} wrap="wrap">
                    {b.devices.map((d) => (
                      <Token key={d.id} size="sm" color={d.covered ? 'purple' : 'default'} label={d.id} description={`${d.type}, ${d.site}`} />
                    ))}
                  </HStack>
                </VStack>
              }
              endContent={<Text weight="semibold">{b.devices.length}</Text>}
            />
          );
        })}
      </List>
      {M.componentBlockers.length > 0 && (
        <List hasDividers edge="flush">
          {M.componentBlockers.map((b) => (
            <ListItem
              key={b.code}
              align="start"
              label={<Text weight="medium">{b.label}</Text>}
              description={
                <VStack gap={2}>
                  <Text type="supporting" color="secondary">Owner: {b.owner} · Since advisory {D.meta.active_advisory} · {b.items.filter((c) => c.covered).length} of {b.items.length} serve {D.contract.short_name}</Text>
                  <HStack gap={1} wrap="wrap">
                    {b.items.map((c) => <Token key={c.id} size="sm" color={c.covered ? 'purple' : 'default'} label={`${c.id} ${c.name}`} description={`${c.lib.name} ${c.version}`} />)}
                  </HStack>
                </VStack>
              }
              endContent={<Text weight="semibold">{b.items.length}</Text>}
            />
          ))}
        </List>
      )}
      <Text type="supporting" color="secondary">Purple devices and components serve the {D.contract.short_name} agreement. Focus effort there first.</Text>
    </VStack>
  );
}

export function ExceptionsTable({ M }) {
  if (!M.exceptions.length) return <Text color="secondary">No exceptions in this scope.</Text>;
  const columns = [
    {
      key: 'device', header: 'Device or component', width: pixel(170),
      renderCell: (x) => (
        <VStack gap={1}>
          <Text weight="semibold">{x.target}</Text>
          {x.covered && <Token size="sm" color="purple" label={D.contract.short_name} />}
        </VStack>
      ),
    },
    { key: 'id', header: 'ID', width: pixel(70) },
    { key: 'reason', header: 'Reason', width: proportional(1), renderCell: (x) => D.blockers[x.reason].label },
    { key: 'owner', header: 'Owner', width: proportional(1) },
    ...(M.exceptions.some((x) => x.interim) ? [{ key: 'interim', header: 'Interim measures', width: proportional(1.4), renderCell: (x) => x.interim || '–' }] : []),
    { key: 'accepted', header: 'Accepted', width: pixel(110), renderCell: (x) => fmtDate(x.accepted) },
    { key: 'expires', header: 'Expires', width: pixel(110), renderCell: (x) => fmtDate(x.expires) },
    {
      key: 'state', header: 'Status', width: pixel(120),
      renderCell: (x) => (x.days < 0 ? <Badge variant="error" label="Expired" />
        : x.days <= 30 ? <Badge variant="warning" label={`In ${x.days} days`} />
          : <Badge variant="success" label="Active" />),
    },
  ];
  return <Table data={M.exceptions} columns={columns} idKey="id" density="balanced" verticalAlign="top" hasHover />;
}

// ---------- Security ----------
const LIVES = [
  { key: 'short', label: '< 1 year', test: (y) => y < 1, sample: 0.5 },
  { key: 'mid', label: '1–5 years', test: (y) => y >= 1 && y < 5, sample: 2 },
  { key: 'long', label: '5+ years', test: (y) => y >= 5, sample: 10 },
];

export function HndlMatrix({ M }) {
  const rows = ['high', 'medium', 'low'].map((sens) => ({ id: sens, sens }));
  const columns = [
    { key: 'sens', header: 'Sensitivity ↓ · Data life →', width: pixel(190), renderCell: (r) => <Text weight="semibold">{capitalize(r.sens)}</Text> },
    ...LIVES.map((l) => ({
      key: l.key, header: l.label, width: proportional(1),
      renderCell: (r) => {
        const list = M.conns.filter((c) => c.sensitivity === r.sens && l.test(c.lifetime_years));
        if (!list.length) return <Text color="disabled">–</Text>;
        const rating = hndlRating({ sensitivity: r.sens, lifetime_years: l.sample });
        return (
          <HStack gap={2} vAlign="center" wrap="wrap">
            <LevelBadge level={rating} />
            <Text type="supporting">{gb(sum(list, 'gb_week'))} GB/wk · {plural(list.length, 'connection')}</Text>
          </HStack>
        );
      },
    })),
  ];
  return (
    <VStack gap={3}>
      <Table data={rows} columns={columns} idKey="id" density="compact" dividers="grid" />
      <Text type="supporting" color="secondary">{D.rules.hndl_text}</Text>
    </VStack>
  );
}

export function ConnectionsTable({ M, limit }) {
  const [filter, setFilter] = useState('all');
  const filtered = filter === 'all' ? M.conns : M.conns.filter((c) => c.rating === filter);
  const list = limit ? M.conns.slice(0, limit) : filtered;
  const count = (r) => M.conns.filter((c) => c.rating === r).length;
  const columns = [
    {
      key: 'conn', header: 'Connection', width: proportional(1.4),
      renderCell: (c) => (
        <VStack gap={1}>
          <Text weight="semibold">{c.device} → {c.peer}</Text>
          <Text type="supporting" color="secondary">
            {limit ? `${service(c.service).name} · ` : ''}{c.id}{c.exception ? ` · exception ${c.exception.id}` : ''}
          </Text>
        </VStack>
      ),
    },
    ...(limit ? [] : [{ key: 'service', header: 'Service', width: proportional(1), renderCell: (c) => service(c.service).name }]),
    ...(limit ? [] : [{ key: 'kex', header: 'Key exchange', width: pixel(120) }]),
    ...(limit ? [] : [
      { key: 'data', header: 'Data', width: proportional(1), renderCell: (c) => c.data },
      { key: 'sens', header: 'Sensitivity', width: pixel(100), renderCell: (c) => capitalize(c.sensitivity) },
      { key: 'life', header: 'Valuable for', width: pixel(110), renderCell: (c) => fmtLife(c.lifetime_years) },
    ]),
    { key: 'gb', header: 'GB/week', width: pixel(90), align: 'end', renderCell: (c) => gb(c.gb_week) },
    { key: 'rating', header: 'HNDL', width: pixel(110), renderCell: (c) => <LevelBadge level={c.rating} /> },
  ];
  return (
    <VStack gap={3}>
      {!limit && (
        <SegmentedControl value={filter} onChange={setFilter} label="Filter by HNDL rating" size="sm">
          <SegmentedControlItem value="all" label={`All (${M.conns.length})`} />
          <SegmentedControlItem value="high" label={`High (${count('high')})`} />
          <SegmentedControlItem value="medium" label={`Medium (${count('medium')})`} />
          <SegmentedControlItem value="low" label={`Low (${count('low')})`} />
        </SegmentedControl>
      )}
      <Table data={list} columns={columns} idKey="id" density="compact" hasHover />
    </VStack>
  );
}

export function AlertsTable({ M }) {
  const columns = [
    {
      key: 'link', header: 'Link', width: proportional(1.2),
      renderCell: (a) => (
        <VStack gap={1}>
          <Text weight="semibold">{a.device} ↔ {a.peer}</Text>
          <Text type="supporting" color="secondary">{a.id} · {service(a.service).name}</Text>
        </VStack>
      ),
    },
    { key: 'detected', header: 'Detected', width: pixel(140) },
    {
      key: 'kex', header: 'Negotiated vs normally', width: proportional(1.2),
      renderCell: (a) => (
        <VStack gap={1}>
          <Text>{a.negotiated}</Text>
          <Text type="supporting" color="secondary">Normally: {a.normally}</Text>
        </VStack>
      ),
    },
    { key: 'changed', header: 'What changed', width: proportional(1.2) },
    { key: 'action', header: 'Next step', width: proportional(1.2) },
    {
      key: 'sev', header: 'Severity', width: pixel(120),
      renderCell: (a) => (a.status === 'open' ? <LevelBadge level={a.severity} /> : <Badge variant="neutral" label="Closed" />),
    },
  ];
  return <Table data={M.alerts} columns={columns} idKey="id" density="balanced" verticalAlign="top" hasHover />;
}

// ---------- Shared: fallback trade-off ----------
export function TradeOff({ M }) {
  const columns = [
    { key: 'label', header: 'Option', width: proportional(1.4), renderCell: (o) => <Text weight="semibold">{o.label}</Text> },
    { key: 'exp', header: 'Sensitive data still exposed', width: proportional(1), align: 'end', renderCell: (o) => `${gb(o.exposureGB)} GB/week` },
    { key: 'off', header: 'Devices disconnected', width: proportional(1), align: 'end', renderCell: (o) => o.devicesOff },
    { key: 'cov', header: 'Monitoring coverage', width: proportional(1), align: 'end', renderCell: (o) => `${round0(o.coverage)} %` },
    { key: 'svc', header: 'Customer services affected', width: proportional(1.4), renderCell: (o) => (o.customerServices.length ? o.customerServices.join(', ') : 'None') },
  ];
  return (
    <VStack gap={4}>
      <Grid columns={{ minWidth: 240, max: 3 }} gap={4}>
        {['cio', 'pm', 'sec'].map((r) => (
          <VStack key={r} gap={1}>
            <Text weight="semibold" color="accent">{D.roles[r].label}</Text>
            <Text>{D.roles[r].stance}</Text>
          </VStack>
        ))}
      </Grid>
      <Table data={M.options} columns={columns} idKey="id" density="compact" />
      <Text type="supporting" color="secondary">
        Calculated for: {M.scopeLabel}. The dashboard shows what each option protects and costs. It does not pick a side.
      </Text>
    </VStack>
  );
}
