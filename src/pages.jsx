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
  D, gb, round0, round1, sum, fmtDate, service,
  STATUS_WORD, DEADLINE_WORD, DEADLINE_TONE, TONE_DOT, LEVEL_BADGE,
} from './model.js';
import {
  WidgetCard, ServicesTable, TrendChart, ExposureByServiceChart, Sparkline, ChecksList, CanCannot, StepsList, LevelBadge,
} from './parts.jsx';
import {
  RisksList, NotificationRules, ProposedChange, Blockers, ExceptionsTable, HndlMatrix, ConnectionsTable, AlertsTable, TradeOff,
} from './widgets.jsx';

// ---------- Page frame ----------
export function Page({ title, subtitle, actions, rail, railLabel, children }) {
  const isNarrow = useMediaQuery('(max-width: 1100px)');
  return (
    <Layout
      height="fill"
      header={
        <LayoutHeader padding={6} hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={0.5}>
              <Heading level={1}>{title}</Heading>
              <Text type="supporting" color="secondary">{subtitle}</Text>
            </VStack>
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

function AttentionRail({ M, go }) {
  const expiring = M.exceptions.filter((x) => x.days <= 30);
  const items = [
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
  return (
    <VStack gap={0}>
      <RailSection
        title="Needs attention"
        subtitle="Open downgrade alerts and exceptions that need review"
        badge={<Badge variant={items.length ? 'error' : 'neutral'} label={`${items.length} open`} />}
      >
        {items.length === 0 ? (
          <EmptyState title="All clear" description="Nothing needs attention in this scope." icon={<Icon icon={CheckCircleIcon} size="lg" color="success" />} isCompact />
        ) : (
          <List density="compact" hasDividers>
            {items.map((it) => (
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
      <Divider />
      <RailSection title="Top risks" subtitle="In plain language, for the board">
        <List density="compact" hasDividers>
          {M.risks.map((r) => (
            <ListItem
              key={r.id}
              align="start"
              onClick={() => go('changes')}
              label={<Text weight="medium">{r.title}</Text>}
              endContent={<LevelBadge level={r.severity} />}
            />
          ))}
        </List>
      </RailSection>
    </VStack>
  );
}

// ---------- Overview ----------
export function Overview({ M, go }) {
  const failing = M.checks.filter((c) => !c.ok).length;
  const high = M.conns.filter((c) => c.rating === 'high').length;
  const totalGB = sum(M.conns, 'gb_week');
  const history = M.series.map((v) => Number(round1(v)));
  return {
    rail: <AttentionRail M={M} go={go} />,
    content: (
      <VStack gap={6}>
        <Grid columns={{ minWidth: 340, max: 4, repeat: 'fit' }} gap={3}>
          <KpiTile
            label="Overall status"
            dot={TONE_DOT[M.status]}
            value={STATUS_WORD[M.status]}
            note={failing ? `${failing} of 3 checks fail` : 'All checks pass'}
            info={<VStack gap={2}><ChecksList checks={M.checks} /><Text type="supporting">{D.rules.status_text}</Text></VStack>}
          >
            <Text type="supporting" color="secondary">{M.checks.find((c) => !c.ok)?.text || 'On track and nothing exposed.'}</Text>
          </KpiTile>
          <KpiTile
            area="Executive"
            label="Contract forecast"
            dot={TONE_DOT[DEADLINE_TONE[M.deadline]]}
            dotLabel={DEADLINE_WORD[M.deadline]}
            value={round1(M.forecast)}
            unit={`target ${M.target}`}
            note={`${DEADLINE_WORD[M.deadline]} · ${M.daysLeft} days to ${fmtDate(D.contract.deadline)}`}
            info={<CanCannot k="deadline" />}
          >
            <Sparkline data={[...history, Number(round1(M.forecast))]} />
          </KpiTile>
          <KpiTile
            area="Project"
            label="Readiness score"
            value={round0(M.now)}
            unit="/ 100"
            delta={M.change}
            note={`${M.devices.length} devices still on fallback`}
            info={<CanCannot k="readiness" />}
          >
            <Sparkline data={history} />
          </KpiTile>
          <KpiTile
            area="Security"
            label="HNDL exposure"
            dot={M.exposureGB > 0 ? 'error' : 'success'}
            value={gb(M.exposureGB)}
            unit="GB/week"
            note={`${M.conns.length} fallback connections · ${high} rated High`}
            info={<CanCannot k="hndl" />}
          >
            <ProgressBar
              label="Sensitive share of fallback traffic"
              isLabelHidden
              value={M.exposureGB}
              max={totalGB}
              variant="error"
              hasValueLabel
            />
          </KpiTile>
        </Grid>

        <Grid columns={{ minWidth: 380, max: 2, repeat: 'fit' }} gap={3}>
          <WidgetCard title="Readiness trend and forecast" subtitle="Monthly score, weighted by data sensitivity">
            <TrendChart M={M} />
          </WidgetCard>
          <WidgetCard title="Fallback traffic by service" subtitle="GB per week on classical key exchange, by HNDL rating">
            <ExposureByServiceChart M={M} />
          </WidgetCard>
        </Grid>

        <Grid columns={{ minWidth: 380, max: 2, repeat: 'fit' }} gap={3}>
          <WidgetCard
            title="Highest-exposure connections"
            subtitle="Top 5 by HNDL rating, then weekly volume"
            action={<Button label="View all" variant="secondary" size="sm" onClick={() => go('connections')} />}
          >
            <ConnectionsTable M={M} limit={5} />
          </WidgetCard>
          <WidgetCard
            title="Readiness by service"
            subtitle="Marker = contract target"
            action={<Button label="Details" variant="secondary" size="sm" onClick={() => go('readiness')} />}
          >
            <ServicesTable M={M} isCompact />
          </WidgetCard>
        </Grid>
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
