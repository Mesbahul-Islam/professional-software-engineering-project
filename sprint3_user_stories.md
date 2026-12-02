# Sprint 3 User Stories: PQC Migration Dashboard

Updated from the Sprint 3 persona cards, after the timing side-channel advisory for ML-KEM libraries. Nothing may be communicated outside the organization, and all customer communication goes through Emma.

## Sarah, Security Officer

1. As a security officer, I want to see which of the customer's connections still use classical fallback, so that I know what is quantum-vulnerable in the services we show them.
2. As a security officer, I want the dashboard never to show "green" while HNDL exposure, an affected ML-KEM library or an unrotated key remains, so that I am not given false assurance.
3. As a security officer, I want to see the ML-KEM library and version used by each component, and whether it is affected by the advisory, so that I know whether the libraries protecting our PQC connections are safe.
4. As a security officer, I want the advisory status and key rotation status of each component shown with evidence (dependency file, version, advisory checked and when), so that I can trust and verify what the dashboard says.
5. As a security officer, I want to see which long-term keys are used by affected components, how much traffic each protects and when it was last rotated, so that I can prioritise rotation.
6. As a security officer, I want the dashboard to state what it cannot show (whether timing measurements were taken, or whether a key was already recovered), so that nobody reads "no findings" as "not compromised".
7. As a security officer, I want to be flagged when a new advisory matches a library or version we use, so that I notice the next one sooner.
8. As a security officer, I want to track library updates, key rotation and re-verification per component through to completion, so that I know when exposure has really closed.
9. As a security officer, I want to be alerted to suspected downgrade attempts, with context on what happened, so that I can act on them quickly.
10. As a security officer, I want to drill down from any status or score to the underlying components and connections, so that no detail is hidden behind a number.

## Michael, PQC Migration Project Manager

1. As a project manager, I want the readiness score not to count a connection as ready if its library is affected, and to say so, so that the number I report upwards is honest.
2. As a project manager, I want remediation tasks (update, rotate, re-verify) with an owner, a due date and a status, so that unplanned work is managed like the rest of the plan.
3. As a project manager, I want remediation work to appear in the readiness score and trend views, so that I can see how the advisory changes the migration timeline.
4. As a project manager, I want to see how much unplanned remediation work the advisory adds compared with planned migration work, so that I can split the team's effort between them.
5. As a project manager, I want to record an exception for a component that cannot be patched yet (reason, owner, expiry, interim measures), so that it is a managed decision and not a surprise.
6. As a project manager, I want to see which devices or components block readiness and why (no ML-KEM support, affected library, unrotated key, awaiting replacement), so that I know where to focus effort.
7. As a project manager, I want to see what disabling fallback would disconnect among the customer's services, so that I can weigh migration against operational impact.
8. As a project manager, I want to see whether we will meet the customer deadline given the 2028 replacement dates and the added remediation, so that I can raise problems early.

## Emma, Chief Information Officer

1. As a CIO, I want a customer-facing view of where we stand on post-quantum readiness for the services in the customer's agreement, so that I can show them our progress with confidence.
2. As a CIO, I want the green/amber/red status and the top three risks to reflect the vulnerability, in plain business language, so that I can tell at a glance whether I need to worry.
3. As a CIO, I want to know quickly whether the vulnerability puts our commitment to the largest customer at risk, so that I can act before the contract is affected.
4. As a CIO, I want the customer view never to show vulnerability details unless I release them, so that I stay the only channel for customer communication.
5. As a CIO, I want an internal summary of what is known, what has been done and what cannot be determined, so that I can decide when and what to tell customers and the board.
6. As a CIO, I want to see which patching and key rotation steps could cause customer-facing outages, and when they could be done without them, so that customers do not see disruption.
7. As a CIO, I want to see what remediation costs against the existing budget and what it protects, so that I can decide on priorities without extra funding.
8. As a CIO, I want to be notified proactively of problems affecting the customer's services, so that I hear about them before the customer or the board does.
