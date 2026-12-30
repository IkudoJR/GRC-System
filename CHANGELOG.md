# Changelog

## Version 2.0 (December 2026)

**Risk assessment**

- Likelihood and impact on five levels, combined with the NIST SP 800-30 matrix
- Inherent risk (before controls) and residual risk (with the controls that work today)
- Owner, treatment, treatment plan, due date, priority, evidence and open questions for each risk
- Rules: High risks need an owner, a plan and a due date, and only an administrator can accept them
- Warnings when a rating or a compliance status has no control behind it

**Compliance**

- Requirements belong to a framework and have a reference, such as ISO/IEC 27001:2022 A.8.13
- "Not applicable" as a status, with a required reason
- Filter by framework

**Dashboard and register**

- Risk matrix with a switch between "before controls" and "with controls"
- Top risks, overdue treatments and compliance by framework
- Export of the risk register as CSV

**Security**

- Fixed stored XSS, open CORS, the default session secret and unchecked input fields
- Login limit, a new session at each login, security headers and passwords of at least 12 characters
- Permissions also apply to linked records and to the dashboard

**Other**

- The Avenloft case study as demo data
- Tests for the matrix, the rules and the API
- Updated packages with no known vulnerabilities at release

## Version 1.0

The graduation project: assets, risks, controls and compliance requirements with links between them, separate permissions for each user, and an archive of changes.
