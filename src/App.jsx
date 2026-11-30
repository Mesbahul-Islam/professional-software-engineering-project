// App frame (from the Astryx "Side Nav" shell template): a left sidebar with the pages,
// and the selected page on the right. Global controls (scope, proposed change) sit in
// every page header. State lives in the URL (?page=…&scope=customer|org&proposed=1)
// so a link always opens the same picture.
import { useMemo, useState } from 'react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { NavIcon } from '@astryxdesign/core/NavIcon';
import { Icon } from '@astryxdesign/core/Icon';
import { Badge } from '@astryxdesign/core/Badge';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Switch } from '@astryxdesign/core/Switch';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import {
  ShieldCheckIcon, HomeIcon, DocumentChartBarIcon, ArrowsRightLeftIcon, BellAlertIcon,
  ChartBarIcon, ClipboardDocumentCheckIcon, CalendarDaysIcon, BeakerIcon,
} from '@heroicons/react/24/outline';
import { D, compute, fmtDate } from './model.js';
import { Page, Overview, ConnectionsPage, AlertsPage, ReadinessPage, ExceptionsPage, ChangesPage } from './pages.jsx';
import CustomerView from './CustomerView.jsx';

const PAGES = [
  { id: 'overview', label: 'Overview', icon: HomeIcon, section: 'Dashboards' },
  { id: 'customer', label: 'Customer report', icon: DocumentChartBarIcon, section: 'Dashboards' },
  { id: 'connections', label: 'Fallback connections', icon: ArrowsRightLeftIcon, section: 'Security' },
  { id: 'alerts', label: 'Downgrade alerts', icon: BellAlertIcon, section: 'Security' },
  { id: 'readiness', label: 'Readiness & blockers', icon: ChartBarIcon, section: 'Migration' },
  { id: 'exceptions', label: 'Exceptions', icon: ClipboardDocumentCheckIcon, section: 'Migration' },
  { id: 'changes', label: 'Planned changes & risks', icon: CalendarDaysIcon, section: 'Migration' },
];
const SECTIONS = ['Dashboards', 'Security', 'Migration'];

function readUrl() {
  const p = new URLSearchParams(window.location.search);
  const page = p.get('page') || (p.get('view') === 'customer' ? 'customer' : 'overview');
  return {
    page: PAGES.some((x) => x.id === page) ? page : 'overview',
    scope: p.get('scope') === 'org' ? 'org' : 'customer',
    proposed: p.get('proposed') === '1',
  };
}

function writeUrl(s) {
  const p = new URLSearchParams({ page: s.page, scope: s.scope });
  if (s.proposed) p.set('proposed', '1');
  window.history.replaceState(null, '', '?' + p.toString());
}

export default function App() {
  const [state, setState] = useState(readUrl);
  const update = (patch) => {
    const next = { ...state, ...patch };
    writeUrl(next);
    setState(next);
  };
  const go = (page) => update({ page });

  // The customer report is always scoped to the agreement.
  const scope = state.page === 'customer' ? 'customer' : state.scope;
  const M = useMemo(() => compute(scope, state.proposed), [scope, state.proposed]);
  const expired = M.exceptions.filter((x) => x.days < 0).length;

  // Small counts next to the nav items, like any CRM sidebar.
  const navEnd = {
    connections: <Text type="supporting" color="secondary">{M.conns.length}</Text>,
    alerts: M.openAlerts.length ? <Badge variant="error" label={String(M.openAlerts.length)} /> : null,
    exceptions: expired ? <Badge variant="warning" label={String(expired)} /> : null,
  };

  const current = PAGES.find((p) => p.id === state.page);
  const subtitle = `${D.meta.organisation} · data as of ${fmtDate(D.meta.as_of)} · ${M.scopeLabel}`;

  const controls = (
    <>
      {state.page !== 'customer' && (
        <SegmentedControl value={state.scope} onChange={(s) => update({ scope: s })} label="Scope">
          <SegmentedControlItem value="customer" label={`${D.contract.short_name} agreement`} />
          <SegmentedControlItem value="org" label="Whole organisation" />
        </SegmentedControl>
      )}
      <Switch label="Include proposed change" value={state.proposed} onChange={(on) => update({ proposed: on })} />
      {state.page === 'customer' && (
        <Button label="Print / save as PDF" variant="secondary" onClick={() => window.print()} />
      )}
    </>
  );

  let body;
  if (state.page === 'overview') {
    const o = Overview({ M, go });
    body = <Page title="Overview" subtitle={subtitle} actions={controls} rail={o.rail} railLabel="Needs attention">{o.content}</Page>;
  } else {
    const content = {
      customer: <CustomerView M={M} />,
      connections: <ConnectionsPage M={M} />,
      alerts: <AlertsPage M={M} />,
      readiness: <ReadinessPage M={M} />,
      exceptions: <ExceptionsPage M={M} />,
      changes: <ChangesPage M={M} />,
    }[state.page];
    const title = state.page === 'customer' ? `Post-quantum readiness for ${D.contract.short_name}` : current.label;
    body = <Page title={title} subtitle={subtitle} actions={controls}>{content}</Page>;
  }

  return (
    <AppShell
      contentPadding={0}
      sideNav={
        <SideNav
          collapsible
          header={
            <SideNavHeading
              heading="PQC Monitor"
              subheading={D.meta.organisation}
              icon={<NavIcon icon={<Icon icon={ShieldCheckIcon} size="sm" />} />}
            />
          }
          footer={
            <SideNavSection title="About" isHeaderHidden>
              <SideNavItem label={`Synthetic data · v${'3.1'}`} icon={BeakerIcon} isDisabled />
            </SideNavSection>
          }
        >
          {SECTIONS.map((section) => (
            <SideNavSection key={section} title={section}>
              {PAGES.filter((p) => p.section === section).map((p) => (
                <SideNavItem
                  key={p.id}
                  label={p.label}
                  icon={p.icon}
                  isSelected={state.page === p.id}
                  onClick={() => go(p.id)}
                  endContent={navEnd[p.id]}
                />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }
    >
      {body}
    </AppShell>
  );
}
