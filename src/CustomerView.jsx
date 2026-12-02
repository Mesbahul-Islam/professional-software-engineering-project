// Customer report page: what the CIO can show the largest customer.
// Always scoped to the agreement, honest about remaining HNDL exposure, no internal device names.
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Card } from '@astryxdesign/core/Card';
import { Banner } from '@astryxdesign/core/Banner';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import {
  D, gb, plural, round0, round1, fmtDate,
  STATUS_WORD, DEADLINE_WORD, DEADLINE_TONE, TONE_BANNER, TONE_DOT,
} from './model.js';
import { CanCannot, StepsList, TrendChart, ServicesTable } from './parts.jsx';

export default function CustomerView({ M }) {
  const c = D.contract;
  const tone = DEADLINE_TONE[M.deadline];
  const visibleSteps = M.steps.filter((s) => s.customer_visible !== false);
  // Plain, customer-facing summary of the same three checks as the team view.
  const summary = [
    M.forecast >= M.target
      ? `On track for the contract deadline (forecast ${round1(M.forecast)}, target ${M.target}).`
      : `Not yet on track for the contract deadline (forecast ${round1(M.forecast)}, target ${M.target}).`,
    M.exposureGB > 0
      ? `${gb(M.exposureGB)} GB/week of sensitive data on your services still uses classical encryption.`
      : 'No sensitive long-lived data on your services uses classical encryption.',
    M.openHigh.length ? `${plural(M.openHigh.length, 'security alert')} on your services is under investigation.` : null,
    // Sprint 3: vulnerability details only once the CIO has released them.
    M.unresolved.length && !D.disclosure.released ? 'Planned security maintenance on your services is still in progress.' : null,
    D.disclosure.released ? D.disclosure.draft_statement : null,
  ].filter(Boolean).join(' ');


  return (
    <VStack gap={6}>
      <Text color="secondary">
        Services covered by agreement {c.id}: {M.perService.map((s) => s.name).join(', ')}.
      </Text>

      {!D.disclosure.released && (
        <Banner
          status="info"
          title="Internal note, not part of the customer report"
          description="Details of the ML-KEM advisory are withheld from this report until the CIO releases them. The status and numbers stay honest."
          collapsible={false}
        />
      )}

      {M.proposed && (
        <Banner
          status="info"
          title="Includes the proposed contract change. This change is not yet agreed."
          description={c.proposed_change.summary}
          collapsible={false}
        />
      )}

      <Banner
        status={TONE_BANNER[M.status]}
        title={`Overall status for your services: ${STATUS_WORD[M.status]}`}
        description={summary}
        collapsible={false}
      />

      <Grid columns={{ minWidth: 240, max: 3 }} gap={4}>
        <Card>
          <VStack gap={2}>
            <Text color="secondary">Readiness today</Text>
            <HStack gap={2} vAlign="center">
              <Heading level={3} type="display-3">{round0(M.now)}</Heading>
              <Text color="secondary">/ 100, target {M.target}</Text>
            </HStack>
            <Text type="supporting" color="secondary">
              {M.change >= 0 ? '▲' : '▼'} {round1(Math.abs(M.change))} points this month
            </Text>
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Text color="secondary">Forecast at the deadline ({fmtDate(c.deadline)})</Text>
            <Heading level={3} type="display-3">{round1(M.forecast)}</Heading>
            <HStack gap={1.5} vAlign="center">
              <StatusDot variant={TONE_DOT[tone]} label={DEADLINE_WORD[M.deadline]} />
              <Text type="supporting">{DEADLINE_WORD[M.deadline]} · {M.daysLeft} days left</Text>
            </HStack>
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Text color="secondary">Sensitive data still on classical encryption</Text>
            <HStack gap={2} vAlign="center">
              <Heading level={3} type="display-3">{gb(M.exposureGB)}</Heading>
              <Text color="secondary">GB/week</Text>
            </HStack>
            <Text type="supporting" color="secondary">
              Data that stays valuable for a year or more and could be recorded now and decrypted later.
            </Text>
          </VStack>
        </Card>
      </Grid>

      <Grid columns={{ minWidth: 340, max: 2 }} gap={4}>
        <Card>
          <VStack gap={3}>
            <Heading level={3}>Readiness trend and forecast</Heading>
            <TrendChart M={M} />
          </VStack>
        </Card>
        <Card>
          <VStack gap={3}>
            <Heading level={3}>Your services</Heading>
            <ServicesTable M={M} isCustomer />
            <Text type="supporting" color="secondary">The mark on each bar is the contract target.</Text>
          </VStack>
        </Card>
      </Grid>

      <Grid columns={{ minWidth: 340, max: 2 }} gap={4}>
        <Card>
          <VStack gap={3}>
            <Heading level={3}>Upcoming work that touches your services</Heading>
            <StepsList steps={visibleSteps} customerWording />
          </VStack>
        </Card>
        <Card>
          <VStack gap={3}>
            <Heading level={3}>What these numbers can and cannot tell</Heading>
            <Text weight="semibold">Status</Text>
            <CanCannot k="status" />
            <Text weight="semibold">Readiness</Text>
            <CanCannot k="readiness" />
            <Text weight="semibold">Data on classical encryption</Text>
            <CanCannot k="hndl" />
          </VStack>
        </Card>
      </Grid>

      <Text type="supporting" color="secondary">All data on this page is synthetic and was produced for a course project.</Text>
    </VStack>
  );
}
