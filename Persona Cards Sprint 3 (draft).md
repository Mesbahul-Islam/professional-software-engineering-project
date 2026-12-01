# Persona Cards: Sprint 3 draft

Sprint 3 change: Sarah's urgent letter reports a timing side-channel in ML-KEM libraries. An attacker who times many decapsulations with the same long-term key can recover the secret key and decrypt all traffic protected by it. Nothing may be communicated outside the organization, and all customer communication goes through Emma.

Lines marked "Changed (Sprint 3)" are new or altered compared with the Sprint 2 cards. Lines marked "Kept" are unchanged from Sprint 2 and shown only where they matter for the comparison.

## Sarah, the Security Officer
"Which connections are still quantum-vulnerable, and how serious is that?" (Sprint 3: "...and are the libraries protecting the PQC connections themselves safe?")
* Background: Security engineer with a strong technical background. Understands the basics of the quantum threat very well.
* Goal (changed, Sprint 3): Know how much of the system is exposed to future quantum attacks, act quickly on possible downgrade attempts, and also know whether the ML-KEM implementations that protect our connections are vulnerable, so that she notices the next advisory sooner.
* Decisions she makes: Which connections or devices to investigate, block, or escalate. (Changed, Sprint 3: also when to update a library and rotate long-term keys, and what may be said about it outside the organization.)
* Frustrations: PQC readiness score numbers that hide details. Alerts without context. (Changed, Sprint 3: a status that counts algorithms but says nothing about the library version behind them.)
* Does not want: A "green" status while HNDL exposure remains. (Changed, Sprint 3: also no "green" while an affected ML-KEM library or an unrotated key remains.)
* Position on fallback: Kept. "Classical fallback must be disabled on all connections by the end of this quarter. Every fallback is a potential downgrade, and every fallback session is traffic that can be harvested today and decrypted later."
* Sprint 2 implication (kept): Anything shown to the customer must stay honest about remaining HNDL exposure.
* Changed, implication of Sprint 3: Library and version, advisory status and key rotation status must be visible per component, with evidence (dependency file, version, advisory checked). The dashboard must be clear about what it cannot show: whether timing measurements were taken or a key was already recovered.

## Michael, the PQC Migration Project Manager
"How close are we to PQC readiness, and what is blocking us?"
* Background: Experienced project manager with a background in industrial systems. Limited cryptography knowledge.
* Goal: Track migration progress and know whether the migration will be completed on time. (Changed, Sprint 3: also know how much unplanned remediation work, such as library updates and key rotation, the advisory adds to the plan.)
* Decisions he makes: Where to allocate the migration team's effort, and which exceptions to accept. (Changed, Sprint 3: also how to split effort between migration and remediation, and whether to accept an exception for a component that cannot be patched yet.)
* Frustrations: Security issues that appear late and disrupt the plan. (Sprint 3: this has now happened.)
* Asks for: A single readiness score he can report upwards. (Changed, Sprint 3: the score must not count a connection as ready if its library is affected, and must say so.)
* Position on fallback: Kept. "Fallback must stay enabled for legacy field devices until certified replacements arrive in 2028. Turning it off disconnects them from monitoring, which is a security risk in itself. Their telemetry is worthless within days, so the HNDL exposure is minimal."
* Sprint 2 implication (kept): Effort and exceptions are prioritized by what the largest customer's agreement covers.
* Changed, implication of Sprint 3: Remediation tasks (update, rotate, re-verify) need owners, dates and a place in the readiness and trend views.

## Emma, the Chief Information Officer
"Do I need to worry?" (Sprint 2: "This contract is our biggest. From now on, the dashboard must first and foremost help us show this customer where we stand.")
* Background: Business-oriented information security executive with limited technical knowledge. Reports to the board of the organization every quarter.
* Goal (Sprint 2, kept): Understand quickly whether the post-quantum transition is on track, and, first and foremost, show our largest customer where we stand. (Changed, Sprint 3: also know quickly whether the vulnerability puts that commitment at risk.)
* Decisions she makes: Budget, priorities, and what to tell the board and key customers. (Changed, Sprint 3: she is now the only channel for customer communication about the vulnerability, and decides when and what is said.)
* Frustrations: Technical reports she cannot interpret. Surprises. (Changed, Sprint 3: hearing about a vulnerability after the customer or the board.)
* Asks for: A green/amber/red status and the top three risks. (Changed, Sprint 3: the status and the top three risks must reflect the vulnerability, in plain business language.)
* New context (Sprint 2, kept): The largest customer has sent a proposed modification to the service agreement.
* Position on fallback: Kept. "Our customers must not experience outages. There is no additional budget this year, and we must meet the deadline in our key customer contract. And I want to hear about problems before the board does."
* Changed, implication of Sprint 3: The customer view must not show vulnerability details by itself. Anything customer-facing is released by Emma. Patching and key rotation must be planned so that customers do not see outages, within the existing budget.

## New conflicts and design tensions (Sprint 3)
* Speed vs. outages: Sarah wants the library updated and keys rotated immediately. Emma does not want customer outages and has no extra budget. The dashboard should show what remediation costs and what it protects.
* Secrecy vs. visibility: Sarah forbids communication outside the organization, and Emma controls customer communication. The customer view needs a rule for what it may show while the vulnerability is open.
* Score vs. implementation: Michael's readiness score and Emma's green/amber/red status count protocols in use, not library safety. Sarah's no-green rule now has to cover this as well.
