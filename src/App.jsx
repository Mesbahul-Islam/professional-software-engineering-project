// App frame (from the Astryx "Side Nav" shell template): a left sidebar with the pages,
// and the selected page on the right. Global controls (scope, proposed change) sit in
// every page header. State lives in the URL (?role=…&page=…&scope=customer|org&proposed=1)
// so a link always opens the same picture.
// Sprint 3: mock role-based views. Each view (Executive Summary, Project Status, Security Status)
// only shows the pages in roles.<id>.pages. A "Dashboard" dropdown in every page header switches
// between the views; there is no sign-in. Without ?role= the Executive Summary opens.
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
  CpuChipIcon, KeyIcon, WrenchScrewdriverIcon, MegaphoneIcon, BriefcaseIcon, ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';
import { D, compute, fmtDate } from './model.js';
import { Page, Overview, ConnectionsPage, AlertsPage, ReadinessPage, ExceptionsPage, ChangesPage } from './pages.jsx';
import CustomerView from './CustomerView.jsx';
import { Selector } from '@astryxdesign/core/Selector';
import { LibrariesPage, KeysPage, RemediationPage, BriefingPage } from './advisory.jsx';

const PAGES = [
  { id: 'overview', label: 'Overview', icon: HomeIcon, section: 'Dashboards' },
  { id: 'customer', label: 'Customer report', icon: DocumentChartBarIcon, section: 'Dashboards' },
  { id: 'briefing', label: 'Advisory briefing', icon: MegaphoneIcon, section: 'Dashboards' },
  { id: 'connections', label: 'Fallback connections', icon: ArrowsRightLeftIcon, section: 'Security' },
  { id: 'alerts', label: 'Downgrade alerts', icon: BellAlertIcon, section: 'Security' },
  { id: 'libraries', label: 'ML-KEM libraries', icon: CpuChipIcon, section: 'Security' },
  { id: 'keys', label: 'Key rotation', icon: KeyIcon, section: 'Security' },
  { id: 'readiness', label: 'Readiness & blockers', icon: ChartBarIcon, section: 'Migration' },
  { id: 'remediation', label: 'Remediation', icon: WrenchScrewdriverIcon, section: 'Migration' },
  { id: 'exceptions', label: 'Exceptions', icon: ClipboardDocumentCheckIcon, section: 'Migration' },
  { id: 'changes', label: 'Planned changes & risks', icon: CalendarDaysIcon, section: 'Migration' },
];
const SECTIONS = ['Dashboards', 'Security', 'Migration'];

const ROLE_IDS = ['cio', 'pm', 'sec'];
const ROLE_ICONS = { cio: BriefcaseIcon, pm: ClipboardDocumentListIcon, sec: ShieldCheckIcon };

function allowed(role, page) {
  return Boolean(role) && D.roles[role].pages.includes(page);
}

function readUrl() {
  const p = new URLSearchParams(window.location.search);
  const role = ROLE_IDS.includes(p.get('role')) ? p.get('role') : 'cio';
  const page = p.get('page') || (p.get('view') === 'customer' ? 'customer' : 'overview');
  return {
    role,
    page: allowed(role, page) ? page : 'overview',
    scope: p.get('scope') === 'org' ? 'org' : 'customer',
    proposed: p.get('proposed') === '1',
  };
}

function writeUrl(s) {
  const p = new URLSearchParams({ role: s.role, page: s.page, scope: s.scope });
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
  const go = (page) => update({ page: allowed(state.role, page) ? page : 'overview' });
  // Switch to another role's view; stay on the same page if that role may open it.
  const switchRole = (role) => update({ role, page: allowed(role, state.page) ? state.page : 'overview' });

  // The customer report is always scoped to the agreement.
  const scope = state.page === 'customer' ? 'customer' : state.scope;
  const M = useMemo(() => compute(scope, state.proposed), [scope, state.proposed]);
  const expired = M.exceptions.filter((x) => x.days < 0).length;

  // Small counts next to the nav items, like any CRM sidebar.
  const navEnd = {
    connections: <Text type="supporting" color="secondary">{M.conns.length}</Text>,
    alerts: M.openAlerts.length ? <Badge variant="error" label={String(M.openAlerts.length)} /> : null,
    exceptions: expired ? <Badge variant="warning" label={String(expired)} /> : null,
    libraries: M.unresolved.length || M.advisories.some((a) => a.isNewMatch)
      ? <Badge variant="error" label={String(M.unresolved.length + M.advisories.filter((a) => a.isNewMatch).length)} /> : null,
    keys: M.keysToRotate.length ? <Badge variant="error" label={String(M.keysToRotate.length)} /> : null,
    remediation: M.openTasks.length ? <Text type="supporting" color="secondary">{M.openTasks.length}</Text> : null,
  };

  const role = D.roles[state.role];
  const pages = PAGES.filter((p) => role.pages.includes(p.id))
    .map((p) => (p.id === 'overview' ? { ...p, label: role.section } : p));
  const current = pages.find((p) => p.id === state.page);
  const subtitle = `${D.meta.organisation} · data as of ${fmtDate(D.meta.as_of)} · ${M.scopeLabel}`;

  // The view switch sits left of the page title, large and labelled, so it is the first thing seen.
  const viewSwitch = (
    <Selector
      label="Dashboard"
      size="lg"
      variant="secondary"
      value={state.role}
      onChange={(r) => r && switchRole(r)}
      startIcon={ROLE_ICONS[state.role]}
      options={ROLE_IDS.map((r) => ({ value: r, label: D.roles[r].section, description: D.roles[r].label, icon: ROLE_ICONS[r] }))}
    />
  );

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
    const o = Overview({ M, go, role: state.role });
    body = <Page title={role.section} subtitle={subtitle} actions={controls} rail={o.rail} railLabel="Needs attention" lead={viewSwitch}>{o.content}</Page>;
  } else {
    const content = {
      customer: <CustomerView M={M} />,
      connections: <ConnectionsPage M={M} />,
      alerts: <AlertsPage M={M} />,
      readiness: <ReadinessPage M={M} />,
      exceptions: <ExceptionsPage M={M} />,
      changes: <ChangesPage M={M} />,
      libraries: <LibrariesPage M={M} go={go} />,
      keys: <KeysPage M={M} />,
      remediation: <RemediationPage M={M} />,
      briefing: <BriefingPage M={M} />,
    }[state.page];
    const title = state.page === 'customer' ? `Post-quantum readiness for ${D.contract.short_name}` : current.label;
    body = <Page title={title} subtitle={subtitle} actions={controls} lead={viewSwitch}>{content}</Page>;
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
              subheading={`${role.section} · ${role.label}`}
              icon={<NavIcon icon={<Icon icon={ShieldCheckIcon} size="sm" />} />}
            />
          }
          footer={
            <SideNavSection title="About" isHeaderHidden>
              <SideNavItem label={`Synthetic data · v${D.meta.dashboard_version}`} icon={BeakerIcon} isDisabled />
            </SideNavSection>
          }
        >
          {SECTIONS.filter((section) => pages.some((p) => p.section === section)).map((section) => (
            <SideNavSection key={section} title={section}>
              {pages.filter((p) => p.section === section).map((p) => (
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
