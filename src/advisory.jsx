// Sprint 3 pages: the ML-KEM advisory (timing side-channel in decapsulation).
// ML-KEM libraries and Key rotation (Security), Remediation (Migration), Advisory briefing (CIO, internal).
// Every number comes from compute() in model.js; the records live in dashboard/pqc-data.json.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Card } from '@astryxdesign/core/Card';
import { Banner } from '@astryxdesign/core/Banner';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Token } from '@astryxdesign/core/Token';
import { Button } from '@astryxdesign/core/Button';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { List, ListItem } from '@astryxdesign/core/List';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Table, pixel, proportional } from '@astryxdesign/core/Table';
import {
  D, ADV, LIB_STATUS, KEY_STATUS, TASK_STATUS, TASK_TYPE, compute, gb, plural, round1, fmtDate, service, sum,
  DEADLINE_WORD, DEADLINE_TONE, TONE_DOT,
} from './model.js';
import { WidgetCard, LevelBadge, CanCannot } from './parts.jsx';

const eur = (n) => `€${Math.round(n).toLocaleString('en-GB')}`;
const days = (n) => `${round1(n)} days`;

export function LibBadge({ status }) {
  return <Badge variant={LIB_STATUS[status].badge} label={LIB_STATUS[status].label} />;
}
export function KeyBadge({ status }) {
  return <Badge variant={KEY_STATUS[status].badge} label={KEY_STATUS[status].label} />;
}
export function TaskBadge({ status }) {
  return <Badge variant={TASK_STATUS[status].badge} label={TASK_STATUS[status].label} />;
}

// A big number on a small card (same pattern as the customer report).
function Stat({ label, value, unit, note, dot }) {
  return (
    <Card padding={4}>
      <VStack gap={1}>
        <HStack gap={2} vAlign="center">
          {dot && <StatusDot variant={dot} label={label} />}
          <Text type="label" color="secondary">{label}</Text>
        </HStack>
        <HStack gap={2} vAlign="center">
          <Heading level={2}>{value}</Heading>
          {unit && <Text color="secondary">{unit}</Text>}
        </HStack>
        {note && <Text type="supporting" color="secondary">{note}</Text>}
      </VStack>
    </Card>
  );
}

// Banner shown on the Overview and the Security pages while the advisory is open.
const BANNER_LINKS = { libraries: 'ML-KEM libraries', remediation: 'Remediation', briefing: 'Advisory briefing', keys: 'Key rotation' };

export function AdvisoryBanner({ M, go, links = [] }) {
  const fixed = M.components.filter((c) => c.status === 'fixed').length;
  const affected = M.components.filter((c) => c.status === 'affected').length;
  const unconfirmed = M.components.filter((c) => c.status === 'unconfirmed').length;
  const open = M.unresolved.length || M.keysToRotate.length || M.openTasks.length;
  return (
    <Banner
      status={open ? 'warning' : 'success'}
      title={`Advisory ${ADV.id}: ${ADV.title}`}
      description={open
        ? `${affected} affected · ${unconfirmed} unconfirmed · ${fixed} fixed · ${plural(M.keysToRotate.length, 'key')} to rotate · ${plural(M.openTasks.length, 'remediation task')} open. Internal only.`
        : 'All components updated, keys rotated and re-verified in this scope.'}
      collapsible={false}
    >
      {go && links.length > 0 && <HStack gap={2}>{links.map((p) => <Button key={p} label={`Open ${BANNER_LINKS[p]}`} size="sm" onClick={() => go(p)} />)}</HStack>}
    </Banner>
  );
}

// ---------- Security: ML-KEM libraries ----------
function ComponentDetail({ c, M }) {
  const svc = service(c.service);
  const s = M.perService.find((x) => x.id === c.service);
  return (
    <WidgetCard title={`${c.id} · ${c.name}`} subtitle={`${svc.name} · drill-down`}>
      <Grid columns={{ minWidth: 300, max: 2 }} gap={6}>
        <MetadataList>
          <MetadataListItem label="Library">{c.lib.name} ({c.lib.kind}, {c.lib.source})</MetadataListItem>
          <MetadataListItem label="Version on advisory date">{c.version_at_advisory}</MetadataListItem>
          <MetadataListItem label="Version now">{c.version}</MetadataListItem>
          <MetadataListItem label={`Status for ${ADV.id}`}><LibBadge status={c.status} /></MetadataListItem>
          <MetadataListItem label="Evidence">{c.dependency_file} · checked {fmtDate(c.checked)} by {c.checked_by}</MetadataListItem>
          <MetadataListItem label="ML-KEM connections handled">{c.connections} of {svc.connections} in {svc.name}</MetadataListItem>
          {c.notReady && s && <MetadataListItem label="Readiness not counted">{round1(100 * c.connections / svc.connections)} points of {svc.name}</MetadataListItem>}
          <MetadataListItem label="Long-term key">{c.key.id} · {gb(c.key.gb_week)} GB/week · last rotated {fmtDate(c.key.last_rotated)} <KeyBadge status={c.keyStatus} /></MetadataListItem>
          {c.exception && <MetadataListItem label="Exception">{c.exception.id} until {fmtDate(c.exception.expires)} · {c.exception.interim}</MetadataListItem>}
          {c.watch.length > 0 && <MetadataListItem label="Other advisories matching now">{c.watch.map((a) => `${a.id} (${a.severity})`).join(', ')}</MetadataListItem>}
        </MetadataList>
        <VStack gap={2}>
          <Text weight="semibold">Remediation</Text>
          {c.tasks.length ? (
            <List density="compact" hasDividers edge="flush">
              {c.tasks.map((t) => (
                <ListItem
                  key={t.id}
                  label={<Text>{TASK_TYPE[t.type]} · {t.owner}</Text>}
                  description={<Text type="supporting" color="secondary">Due {fmtDate(t.due)}{t.note ? ` · ${t.note}` : ''}</Text>}
                  endContent={<TaskBadge status={t.shownStatus} />}
                />
              ))}
            </List>
          ) : <Text color="secondary">{c.exposed ? 'No tasks recorded yet.' : 'Not needed: this version is not affected.'}</Text>}
        </VStack>
      </Grid>
    </WidgetCard>
  );
}

export function LibrariesPage({ M, go }) {
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(M.unresolved[0]?.id || M.components[0]?.id);
  const count = (s) => M.components.filter((c) => c.status === s).length;
  const list = filter === 'all' ? M.components : M.components.filter((c) => c.status === filter);
  const current = M.components.find((c) => c.id === selected);
  const columns = [
    {
      key: 'name', header: 'Component', width: proportional(1.4),
      renderCell: (c) => (
        <VStack gap={1}>
          <Button label={`${c.id} · ${c.name}`} variant="ghost" size="sm" onClick={() => setSelected(c.id)} />
          <HStack gap={1} wrap="wrap">
            <Text type="supporting" color="secondary">{service(c.service).name}</Text>
            {c.covered && <Token size="sm" color="purple" label={D.contract.short_name} />}
          </HStack>
        </VStack>
      ),
    },
    {
      key: 'lib', header: 'Library and version', width: proportional(1.2),
      renderCell: (c) => (
        <VStack gap={1}>
          <Text>{c.lib.name} {c.version}</Text>
          {c.version !== c.version_at_advisory && <Text type="supporting" color="secondary">was {c.version_at_advisory} on {fmtDate(ADV.published)}</Text>}
        </VStack>
      ),
    },
    { key: 'status', header: ADV.id, width: pixel(130), renderCell: (c) => <LibBadge status={c.status} /> },
    {
      key: 'evidence', header: 'Evidence', width: proportional(1.4),
      renderCell: (c) => (
        <VStack gap={1}>
          <Text type="supporting">{c.dependency_file}</Text>
          <Text type="supporting" color="secondary">Checked {fmtDate(c.checked)} · {c.checked_by}</Text>
        </VStack>
      ),
    },
    { key: 'key', header: 'Key', width: pixel(110), renderCell: (c) => <KeyBadge status={c.keyStatus} /> },
  ];
  const advColumns = [
    {
      key: 'title', header: 'Advisory', width: proportional(1.6),
      renderCell: (a) => (
        <VStack gap={1}>
          <Text weight="semibold">{a.id} · {a.title}</Text>
          <Text type="supporting" color="secondary">{a.plain}</Text>
        </VStack>
      ),
    },
    { key: 'published', header: 'Published', width: pixel(110), renderCell: (a) => fmtDate(a.published) },
    { key: 'sev', header: 'Severity', width: pixel(100), renderCell: (a) => <LevelBadge level={a.severity} /> },
    {
      key: 'match', header: 'Matches our versions now', width: proportional(1),
      renderCell: (a) => (a.matches.length
        ? <HStack gap={1} wrap="wrap">{a.matches.map((c) => <Token key={c.id} size="sm" color="red" label={c.id} description={c.name} />)}</HStack>
        : <Text color="secondary">{a.everMatched.length ? `None (was ${a.everMatched.length})` : 'None'}</Text>),
    },
    {
      key: 'state', header: 'Review', width: pixel(140),
      renderCell: (a) => (a.isNewMatch ? <Badge variant="error" label="New match · review" /> : a.reviewed ? <Badge variant="neutral" label="Reviewed" /> : <Badge variant="neutral" label="No match" />),
    },
  ];
  return (
    <VStack gap={6}>
      <AdvisoryBanner M={M} />
      <Grid columns={{ minWidth: 200, max: 4, repeat: 'fit' }} gap={3}>
        <Stat label="Affected" value={count('affected')} dot="error" note="Version inside the affected range" />
        <Stat label="Unconfirmed" value={count('unconfirmed')} dot="warning" note="Vendor has not said" />
        <Stat label="Fixed" value={count('fixed')} dot="success" note="Updated since the advisory" />
        <Stat label="Not affected" value={count('not-affected')} note="Library or version not covered" />
      </Grid>
      <WidgetCard title="Components that do ML-KEM" subtitle="Library and version per component, advisory status and the evidence behind it. Select a component for details.">
        <VStack gap={3}>
          <SegmentedControl value={filter} onChange={setFilter} label="Filter by advisory status" size="sm">
            <SegmentedControlItem value="all" label={`All (${M.components.length})`} />
            <SegmentedControlItem value="affected" label={`Affected (${count('affected')})`} />
            <SegmentedControlItem value="unconfirmed" label={`Unconfirmed (${count('unconfirmed')})`} />
            <SegmentedControlItem value="fixed" label={`Fixed (${count('fixed')})`} />
            <SegmentedControlItem value="not-affected" label={`Not affected (${count('not-affected')})`} />
          </SegmentedControl>
          <Table data={list} columns={columns} idKey="id" density="compact" verticalAlign="top" hasHover />
          <Text type="supporting" color="secondary">{D.rules.library_text}</Text>
        </VStack>
      </WidgetCard>
      {current && <ComponentDetail c={current} M={M} />}
      <WidgetCard title="Advisory watch" subtitle="Published advisories matched against the library versions we run now. A new match is flagged until Security reviews it.">
        <Table data={M.advisories} columns={advColumns} idKey="id" density="compact" verticalAlign="top" />
      </WidgetCard>
      <WidgetCard title="What this dashboard cannot show" subtitle="No findings does not mean not compromised">
        <VStack gap={3}>
          <List density="compact" hasDividers edge="flush">
            {D.advisory_limits.map((x) => <ListItem key={x} label={<Text>{x}</Text>} />)}
          </List>
          <CanCannot k="library" />
        </VStack>
      </WidgetCard>
      {go && <HStack gap={2}><Button label="Key rotation" onClick={() => go('keys')} /><Button label="Remediation tasks" variant="ghost" onClick={() => go('remediation')} /></HStack>}
    </VStack>
  );
}

// ---------- Security: key rotation ----------
export function KeysPage({ M }) {
  const columns = [
    { key: 'id', header: 'Long-term key', width: proportional(1), renderCell: (k) => <Text weight="semibold">{k.id}</Text> },
    {
      key: 'used', header: 'Used by', width: proportional(1.4),
      renderCell: (k) => (
        <VStack gap={1}>
          {k.components.map((c) => (
            <HStack key={c.id} gap={1} vAlign="center" wrap="wrap">
              <Text type="supporting">{c.id} · {c.name}</Text>
              <LibBadge status={c.status} />
            </HStack>
          ))}
        </VStack>
      ),
    },
    { key: 'gb', header: 'Traffic protected', width: pixel(130), align: 'end', renderCell: (k) => `${gb(k.gb_week)} GB/wk` },
    { key: 'rot', header: 'Last rotated', width: pixel(120), renderCell: (k) => fmtDate(k.last_rotated) },
    { key: 'owner', header: 'Owner', width: proportional(0.8) },
    { key: 'status', header: 'Status', width: pixel(120), renderCell: (k) => <KeyBadge status={k.status} /> },
  ];
  return (
    <VStack gap={6}>
      <Grid columns={{ minWidth: 220, max: 3, repeat: 'fit' }} gap={3}>
        <Stat label="Keys to rotate" value={M.keysToRotate.length} dot={M.keysToRotate.length ? 'error' : 'success'} note={`Used by an affected or unconfirmed component, last rotated before ${fmtDate(ADV.published)}`} />
        <Stat label="Traffic behind them" value={gb(M.cost.protectsGB)} unit="GB/week" note="What a recovered key could decrypt" />
        <Stat label="Rotated since the advisory" value={M.keys.filter((k) => k.status === 'rotated').length} dot="success" />
      </Grid>
      <WidgetCard title="Long-term keys of ML-KEM components" subtitle="Keys to rotate first, then by traffic protected. Rotate only after the library is updated, or the new key is exposed too.">
        <Table data={M.keys} columns={columns} idKey="id" density="compact" verticalAlign="top" hasHover />
      </WidgetCard>
    </VStack>
  );
}

// ---------- Migration: remediation ----------
export function RemediationPage({ M }) {
  const tracked = M.components.filter((c) => c.exposed);
  const trackerColumns = [
    {
      key: 'c', header: 'Component', width: proportional(1.4),
      renderCell: (c) => (
        <VStack gap={1}>
          <Text weight="semibold">{c.id} · {c.name}</Text>
          <Text type="supporting" color="secondary">{service(c.service).name} · {c.lib.name} {c.version}</Text>
        </VStack>
      ),
    },
    { key: 'u', header: '1 Update', width: pixel(120), renderCell: (c) => <TaskBadge status={c.steps.update} /> },
    { key: 'r', header: '2 Rotate key', width: pixel(120), renderCell: (c) => <TaskBadge status={c.steps.rotate} /> },
    { key: 'v', header: '3 Re-verify', width: pixel(120), renderCell: (c) => <TaskBadge status={c.steps.reverify} /> },
    { key: 'closed', header: 'Exposure', width: pixel(110), renderCell: (c) => (c.closed ? <Badge variant="success" label="Closed" /> : <Badge variant="warning" label="Open" />) },
  ];
  const taskColumns = [
    {
      key: 't', header: 'Task', width: proportional(1.4),
      renderCell: (t) => (
        <VStack gap={1}>
          <Text weight="semibold">{t.id} · {TASK_TYPE[t.type]}</Text>
          <HStack gap={1} wrap="wrap">
            <Text type="supporting" color="secondary">{t.component} · {t.componentName}</Text>
            {t.covered && <Token size="sm" color="purple" label={D.contract.short_name} />}
          </HStack>
          {t.note && <Text type="supporting" color="secondary">{t.note}</Text>}
        </VStack>
      ),
    },
    { key: 'owner', header: 'Owner', width: proportional(1) },
    { key: 'due', header: 'Due', width: pixel(110), renderCell: (t) => fmtDate(t.due) },
    { key: 'eff', header: 'Effort', width: pixel(90), align: 'end', renderCell: (t) => days(t.effort_days) },
    { key: 'out', header: 'Outage risk', width: pixel(110), renderCell: (t) => <LevelBadge level={t.outage_risk} /> },
    { key: 's', header: 'Status', width: pixel(120), renderCell: (t) => <TaskBadge status={t.shownStatus} /> },
  ];
  const e = M.effort;
  const share = 100 * e.remediationLeft / (e.remediationLeft + e.migrationLeft || 1);
  return (
    <VStack gap={6}>
      <Grid columns={{ minWidth: 380, max: 2, repeat: 'fit' }} gap={3}>
        <WidgetCard title="Unplanned work against the plan" subtitle="Effort in person-days, this scope">
          <VStack gap={3}>
            <MetadataList>
              <MetadataListItem label="Remediation added by the advisory">{days(e.remediationTotal)} ({days(e.remediationTotal - e.remediationLeft)} done)</MetadataListItem>
              <MetadataListItem label="Remediation still open">{days(e.remediationLeft)}</MetadataListItem>
              <MetadataListItem label="Planned migration work still open">{days(e.migrationLeft)}</MetadataListItem>
              <MetadataListItem label="Team capacity until the deadline">{days(e.capacityLeft)}</MetadataListItem>
            </MetadataList>
            <ProgressBar label="Share of open work that is remediation" value={share} variant="warning" hasValueLabel />
            <Text type="supporting" color="secondary">Remediation takes {round1(100 - 100 * e.migrationShare)} % of the team's time until the deadline, so the forecast counts the monthly gain at {round1(100 * e.migrationShare)} %.</Text>
          </VStack>
        </WidgetCard>
        <WidgetCard title="Will we meet the deadline?" subtitle={`${M.scopeLabel} · ${fmtDate(D.contract.deadline)}`}>
          <VStack gap={3}>
            <MetadataList>
              <MetadataListItem label="Reported score (algorithm only)">{round1(M.rawNow)}</MetadataListItem>
              <MetadataListItem label="Honest score today">{round1(M.now)} ({round1(M.deduction)} points not counted)</MetadataListItem>
              <MetadataListItem label="Forecast without the advisory">{round1(M.rawForecast)}</MetadataListItem>
              <MetadataListItem label="Forecast with remediation">
                <HStack gap={1.5} vAlign="center">
                  <StatusDot variant={TONE_DOT[DEADLINE_TONE[M.deadline]]} label={DEADLINE_WORD[M.deadline]} />
                  <Text>{round1(M.forecast)} · {DEADLINE_WORD[M.deadline]} (target {M.target})</Text>
                </HStack>
              </MetadataListItem>
              <MetadataListItem label="Points back from remediation">{round1(M.recovered)} of {round1(M.deduction)} (tasks due before the deadline, none blocked)</MetadataListItem>
              <MetadataListItem label="Devices replaced only after the deadline">{M.devices.filter((d) => d.afterDeadline).map((d) => `${d.id} (${d.unblocks || 'no date'})`).join(', ') || 'None'}</MetadataListItem>
            </MetadataList>
            <Text type="supporting" color="secondary">{D.rules.forecast_text}</Text>
          </VStack>
        </WidgetCard>
      </Grid>
      <WidgetCard title="Remediation per component" subtitle="Update the library, then rotate the key, then re-verify. Exposure is closed only when all three are done.">
        <Table data={tracked} columns={trackerColumns} idKey="id" density="compact" />
      </WidgetCard>
      <WidgetCard title="Remediation tasks" subtitle={`${M.openTasks.length} open · ${M.openTasks.filter((t) => t.overdue).length} overdue · ${M.openTasks.filter((t) => t.status === 'blocked').length} blocked`}>
        <Table data={M.tasks} columns={taskColumns} idKey="id" density="compact" verticalAlign="top" hasHover />
      </WidgetCard>
    </VStack>
  );
}

// ---------- CIO: advisory briefing (internal) ----------
export function BriefingPage({ M }) {
  const C = compute('customer', M.proposed);
  const agreementOpen = C.unresolved;
  const atRisk = C.deadline !== 'on';
  const outageSteps = M.openTasks.filter((t) => t.outage_risk !== 'low');
  const updated = M.components.filter((c) => c.steps.update === 'done').length;
  const rotated = M.keys.filter((k) => k.status === 'rotated').length;
  const verified = M.components.filter((c) => c.steps.reverify === 'done').length;
  const known = [
    `${ADV.title} (${ADV.id}, published ${fmtDate(ADV.published)}). ${ADV.plain}`,
    `${plural(M.components.filter((c) => c.exposed).length, 'component')} in this scope ran an affected or unconfirmed library on the advisory date.`,
    `${plural(M.unresolved.length, 'component')} still do: ${M.unresolved.map((c) => `${c.name} (${LIB_STATUS[c.status].label.toLowerCase()})`).join(', ') || 'none'}.`,
    `${plural(M.keysToRotate.length, 'long-term key')} still to rotate, protecting ${gb(M.cost.protectsGB)} GB/week.`,
  ];
  const done = [
    `Library updated on ${plural(updated, 'component')}.`,
    `${plural(rotated, 'key')} rotated since the advisory.`,
    `${plural(verified, 'component')} re-verified after the fix.`,
    ...M.underException.map((c) => `Interim measures on ${c.name} until it is updated: ${c.exception.interim}`),
  ];
  const tone = atRisk ? (C.deadline === 'off' ? 'red' : 'amber') : 'green';
  const B = D.budget;
  return (
    <VStack gap={6}>
      <Banner
        status="info"
        title="Internal only. Do not share outside the organisation."
        description={`Customer communication about the advisory goes through the CIO. Released to ${D.contract.short_name}: ${D.disclosure.released ? 'yes' : 'no'}.`}
        collapsible={false}
      />
      <WidgetCard title={`Does this put our commitment to ${D.contract.short_name} at risk?`} subtitle="Agreement scope, whatever scope is selected above">
        <HStack gap={4} vAlign="center" wrap="wrap">
          <StatusDot variant={TONE_DOT[tone]} label={atRisk ? 'Yes' : 'No'} />
          <Heading level={2}>{atRisk ? 'Yes, at risk' : 'Not at the moment'}</Heading>
        </HStack>
        <Text>
          The contract forecast is {round1(C.forecast)} against a target of {C.target} ({DEADLINE_WORD[C.deadline].toLowerCase()}).
          Without the advisory it would be {round1(C.rawForecast)}. {agreementOpen.length
            ? `${plural(agreementOpen.length, 'system')} serving ${D.contract.short_name} still need${agreementOpen.length === 1 ? 's' : ''} a fix: ${agreementOpen.map((c) => c.name).join(', ')}.`
            : `All systems serving ${D.contract.short_name} are fixed.`}
        </Text>
      </WidgetCard>
      <Grid columns={{ minWidth: 300, max: 3, repeat: 'fit' }} gap={3}>
        <WidgetCard title="What we know">
          <List density="compact" hasDividers edge="flush">{known.map((x) => <ListItem key={x} label={<Text type="supporting">{x}</Text>} />)}</List>
        </WidgetCard>
        <WidgetCard title="What has been done">
          <List density="compact" hasDividers edge="flush">{done.map((x) => <ListItem key={x} label={<Text type="supporting">{x}</Text>} />)}</List>
        </WidgetCard>
        <WidgetCard title="What we cannot determine">
          <List density="compact" hasDividers edge="flush">{D.advisory_limits.map((x) => <ListItem key={x} label={<Text type="supporting">{x}</Text>} />)}</List>
        </WidgetCard>
      </Grid>
      <Grid columns={{ minWidth: 380, max: 2, repeat: 'fit' }} gap={3}>
        <WidgetCard title="Steps that could cause customer-facing outages" subtitle="Open remediation with medium or high outage risk, and the window that avoids customer impact">
          {outageSteps.length ? (
            <List hasDividers edge="flush">
              {outageSteps.map((t) => (
                <ListItem
                  key={t.id}
                  align="start"
                  label={<Text weight="medium">{fmtDate(t.due)} · {TASK_TYPE[t.type]} on {t.componentName}</Text>}
                  description={
                    <VStack gap={1}>
                      <Text type="supporting">{t.customer_impact}</Text>
                      <Text type="supporting" color="secondary">Safe window: {t.window}{t.status === 'blocked' ? ` · Blocked: ${t.note}` : ''}</Text>
                    </VStack>
                  }
                  endContent={<LevelBadge level={t.outage_risk} prefix="Outage risk: " />}
                />
              ))}
            </List>
          ) : <Text color="secondary">No open step with outage risk.</Text>}
        </WidgetCard>
        <WidgetCard title={`Cost against the ${B.year} budget`} subtitle={B.note}>
          <VStack gap={3}>
            <MetadataList>
              <MetadataListItem label="PQC budget left (whole organisation)">{eur(M.cost.budgetLeft)} of {eur(B.pqc_budget_eur)}</MetadataListItem>
              <MetadataListItem label="Remediation cost so far (this scope)">{eur(M.cost.total - M.cost.left)}</MetadataListItem>
              <MetadataListItem label="Remediation still to pay (this scope)">{eur(M.cost.left)}</MetadataListItem>
              <MetadataListItem label="Left after remediation">{eur(M.cost.budgetLeft - M.cost.left)}</MetadataListItem>
              <MetadataListItem label="What it protects">{gb(M.cost.protectsGB)} GB/week behind keys still to rotate, and {plural(M.unresolved.length, 'system')} still to fix</MetadataListItem>
            </MetadataList>
            <ProgressBar label="Budget left used by remediation" value={M.cost.left} max={M.cost.budgetLeft} variant={M.cost.left > M.cost.budgetLeft ? 'error' : 'warning'} hasValueLabel />
          </VStack>
        </WidgetCard>
      </Grid>
      <WidgetCard title="Customer communication" subtitle={D.disclosure.note}>
        <VStack gap={2}>
          <HStack gap={2} vAlign="center">
            <Text weight="semibold">Released to the customer report:</Text>
            <Badge variant={D.disclosure.released ? 'success' : 'neutral'} label={D.disclosure.released ? 'Yes' : 'Not released'} />
          </HStack>
          <Text type="supporting" color="secondary">Draft statement for the CIO to approve:</Text>
          <Text>{D.disclosure.draft_statement}</Text>
          <Text type="supporting" color="secondary">To release it, the CIO sets "disclosure.released" to true in the data file. Only then does the customer report show it.</Text>
        </VStack>
      </WidgetCard>
    </VStack>
  );
}
