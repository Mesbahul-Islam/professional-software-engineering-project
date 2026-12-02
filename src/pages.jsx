// The dashboard pages. Each page is a Layout with a header (title + global controls)
// and content; the Overview also has a right-hand "Needs attention" rail
// (from the Astryx "Service Monitoring Dashboard" template).
import { Layout, LayoutHeader, LayoutContent, LayoutPanel, StackItem } from '@astryxdesign/core/Layout';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Token } from '@astryxdesign/core/Token';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { InfoTip } from '@astryxdesign/core/InfoTip';
import { Divider } from '@astryxdesign/core/Divider';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { List, ListItem } from '@astryxdesign/core/List';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { ArrowUpIcon, ArrowDownIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import {
  D, gb, round0, round1, sum, fmtDate, service, TASK_TYPE,
  STATUS_WORD, DEADLINE_WORD, DEADLINE_TONE, TONE_DOT, LEVEL_BADGE,
} from './model.js';
import {
  WidgetCard, ServicesTable, TrendChart, ExposureByServiceChart, Sparkline, ChecksList, CanCannot, StepsList, LevelBadge,
} from './parts.jsx';
import { AdvisoryBanner } from './advisory.jsx';
import {
  RisksList, NotificationRules, ProposedChange, Blockers, ExceptionsTable, HndlMatrix, ConnectionsTable, AlertsTable, TradeOff,
} from './widgets.jsx';

// ---------- Page frame ----------
export function Page({ title, subtitle, actions, rail, railLabel, lead, children }) {
  const isNarrow = useMediaQuery('(max-width: 1100px)');
  return (
    <Layout
      height="fill"
      header={
        <LayoutHeader padding={6} hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <HStack gap={6} vAlign="center" wrap="wrap">
              {lead}
              <VStack gap={0.5}>
                <Heading level={1}>{title}</Heading>
                <Text type="supporting" color="secondary">{subtitle}</Text>
              </VStack>
            </HStack>
            <HStack gap={3} vAlign="center" wrap="wrap">{actions}</HStack>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
            {children}
            {rail && isNarrow && <Card padding={0}>{rail}</Card>}
          </VStack>
        </LayoutContent>
      }
      end={rail && !isNarrow ? (
        <LayoutPanel width={360} padding={0} hasDivider role="complementary" label={railLabel} isScrollable>
          {rail}
        </LayoutPanel>
      ) : undefined}
    />
  );
}

// ---------- KPI tile ----------
function KpiTile({ area, label, dot, dotLabel, value, unit, delta, note, info, children }) {
  return (
    <Card padding={4}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          {dot && <StatusDot variant={dot} label={dotLabel || label} />}
          <StackItem size="fill">
            <HStack gap={1} vAlign="center">
              <Text type="label" color="secondary">{label}</Text>
              {info && <InfoTip label={`About ${label}`} content={info} />}
            </HStack>
          </StackItem>
          {area && <Token size="sm" label={area} />}
        </HStack>
        <HStack gap={2} vAlign="center">
          <Heading level={2}>{value}</Heading>
          {unit && <Text color="secondary">{unit}</Text>}
          {delta != null && (
            <HStack gap={1} vAlign="center">
              <Icon icon={delta >= 0 ? ArrowUpIcon : ArrowDownIcon} size="xsm" color={delta >= 0 ? 'success' : 'error'} />
              <Text type="supporting" color="secondary">{round1(Math.abs(delta))} this month</Text>
            </HStack>
          )}
        </HStack>
        {note && <Text type="supporting" color="secondary">{note}</Text>}
        {children}
      </VStack>
    </Card>
  );
}

// ---------- Rail ----------
function RailSection({ title, subtitle, badge, children }) {
  return (
    <VStack gap={0}>
      <VStack gap={1} padding={4}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill"><Heading level={3}>{title}</Heading></StackItem>
          {badge}
        </HStack>
        {subtitle && <Text type="supporting" color="secondary">{subtitle}</Text>}
      </VStack>
      <Divider />
      {children}
    </VStack>
  );
}

function AttentionRail({ M, go, role }) {
  const can = (page) => D.roles[role].pages.includes(page);
  const expiring = M.exceptions.filter((x) => x.days <= 30);
  const items = [
    ...M.advisories.filter((a) => a.isNewMatch).map((a) => ({
      id: a.id, level: a.severity === 'high' ? 'high' : 'medium', title: `New advisory ${a.id} matches our versions`,
      detail: `${a.title} · ${a.matches.map((c) => c.name).join(', ')} · not reviewed yet`, when: a.published, page: 'libraries',
    })),
    ...M.components.filter((c) => c.status === 'affected' && !c.exception).map((c) => ({
      id: c.id, level: 'high', title: `${c.name} runs an affected library`,
      detail: `${c.lib.name} ${c.version} · no accepted exception`, when: c.checked, page: 'libraries',
    })),
    ...M.openTasks.filter((t) => t.overdue || t.status === 'blocked').map((t) => ({
      id: t.id, level: t.status === 'blocked' ? 'medium' : 'high',
      title: `${TASK_TYPE[t.type]} on ${t.componentName} ${t.status === 'blocked' ? 'is blocked' : 'is overdue'}`,
      detail: `${t.owner}${t.note ? ` · ${t.note}` : ''}`, when: t.due, page: 'remediation',
    })),
    ...(M.keysToRotate.length ? [{
      id: 'keys', level: 'medium', title: `${M.keysToRotate.length} exposed keys not rotated yet`,
      detail: `${gb(M.cost.protectsGB)} GB/week protected by ${M.keysToRotate.map((k) => k.id).join(', ')}`, when: D.meta.as_of, page: 'keys',
    }] : []),
    ...M.openAlerts.map((a) => ({
      id: a.id, level: a.severity, title: `Downgrade on ${a.device} ↔ ${a.peer}`,
      detail: `${service(a.service).name} · ${a.changed}`, when: a.detected.slice(0, 10), page: 'alerts',
    })),
    ...expiring.map((x) => ({
      id: x.id, level: x.days < 0 ? 'high' : 'medium',
      title: x.days < 0 ? `Exception ${x.id} expired` : `Exception ${x.id} expires in ${x.days} days`,
      detail: `${x.device} · ${D.blockers[x.reason].label}`, when: x.expires, page: 'exceptions',
    })),
  ];
  // Each role only sees items for pages it can open (mock RBAC). The CIO gets every item,
  // pointed at the Advisory briefing, so she still hears about problems first.
  const visible = items
    .map((it) => (can(it.page) ? it : can('briefing') ? { ...it, page: 'briefing' } : null))
    .filter(Boolean);
  return (
    <VStack gap={0}>
      <RailSection
        title="Needs attention"
        subtitle="Advisory matches, remediation problems, open downgrade alerts and exceptions that need review"
        badge={<Badge variant={visible.length ? 'error' : 'neutral'} label={`${visible.length} open`} />}
      >
        {visible.length === 0 ? (
          <EmptyState title="All clear" description="Nothing needs attention in this scope." icon={<Icon icon={CheckCircleIcon} size="lg" color="success" />} isCompact />
        ) : (
          <List density="compact" hasDividers>
            {visible.map((it) => (
              <ListItem
                key={it.id}
                align="start"
                onClick={() => go(it.page)}
                startContent={<StatusDot variant={LEVEL_BADGE[it.level]} label={it.level} isPulsing={it.level === 'high'} />}
                label={<Text weight="medium">{it.title}</Text>}
                description={<Text type="supporting" color="secondary">{it.detail}</Text>}
                endContent={<Text type="supporting" color="secondary">{fmtDate(it.when)}</Text>}
              />
            ))}
          </List>
        )}
      </RailSection>
      {role === 'cio' && <>
      <Divider />
      <RailSection title="Sent to the CIO" subtitle={`Proactive notifications · next board report ${fmtDate(D.meta.next_board_report)}`}>
        <List density="compact" hasDividers>
          {M.notifications.map((n) => (
            <ListItem
              key={n.sent}
              align="start"
              startContent={<StatusDot variant={LEVEL_BADGE[n.severity]} label={n.severity} />}
              label={<Text weight="medium">{n.title}</Text>}
              description={
                <VStack gap={1}>
                  <Text type="supporting" color="secondary">{fmtDate(n.sent)} · {n.channel}</Text>
                  {n.affectsAgreement && <Token size="sm" color="purple" label={`Affects ${D.contract.short_name}`} />}
                </VStack>
              }
            />
          ))}
        </List>
      </RailSection>
      </>}
      {role !== 'sec' && <>
      <Divider />
      <RailSection title="Top risks" subtitle="In plain language, for the board">
        <List density="compact" hasDividers>
          {M.risks.map((r) => (
            <ListItem
              key={r.id}
              align="start"
              onClick={can('changes') ? () => go('changes') : undefined}
              label={<Text weight="medium">{r.title}</Text>}
              endContent={<LevelBadge level={r.severity} />}
            />
          ))}
        </List>
      </RailSection>
      </>}
    </VStack>
  );
}

// ---------- Overview (one per role, Sprint 3 mock RBAC) ----------
// Every role sees the shared overall status first, then the tiles, charts and tables for its own questions.
export function Overview({ M, go, role }) {
  const failing = M.checks.filter((c) => !c.ok).length;
  const high = M.conns.filter((c) => c.rating === 'high').length;
  const totalGB = sum(M.conns, 'gb_week');
  const history = M.series.map((v) => Number(round1(v)));
  const can = (page) => D.roles[role].pages.includes(page);
  const viewAll = (page, label = 'View all') => (can(page) ? <Button label={label} variant="secondary" size="sm" onClick={() => go(page)} /> : null);

  const tiles = {
    status: (
      <KpiTile
        key="status"
        label="Overall status"
        dot={TONE_DOT[M.status]}
        value={STATUS_WORD[M.status]}
        note={failing ? `${failing} of ${M.checks.length} checks fail` : 'All checks pass'}
        info={<VStack gap={2}><ChecksList checks={M.checks} /><Text type="supporting">{D.rules.status_text}</Text></VStack>}
      >
        <Text type="supporting" color="secondary">{M.checks.find((c) => !c.ok)?.text || 'On track and nothing exposed.'}</Text>
      </KpiTile>
    ),
    forecast: (
      <KpiTile
        key="forecast"
        label="Contract forecast"
        dot={TONE_DOT[DEADLINE_TONE[M.deadline]]}
        dotLabel={DEADLINE_WORD[M.deadline]}
        value={round1(M.forecast)}
        unit={`target ${M.target}`}
        note={`${DEADLINE_WORD[M.deadline]} · ${M.daysLeft} days to ${fmtDate(D.contract.deadline)} · ${round1(M.rawForecast)} without the advisory`}
        info={<CanCannot k="deadline" />}
      >
        <Sparkline data={[...history, Number(round1(M.forecast))]} />
      </KpiTile>
    ),
    readiness: (
      <KpiTile
        key="readiness"
        label="Readiness score"
        value={round1(M.now)}
        unit="/ 100"
        delta={M.change}
        note={M.deduction > 0
          ? `Reported ${round1(M.rawNow)}; ${round1(M.deduction)} points not counted while libraries are affected or unconfirmed`
          : `${M.devices.length} devices still on fallback`}
        info={<CanCannot k="readiness" />}
      >
        <Sparkline data={history} />
      </KpiTile>
    ),
    hndl: (
      <KpiTile
        key="hndl"
        label="HNDL exposure"
        dot={M.exposureGB > 0 ? 'error' : 'success'}
        value={gb(M.exposureGB)}
        unit="GB/week"
        note={`${M.conns.length} fallback connections · ${high} rated High`}
        info={<CanCannot k="hndl" />}
      >
        <ProgressBar label="Sensitive share of fallback traffic" isLabelHidden value={M.exposureGB} max={totalGB} variant="error" hasValueLabel />
      </KpiTile>
    ),
    libraries: (
      <KpiTile
        key="libraries"
        label="Affected or unconfirmed libraries"
        dot={M.unresolved.length ? 'error' : 'success'}
        value={M.unresolved.length}
        unit={`of ${M.components.length} components`}
        note={`${M.underException.length} under an accepted exception · ${M.advisories.filter((a) => a.isNewMatch).length} new advisory match`}
        info={<CanCannot k="library" />}
      />
    ),
    keys: (
      <KpiTile
        key="keys"
        label="Keys to rotate"
        dot={M.keysToRotate.length ? 'error' : 'success'}
        value={M.keysToRotate.length}
        note={`${gb(M.cost.protectsGB)} GB/week protected by keys not rotated since the advisory`}
      />
    ),
    remediation: (
      <KpiTile
        key="remediation"
        label="Open remediation"
        dot={M.openTasks.some((x) => x.overdue || x.status === 'blocked') ? 'warning' : 'success'}
        value={M.openTasks.length}
        unit="tasks"
        note={`${round1(M.effort.remediationLeft)} days left · ${M.openTasks.filter((x) => x.overdue).length} overdue · ${M.openTasks.filter((x) => x.status === 'blocked').length} blocked`}
      />
    ),
    budget: (
      <KpiTile
        key="budget"
        label="Budget after remediation"
        dot={M.cost.left > M.cost.budgetLeft ? 'error' : 'warning'}
        value={`€${Math.round((M.cost.budgetLeft - M.cost.left) / 1000)}k`}
        note={`€${Math.round(M.cost.left / 100) / 10}k of remediation still to pay from €${Math.round(M.cost.budgetLeft / 1000)}k left this year`}
      />
    ),
  };
  const TILES = {
    cio: ['status', 'forecast', 'readiness', 'budget'],
    pm: ['status', 'readiness', 'forecast', 'remediation'],
    sec: ['status', 'hndl', 'libraries', 'keys'],
  }[role];

  const trend = (
    <WidgetCard key="trend" title="Readiness trend and forecast" subtitle="Monthly score, weighted by data sensitivity" action={viewAll('readiness', 'Details')}>
      <TrendChart M={M} />
    </WidgetCard>
  );
  const byService = (
    <WidgetCard key="byService" title="Readiness by service" subtitle="Marker = contract target" action={viewAll('readiness', 'Details')}>
      <ServicesTable M={M} isCompact />
    </WidgetCard>
  );
  const traffic = (
    <WidgetCard key="traffic" title="Fallback traffic by service" subtitle="GB per week on classical key exchange, by HNDL rating">
      <ExposureByServiceChart M={M} />
    </WidgetCard>
  );
  const topConns = (
    <WidgetCard key="topConns" title="Highest-exposure connections" subtitle="Top 5 by HNDL rating, then weekly volume" action={viewAll('connections')}>
      <ConnectionsTable M={M} limit={5} />
    </WidgetCard>
  );
  const risks = (
    <WidgetCard key="risks" title={M.scope === 'customer' ? 'Top 3 risks to the contract' : 'Top 3 risks'} subtitle="Plain business language, with the decision needed" action={viewAll('changes', 'Details')}>
      <RisksList risks={M.risks} />
    </WidgetCard>
  );
  const blockers = (
    <WidgetCard key="blockers" title="What is blocking readiness" subtitle="Devices and components, grouped by cause" action={viewAll('readiness', 'Details')}>
      <Blockers M={M} />
    </WidgetCard>
  );
  const ROWS = {
    cio: [[trend, risks], [byService]],
    pm: [[trend, byService], [blockers]],
    sec: [[traffic, topConns]],
  }[role];
  const bannerLinks = { cio: 'briefing', pm: 'remediation', sec: 'libraries' }[role];

  return {
    rail: <AttentionRail M={M} go={go} role={role} />,
    content: (
      <VStack gap={6}>
        <AdvisoryBanner M={M} go={go} links={[bannerLinks]} />
        <Grid columns={{ minWidth: 340, max: 4, repeat: 'fit' }} gap={3}>
          {TILES.map((k) => tiles[k])}
        </Grid>
        {ROWS.map((row, i) => (
          <Grid key={i} columns={{ minWidth: 380, max: row.length, repeat: 'fit' }} gap={3}>{row}</Grid>
        ))}
      </VStack>
    ),
  };
}

// ---------- Detail pages ----------
export function ConnectionsPage({ M }) {
  return (
    <VStack gap={6}>
      <WidgetCard title="HNDL exposure matrix" subtitle={`Weekly volume on fallback · ${gb(M.exposureGB)} of ${gb(sum(M.conns, 'gb_week'))} GB/week is rated Medium or High`}>
        <HndlMatrix M={M} />
      </WidgetCard>
      <WidgetCard title="All fallback connections" subtitle="Every connection that still falls back to classical key exchange">
        <ConnectionsTable M={M} />
      </WidgetCard>
    </VStack>
  );
}

export function AlertsPage({ M }) {
  return (
    <VStack gap={6}>
      <WidgetCard title="Suspected downgrade attempts" subtitle={`${M.openAlerts.length} open · ${M.alerts.length} in this scope`}>
        {M.alerts.length ? <AlertsTable M={M} /> : <Text color="secondary">No downgrade alerts in this scope.</Text>}
      </WidgetCard>
      <WidgetCard title="Notification rules" subtitle="Who is told what, and how fast">
        <NotificationRules />
      </WidgetCard>
    </VStack>
  );
}

export function ReadinessPage({ M }) {
  return (
    <VStack gap={6}>
      <Grid columns={{ minWidth: 380, max: 2, repeat: 'fit' }} gap={3}>
        <WidgetCard title="Readiness trend and forecast" subtitle={D.rules.forecast_text}>
          <TrendChart M={M} />
        </WidgetCard>
        <WidgetCard title="Readiness by service" subtitle={D.rules.readiness_text}>
          <ServicesTable M={M} />
        </WidgetCard>
      </Grid>
      <WidgetCard title="What is blocking readiness" subtitle={`${M.devices.length} devices still on fallback, grouped by cause`}>
        <Blockers M={M} />
      </WidgetCard>
    </VStack>
  );
}

export function ExceptionsPage({ M }) {
  const expired = M.exceptions.filter((x) => x.days < 0).length;
  return (
    <WidgetCard
      title="Accepted fallback exceptions"
      subtitle={`${M.exceptions.length} exceptions · ${expired} expired · agreement devices first, then by expiry. An exception is accepted risk, not removed risk.`}
    >
      <ExceptionsTable M={M} />
    </WidgetCard>
  );
}

export function ChangesPage({ M }) {
  return (
    <VStack gap={6}>
      <Grid columns={{ minWidth: 380, max: 2, repeat: 'fit' }} gap={3}>
        <WidgetCard title="Planned steps" subtitle="Migration steps and their customer outage risk">
          <StepsList steps={M.steps} />
        </WidgetCard>
        <WidgetCard title={M.scope === 'customer' ? 'Top 3 risks to the contract' : 'Top 3 risks'} subtitle="Plain business language, with the decision needed">
          <RisksList risks={M.risks} />
        </WidgetCard>
      </Grid>
      <WidgetCard title="Should classical fallback be switched off?" subtitle="Where the roles disagree: what each option protects and costs">
        <TradeOff M={M} />
      </WidgetCard>
      {M.scope === 'customer' && (
        <WidgetCard title="Proposed contract change" subtitle={D.contract.proposed_change.status}>
          <ProposedChange />
        </WidgetCard>
      )}
    </VStack>
  );
}
