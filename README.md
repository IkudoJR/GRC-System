# GRC Platform

[![Tests](https://github.com/IkudoJR/GRC-System/actions/workflows/tests.yml/badge.svg)](https://github.com/IkudoJR/GRC-System/actions/workflows/tests.yml)

A web app that connects **assets → risks → controls → requirements**, so you can answer questions like "which ISO 27001 requirements depend on this control?" or "what is still open for our biggest risk?".

It started as my final year project at the Arab Open University (2026). [Version 2](CHANGELOG.md) adds a real risk assessment method, framework mapping and stronger security.

![Dashboard with the risk matrix, the top risks and compliance by framework](docs/dashboard.png)

## What it does

- **Risk register.** Each risk has a statement, evidence, an owner, a treatment, a plan and a due date. It is rated twice: before any controls (inherent) and with the controls that work today (residual).
- **Risk matrix.** Likelihood and impact are combined with the table from NIST SP 800-30 Rev. 1 (Table I-2). The labels are looked up, not multiplied.
- **Controls.** Each control is implemented, planned or not implemented, and linked to the risks it reduces.
- **Compliance.** Requirements from ISO/IEC 27001:2022, SOC 2, GDPR and PCI DSS, linked to the controls that support them.
- **Checks.** The app warns when a rating has no support. Example: the residual risk is lower, but no linked control is implemented.
- **Dashboard.** Shows the matrix, the top risks, overdue treatments and compliance by framework. The register can be exported as CSV.
- **Access.** Each user has separate permissions to create, read, update and delete each kind of record.
- **History.** Each change and deletion keeps the old version, with who did it and when. An administrator can restore it.

| A risk before and after its controls | The register |
|---|---|
| ![A ransomware risk that goes from High to Moderate](docs/risk.png) | ![Eleven risks sorted by residual risk](docs/register.png) |

## The rules behind it

| Rule | Why |
|---|---|
| The server calculates each risk level | A user cannot save "Low" for a risk that the matrix rates High |
| Residual can never be higher than inherent | Controls reduce a risk, they do not add to it |
| High risks need an owner, a plan and a due date | A high risk without an owner does not get fixed |
| Only an administrator can accept a High risk | Accepting a big risk is a management decision |
| "Not applicable" needs a reason | ISO 27001 asks for the same in the Statement of Applicability |

The code is short and has tests: [riskMatrix.js](src/lib/riskMatrix.js), [riskRules.js](src/lib/riskRules.js) and [checks.js](src/lib/checks.js).

## Demo data

The app comes with my risk assessment of **Avenloft Systems Group, a fictional company** from a LabList training case: 11 risks, 22 controls and 29 requirements. The full write-up is in [grc-case-studies](https://github.com/IkudoJR/grc-case-studies). The compliance statuses are an example, based on the same evidence.

## Security

Version 1 had security gaps that are common in student projects. Version 2 fixes them:

| Version 1 | Version 2 |
|---|---|
| Stored XSS: a description could run code in another user's browser | All data is escaped, and a Content Security Policy blocks foreign scripts |
| A default session secret in the public code | The app does not start without its own secret |
| Any website could call the API with the user's session | No cross-origin access, and the cookie is `SameSite` |
| Unlimited login attempts | Blocked after 10 failures in 15 minutes |
| The session id stayed the same after login | A new id at each login |
| A user could set fields that the form never shows | Only listed fields are accepted |
| Hidden or forbidden records were visible through links and counts | Links and dashboard follow the permissions of the user |

**Known limits:** sessions are kept in memory, so a restart logs everyone out. There is no MFA. The pages still use inline event handlers, so the policy allows those. It is a learning project and not ready for real company data.

## Built with

Node.js, Express, PostgreSQL with Prisma, and plain HTML, CSS and JavaScript.

## Run it

You need Node.js 22 or later.

```bash
npm install
cp .env.example .env      # then add a SESSION_SECRET
npm run db:start          # local database. Leave it open and use a second window
npm run db:push
npm run db:generate
npm run seed              # shows the two passwords once
npm run dev
```

Open http://localhost:3000. The [running guide](RUNNING_GUIDE.md) explains each step.

`npm test` checks the matrix and the rules. With `TEST_DATABASE_URL` set, it also tests the API: login, permissions and restore.
