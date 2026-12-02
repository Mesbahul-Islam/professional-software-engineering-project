// Calculations for the PQC dashboard. Every number on screen comes from here.
// The single source of truth is dashboard/pqc-data.json (shared with the plain-HTML v2.0 dashboard).
import D from '../dashboard/pqc-data.json';

export { D };

// ---------- small helpers ----------
export const sum = (list, key) => list.reduce((a, x) => a + x[key], 0);
export const round0 = (n) => String(Math.round(n));
export const round1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
export const gb = (n) => n.toFixed(2);
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const SEVERITY_RANK = { high: 0, medium: 1, low: 2 };
export const STATUS_WORD = { green: 'GREEN', amber: 'AMBER', red: 'RED' };
export const DEADLINE_WORD = { on: 'On track', risk: 'At risk', off: 'Off track' };
export const DEADLINE_TONE = { on: 'green', risk: 'amber', off: 'red' };

// Astryx variants for our three tones and three levels.
export const TONE_BANNER = { green: 'success', amber: 'warning', red: 'error' };
export const TONE_DOT = { green: 'success', amber: 'warning', red: 'error' };
export const LEVEL_BADGE = { high: 'error', medium: 'warning', low: 'success' };

function toDate(s) { return new Date(s.slice(0, 10) + 'T00:00:00'); }
export function daysBetween(a, b) { return Math.round((toDate(b) - toDate(a)) / 86400000); }
export function fmtDate(s) { return toDate(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
export function fmtLife(y) { return y < 0.1 ? 'days' : y < 1 ? 'months' : plural(y, 'year'); }
export function service(id) { return D.services.find((s) => s.id === id); }
export function capitalize(s) { return s[0].toUpperCase() + s.slice(1); }

// HNDL rating of one fallback connection (rule text: rules.hndl_text).
export function hndlRating(c) {
  if (c.sensitivity === 'high' && c.lifetime_years >= 5) return 'high';
  if (c.sensitivity === 'high' || (c.sensitivity === 'medium' && c.lifetime_years >= 1)) return 'medium';
  return 'low';
}

// ---------- Sprint 3: ML-KEM libraries, advisories, keys and remediation ----------
// Rule text: rules.library_text. Versions are compared as dotted numbers (2.4.1 < 2.10.0).
export const ADV = D.advisories.find((a) => a.id === D.meta.active_advisory);
export const LIB_STATUS = {
  affected: { label: 'Affected', badge: 'error' },
  unconfirmed: { label: 'Unconfirmed', badge: 'warning' },
  fixed: { label: 'Fixed', badge: 'success' },
  'not-affected': { label: 'Not affected', badge: 'neutral' },
};
export const KEY_STATUS = {
  rotate: { label: 'Rotate', badge: 'error' },
  rotated: { label: 'Rotated', badge: 'success' },
  'not-exposed': { label: 'Not exposed', badge: 'neutral' },
};
export const TASK_STATUS = {
  done: { label: 'Done', badge: 'success' },
  'in-progress': { label: 'In progress', badge: 'info' },
  todo: { label: 'To do', badge: 'neutral' },
  blocked: { label: 'Blocked', badge: 'error' },
  overdue: { label: 'Overdue', badge: 'error' },
  'n/a': { label: 'Not needed', badge: 'neutral' },
};
export const TASK_TYPE = { update: 'Update library', rotate: 'Rotate key', reverify: 'Re-verify' };

function cmpVersion(a, b) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}
export function inRange(version, entry) {
  return cmpVersion(version, entry.introduced) >= 0 && (entry.fixed == null || cmpVersion(version, entry.fixed) < 0);
}
export function library(id) { return D.libraries.find((l) => l.id === id) || { id, name: id }; }

function taskInfo(t) {
  const overdue = t.status !== 'done' && t.due < D.meta.as_of;
  return { ...t, overdue, shownStatus: overdue && t.status !== 'blocked' ? 'overdue' : t.status };
}

// One component that does ML-KEM, with its advisory status, key status and remediation.
function componentInfo(c, agreement) {
  const entry = ADV.affects.find((a) => a.library === c.library);
  let status = 'not-affected';
  if (entry) {
    if (entry.unconfirmed) status = 'unconfirmed';
    else if (inRange(c.version, entry)) status = 'affected';
    else if (inRange(c.version_at_advisory, entry)) status = 'fixed';
  }
  const exposed = status !== 'not-affected';
  const key = D.keys.find((k) => k.id === c.key);
  const rotated = key.last_rotated >= ADV.published && (status === 'fixed');
  const keyStatus = !exposed ? 'not-exposed' : rotated ? 'rotated' : 'rotate';
  const tasks = D.remediation_tasks.filter((t) => t.component === c.id).map(taskInfo);
  const step = (type) => {
    const t = tasks.find((x) => x.type === type);
    return t ? t.shownStatus : exposed ? 'todo' : 'n/a';
  };
  // Other advisories that match the version running now (the "advisory watch").
  const watch = D.advisories.filter((a) => a.id !== ADV.id && a.affects.some((e) => e.library === c.library && (e.unconfirmed || inRange(c.version, e))));
  return {
    ...c,
    lib: library(c.library),
    status,
    exposed,
    notReady: status === 'affected' || status === 'unconfirmed',
    key,
    keyStatus,
    tasks,
    steps: { update: step('update'), rotate: step('rotate'), reverify: step('reverify') },
    closed: exposed && tasks.length > 0 && tasks.every((t) => t.status === 'done'),
    watch,
    exception: D.exceptions.find((x) => x.component === c.id) || null,
    covered: agreement.includes(c.service),
  };
}

// "Q2 2028", "Feb 2027", "15 Dec 2026" -> last day of that period (for deadline checks).
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function unblockDate(s) {
  if (!s) return null;
  const year = Number(s.match(/\d{4}/)[0]);
  const q = s.match(/Q(\d)/);
  const m = MONTHS.findIndex((x) => s.toLowerCase().includes(x));
  const month = q ? Number(q[1]) * 3 : m + 1;
  return new Date(year, month, 0).toISOString().slice(0, 10);
}

// Services covered by the customer agreement (optionally with the proposed change).
function agreementIds(proposed) {
  const ids = [...D.contract.covered_services];
  if (proposed) D.contract.proposed_change.adds_services.forEach((id) => { if (!ids.includes(id)) ids.push(id); });
  return ids;
}

// Build the whole model for one scope ('customer' or 'org').
export function compute(scope, proposed) {
  const agreement = agreementIds(proposed);
  const ids = scope === 'org' ? D.services.map((s) => s.id) : agreement;
  const inScope = (svc) => ids.includes(svc);
  const services = D.services.filter((s) => inScope(s.id));
  const target = D.contract.required_readiness;

  // Readiness: services weighted by connection volume.
  const totalWeight = sum(services, 'weight');
  const series = D.readiness_months.map((m, i) =>
    services.reduce((a, s) => a + s.weight * s.readiness[i], 0) / totalWeight);
  const rawNow = series[series.length - 1];
  const k = D.rules.forecast_months;
  const monthlyGain = (rawNow - series[series.length - 1 - k]) / k;
  const daysLeft = daysBetween(D.meta.as_of, D.contract.deadline);
  const monthsLeft = daysLeft / 30.44;

  // Sprint 3: ML-KEM components, honest readiness and remediation.
  const allComponents = D.components.map((c) => componentInfo(c, agreement));
  const components = allComponents.filter((c) => inScope(c.service));
  const openFix = (c) => c.tasks.filter((t) => t.status !== 'done');
  // Points of one service that do not count while its library is affected or unconfirmed,
  // and the part that comes back before the deadline (all open tasks due before it, none blocked).
  const svcPoints = (s) => {
    const list = allComponents.filter((c) => c.service === s.id && c.notReady);
    const recoverable = list.filter((c) => openFix(c).length && openFix(c).every((t) => t.status !== 'blocked' && t.due <= D.contract.deadline));
    return {
      deduction: Math.min(s.readiness[s.readiness.length - 1], 100 * sum(list, 'connections') / s.connections),
      recoverable: 100 * sum(recoverable, 'connections') / s.connections,
    };
  };
  const weighted = (fn) => services.reduce((a, s) => a + s.weight * fn(s), 0) / totalWeight;
  const deduction = weighted((s) => svcPoints(s).deduction);
  const recovered = weighted((s) => Math.min(svcPoints(s).deduction, svcPoints(s).recoverable));
  const now = rawNow - deduction;
  const change = now - series[series.length - 2];

  const tasks = components.flatMap((c) => c.tasks.map((t) => ({ ...t, componentName: c.name, service: c.service, covered: c.covered })))
    .sort((a, b) => a.due.localeCompare(b.due));
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const migrationSteps = D.planned_steps.filter((p) => !p.is_proposal && p.services.some(inScope) && p.date >= D.meta.as_of);
  const capacityLeft = D.meta.team_capacity_days_per_month * monthsLeft;
  const effort = {
    remediationTotal: sum(tasks, 'effort_days'),
    remediationLeft: sum(openTasks, 'effort_days'),
    migrationLeft: sum(migrationSteps, 'effort_days'),
    capacityLeft,
  };
  effort.migrationShare = Math.max(0, 1 - effort.remediationLeft / capacityLeft);
  const rawForecast = Math.min(100, rawNow + monthlyGain * monthsLeft);
  const forecast = Math.min(100, now + recovered + monthlyGain * monthsLeft * effort.migrationShare);
  const deadline = forecast >= target ? 'on' : forecast >= target - D.rules.at_risk_margin ? 'risk' : 'off';

  // Fallback connections and HNDL exposure.
  const deviceCovered = (id) => D.fallback_connections.some((c) => c.device === id && agreement.includes(c.service));
  const conns = D.fallback_connections.filter((c) => inScope(c.service)).map((c) => ({
    ...c,
    rating: hndlRating(c),
    exception: D.exceptions.find((x) => x.device === c.device) || null,
  })).sort((a, b) => SEVERITY_RANK[a.rating] - SEVERITY_RANK[b.rating] || b.gb_week - a.gb_week);
  const exposed = conns.filter((c) => c.rating !== 'low');
  const exposureGB = sum(exposed, 'gb_week');

  // Devices on fallback in scope, grouped by blocker.
  const deviceIds = [...new Set(conns.map((c) => c.device))];
  const devices = D.devices.filter((d) => deviceIds.includes(d.id)).map((d) => ({
    ...d, covered: deviceCovered(d.id), afterDeadline: d.unblocks ? unblockDate(d.unblocks) > D.contract.deadline : true,
  }));
  const blockers = Object.entries(D.blockers).map(([code, b]) => ({
    code, ...b, devices: devices.filter((d) => d.blocker === code),
  })).filter((b) => b.devices.length).sort((a, b) => b.devices.length - a.devices.length);

  // Component blockers (Sprint 3): affected or unconfirmed library, key not rotated yet.
  const componentBlockers = [
    { code: 'affected-library', items: components.filter((c) => c.status === 'affected') },
    { code: 'unconfirmed-library', items: components.filter((c) => c.status === 'unconfirmed') },
    { code: 'unrotated-key', items: components.filter((c) => c.status === 'fixed' && c.keyStatus === 'rotate') },
  ].map((b) => ({ ...b, ...D.blockers[b.code] })).filter((b) => b.items.length);

  // Exceptions: agreement devices first (Sprint 2 priority), then soonest expiry.
  // Sprint 3: an exception can also cover a component that cannot be patched yet.
  const exceptions = D.exceptions.filter((x) => deviceIds.includes(x.device) || components.some((c) => c.id === x.component)).map((x) => {
    const days = daysBetween(D.meta.as_of, x.expires);
    const comp = x.component ? components.find((c) => c.id === x.component) : null;
    return {
      ...x, days,
      target: comp ? comp.name : x.device,
      covered: comp ? comp.covered : deviceCovered(x.device),
    };
  }).sort((a, b) => (b.covered - a.covered) || (a.days - b.days));

  // Downgrade alerts.
  const alerts = D.alerts.filter((a) => inScope(a.service))
    .sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  const openAlerts = alerts.filter((a) => a.status === 'open');
  const openHigh = openAlerts.filter((a) => a.severity === 'high');

  // Overall status (rule text: rules.status_text).
  const checks = [
    forecast >= target
      ? { ok: true, text: `Forecast ${round1(forecast)} reaches the contract target of ${target}` }
      : { ok: false, text: `Forecast ${round1(forecast)} is below the contract target of ${target}` },
    exposureGB === 0
      ? { ok: true, text: 'No sensitive, long-lived data on classical fallback' }
      : { ok: false, text: `${gb(exposureGB)} GB/week of sensitive, long-lived data still on classical fallback (accepted exceptions included)` },
    openHigh.length === 0
      ? { ok: true, text: 'No open high-severity downgrade alert' }
      : { ok: false, text: plural(openHigh.length, 'open high-severity downgrade alert') },
  ];

  // Sprint 3 checks: no affected or unconfirmed library, no exposed key left unrotated.
  const unresolved = components.filter((c) => c.notReady);
  const underException = unresolved.filter((c) => c.exception);
  const affectedNoException = components.filter((c) => c.status === 'affected' && !c.exception);
  const keyMap = new Map();
  components.forEach((c) => {
    const k = keyMap.get(c.key.id) || { ...c.key, components: [], status: 'not-exposed' };
    k.components.push(c);
    if (c.keyStatus === 'rotate' || (c.keyStatus === 'rotated' && k.status === 'not-exposed')) k.status = c.keyStatus;
    keyMap.set(c.key.id, k);
  });
  const KEY_RANK = { rotate: 0, rotated: 1, 'not-exposed': 2 };
  const keys = [...keyMap.values()].sort((a, b) => KEY_RANK[a.status] - KEY_RANK[b.status] || b.gb_week - a.gb_week);
  const keysToRotate = keys.filter((x) => x.status === 'rotate');
  checks.push(
    unresolved.length === 0
      ? { ok: true, text: 'No component runs an affected or unconfirmed ML-KEM library' }
      : { ok: false, text: `${plural(unresolved.length, 'component')} still run an affected or unconfirmed ML-KEM library` + (underException.length ? ` (${underException.length} under an accepted exception)` : '') },
    keysToRotate.length === 0
      ? { ok: true, text: 'Every exposed long-term key has been rotated' }
      : { ok: false, text: `${plural(keysToRotate.length, 'exposed long-term key')} not rotated yet (${gb(sum(keysToRotate, 'gb_week'))} GB/week protected by them)` },
  );
  const status = (deadline === 'off' || openHigh.length || affectedNoException.length) ? 'red' : checks.every((c) => c.ok) ? 'green' : 'amber';

  // Advisory watch: published advisories and which in-scope components they match now.
  const advisories = D.advisories.map((a) => {
    const matches = components.filter((c) => a.affects.some((e) => e.library === c.library && (e.unconfirmed || inRange(c.version, e))));
    const everMatched = components.filter((c) => a.affects.some((e) => e.library === c.library && (e.unconfirmed || inRange(c.version_at_advisory, e))));
    return { ...a, matches, everMatched, isNewMatch: !a.reviewed && matches.length > 0 };
  }).sort((a, b) => b.published.localeCompare(a.published));

  // Remediation cost against the (organisation-wide) budget.
  const B = D.budget;
  const cost = {
    total: sum(tasks, 'cost_eur'),
    left: sum(openTasks, 'cost_eur'),
    budgetLeft: B.pqc_budget_eur - B.spent_eur - B.committed_eur,
    protectsGB: sum(keysToRotate, 'gb_week'),
  };

  // Fallback trade-off: what each option would protect and cost.
  const total = D.meta.monitoring_points_total;
  function option(label, offIds) {
    const off = new Set(offIds);
    const lost = devices.filter((d) => off.has(d.id)).reduce((a, d) => a + d.monitoring_points, 0);
    const hit = [...new Set(conns.filter((c) => off.has(c.device)).map((c) => c.service))]
      .map(service).filter((s) => s.customer_facing).map((s) => s.name);
    return {
      id: label,
      label,
      exposureGB: sum(exposed.filter((c) => !off.has(c.device)), 'gb_week'),
      devicesOff: off.size,
      coverage: 100 * (total - lost) / total,
      customerServices: hit,
    };
  }
  const highDevices = [...new Set(conns.filter((c) => c.rating === 'high').map((c) => c.device))];
  const options = [
    option('Keep fallback as it is', []),
    option('Switch off only where data is rated HIGH', highDevices),
    option('Switch off everywhere', deviceIds),
  ];

  // Risks, notifications and planned steps.
  const risks = D.risks.filter((r) => r.scopes.includes(scope))
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]).slice(0, 3);
  const notifications = D.notifications.map((n) => ({
    ...n,
    affectsAgreement: n.services.some((s) => agreement.includes(s)),
    ageDays: daysBetween(n.sent, D.meta.as_of),
  }));
  const steps = D.planned_steps.filter((p) => p.services.some(inScope))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Per-service rows (customer view).
  const perService = services.map((s) => ({
    ...s,
    rawNow: s.readiness[s.readiness.length - 1],
    deduction: svcPoints(s).deduction,
    now: s.readiness[s.readiness.length - 1] - svcPoints(s).deduction,
    gain: s.readiness[s.readiness.length - 1] - s.readiness[s.readiness.length - 1 - k],
    fallback: conns.filter((c) => c.service === s.id).length,
    exposureGB: sum(exposed.filter((c) => c.service === s.id), 'gb_week'),
  }));

  return {
    scope, proposed, ids, target, series, now, change, monthlyGain, forecast, deadline, daysLeft, monthsLeft,
    conns, exposed, exposureGB, devices, blockers, exceptions, alerts, openAlerts, openHigh,
    checks, status, options, risks, notifications, steps, perService,
    rawNow, rawForecast, deduction, recovered, components, allComponents, componentBlockers, unresolved, underException,
    keys, keysToRotate, tasks, openTasks, effort, cost, advisories, migrationSteps,
    scopeLabel: scope === 'org' ? 'Whole organisation' : `${D.contract.short_name} agreement` + (proposed ? ' (with proposed change)' : ''),
  };
}
