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
  const now = series[series.length - 1];
  const change = now - series[series.length - 2];
  const k = D.rules.forecast_months;
  const monthlyGain = (now - series[series.length - 1 - k]) / k;
  const daysLeft = daysBetween(D.meta.as_of, D.contract.deadline);
  const monthsLeft = daysLeft / 30.44;
  const forecast = Math.min(100, now + monthlyGain * monthsLeft);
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
  const devices = D.devices.filter((d) => deviceIds.includes(d.id)).map((d) => ({ ...d, covered: deviceCovered(d.id) }));
  const blockers = Object.entries(D.blockers).map(([code, b]) => ({
    code, ...b, devices: devices.filter((d) => d.blocker === code),
  })).filter((b) => b.devices.length).sort((a, b) => b.devices.length - a.devices.length);

  // Exceptions: agreement devices first (Sprint 2 priority), then soonest expiry.
  const exceptions = D.exceptions.filter((x) => deviceIds.includes(x.device)).map((x) => {
    const days = daysBetween(D.meta.as_of, x.expires);
    return { ...x, days, covered: deviceCovered(x.device) };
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
  const status = (deadline === 'off' || openHigh.length) ? 'red' : checks.every((c) => c.ok) ? 'green' : 'amber';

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
    now: s.readiness[s.readiness.length - 1],
    gain: s.readiness[s.readiness.length - 1] - s.readiness[s.readiness.length - 1 - k],
    fallback: conns.filter((c) => c.service === s.id).length,
    exposureGB: sum(exposed.filter((c) => c.service === s.id), 'gb_week'),
  }));

  return {
    scope, proposed, ids, target, series, now, change, monthlyGain, forecast, deadline, daysLeft, monthsLeft,
    conns, exposed, exposureGB, devices, blockers, exceptions, alerts, openAlerts, openHigh,
    checks, status, options, risks, notifications, steps, perService,
    scopeLabel: scope === 'org' ? 'Whole organisation' : `${D.contract.short_name} agreement` + (proposed ? ' (with proposed change)' : ''),
  };
}
