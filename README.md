# GRC Platform

A web app that keeps assets, risks, controls and compliance in one place, and shows how they connect. It is built for small teams that find enterprise GRC tools too complex and expensive.

This was my final year project at the Arab Open University (2026).

![Dashboard with risks by severity, controls by status and compliance status](https://github.com/user-attachments/assets/8f2a69a0-ae0b-4bd7-a865-78f2bfe17cf2)

## What it does

- **Assets:** keep an inventory and classify each asset.
- **Risks:** record each risk with a severity and a status, and link it to the assets it affects and the controls that reduce it.
- **Controls:** track whether each control is implemented, planned or not implemented.
- **Compliance:** map controls to ISO 27001, PCI DSS, SOC 2 and GDPR, and follow the status of each requirement.
- **Dashboard:** see the overall position at a glance.
- **Access:** separate permissions for Admin and Analyst, with an admin panel for users, password change requests and archived records.

## A risk, linked to its assets and controls

![A ransomware risk with its affected assets and mitigating controls](https://github.com/user-attachments/assets/6de53e55-e096-4e35-948c-dde6eb1a6a66)

## Built with

| Part | Technology |
|---|---|
| Backend | Node.js, Express |
| Database | PostgreSQL, Prisma |
| Frontend | HTML, CSS and JavaScript, as a single-page app |
| Login | Express sessions, passwords hashed with bcrypt |

## Run it

You need Node.js 18 or later and PostgreSQL.

```bash
npm install
npm run db:push
npm run db:generate
npm run seed
npm run dev
```

Set `DATABASE_URL` in a `.env` file first. Then open http://localhost:3000. The [running guide](RUNNING_GUIDE.md) has the full steps and the test accounts.
