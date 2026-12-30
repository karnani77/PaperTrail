# PaperTrail

A document operations management system built for the Globeia Engineering Internship take-home assignment.

PaperTrail helps operations teams manage document orders, monitor service deadlines, prioritize daily workloads, maintain audit trails, and provide customers with application status updates.

## 1. Getting Started

### Prerequisites

- Node.js and npm
- Git

After cloning the repository, run:

```bash
npm ci
npm run setup
npm run dev
```

The setup command automatically creates the environment configuration if needed, generates the Prisma client, applies database migrations, imports the sample orders, and runs the automated tests.

Open http://localhost:3000.

- Operations dashboard: `/`
- Customer tracking portal: `/track`

No external database configuration or API keys are required.

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend and backend API routes |
| TypeScript | Type safety and maintainability |
| React | Interactive user interface |
| Tailwind CSS | Styling |
| Prisma ORM | Database access and migrations |
| SQLite | Relational database |
| Vitest | Automated testing |

I chose SQLite to minimize setup requirements and make the application easy to evaluate locally.

## 3. Features

### Operations Dashboard

- View all 12 imported document orders.
- Monitor service deadlines and current workflow stages.
- Filter by deadline status and workflow stage.
- Search for orders.
- Advance orders through valid workflow stages.
- Place orders on hold with a mandatory reason.
- Resume orders from their previous stage.
- View an audit history of workflow changes.
- Interactive workflow distribution with stage-based filtering.
- Working-day countdowns for upcoming and overdue deadlines.
- Data quality alerts for missing hold reasons and possible duplicate orders.
- Direct access to flagged orders for manual review without automatically deleting or modifying records.

### Customer Tracking

Customers can track their application using their reference number and email address.

Example credentials:

- Reference: `PT-1003`
- Email: `mei.tanaka@example.com`

The customer-facing API returns only the information required for tracking and does not expose internal notes, audit history, or other customers' information.

### Priority Queue

The dashboard recommends up to 10 actionable orders based on deadline urgency and displays blocked orders separately.

## 4. Business Rules and Assumptions

### Service Deadlines

| Service | Target working days |
|---|---:|
| Police Certificate | 10 |
| Apostille | 7 |
| Fingerprint | 3 |

The first working day after receipt is counted as day one. Saturdays and Sundays are excluded, while public holidays are ignored.

The reference date is centrally configured as January 11, 2027, in `src/lib/config.ts`.

Orders are classified as:

- **Late:** Service deadline has passed and the order is not delivered.
- **At Risk:** Service deadline is today or within the next two working days.
- **On Track:** Service deadline is beyond the risk window.
- **Completed:** Order has been delivered.

### Workflow

```text
RECEIVED → DOCS_CHECKED → SUBMITTED → ISSUED → DELIVERED
```

An order can be placed on hold from any non-delivered stage and must resume from its previous stage.

Workflow rules are enforced on the server rather than relying solely on frontend controls.

Stage updates and their corresponding audit records are written within a database transaction.

### Ambiguities and Data Handling

- PT-1007 and PT-1008 appear similar but have distinct reference numbers. Both are preserved because there is insufficient evidence that either is an accidental duplicate.
- PT-1009 has a missing hold reason in the imported data. The original data is preserved, and the missing reason is highlighted. All newly created holds require a reason.
- Email addresses are normalized by trimming whitespace and converting them to lowercase.
- Service deadlines continue while orders are on hold because the assignment does not specify a paused SLA policy.
- Customer-requested deadlines influence prioritization but do not replace official service deadlines.
- Delivered orders are excluded from active deadline warnings.
- Imported orders do not receive fabricated historical audit records.
- Workflow dates use the configured business date, while audit timestamps record the actual time of the change.

## 5. Part 2 — Operations Prioritization

With 40 open orders and capacity for only 10, I would prioritize actionable orders using the earliest of their service deadline and customer-requested deadline.

Orders are sorted by this effective deadline, followed by the time spent in their current stage and finally their reference number for deterministic ordering.

Delivered orders are excluded. On-hold orders are displayed separately so that blocked work does not consume actionable queue capacity.

The dashboard recommends the first 10 orders and explains why each order is urgent.

This approach is intentionally simple, transparent, and easy for an operations lead to understand.

**When could this perform poorly?**

An overdue order requiring several hours of work could be prioritized ahead of multiple nearly completed orders. The algorithm does not currently consider processing effort, remaining workflow steps, or dependency resolution.

**Question for the operations lead:**

Does the daily capacity of 10 include following up on blocked orders, or should blocked-order resolution have a separate allocation?

The answer would determine whether on-hold orders should compete for daily capacity.

## 6. Project Structure

```text
papertrail/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── scripts/
│   └── setup-env.mjs
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── track/
│   │   └── page.tsx
│   ├── components/
│   │   ├── OrderPanel.tsx
│   │   └── PriorityQueue.tsx
│   └── lib/
│       ├── config.ts
│       ├── dates.ts
│       ├── prisma.ts
│       ├── priority.ts
│       ├── transitions.ts
│       └── types.ts
├── tests/
├── orders.json
└── README.md
```

Business logic is separated from the user interface and API routes so that deadline calculations, workflow transitions, and prioritization can be tested independently.

## 7. Testing

Run the automated tests using:

```bash
npm test
```

The project contains 68 automated tests:

| Test suite | Tests |
|---|---:|
| Date calculations and deadline classifications | 19 |
| Workflow transitions | 18 |
| Priority queue | 10 |
| API integration | 13 |
| Working-day countdowns | 8 |
| **Total** | **68** |

The tests cover weekend handling, deadline boundaries,
working-day countdowns, invalid workflow transitions,
mandatory hold reasons, audit records, customer privacy,
email normalization, and priority queue capacity.

API integration tests invoke the actual route handlers
using an isolated temporary SQLite database, ensuring
that testing does not modify the application database.

I also verified TypeScript compilation, the production
build, and application setup from a fresh local clone.

## 8. Learning a New Tool — Prisma

Prisma was completely new to me before this assignment.

I learned how to:

- Define relational database schemas using Prisma.
- Create relationships between orders and audit records.
- Generate and apply database migrations.
- Seed a database using TypeScript.
- Query and update records through Prisma Client.
- Use transactions to keep related database changes consistent.

I learned through AI-assisted explanations, hands-on implementation, terminal commands, and testing.

One initial challenge was understanding the difference between the Prisma schema, generated client, migration files, and the actual SQLite database.

Building PaperTrail helped me understand how these components work together and why migration files should be version-controlled while the generated local database should not.

## 9. AI Usage

I used ChatGPT extensively as a development assistant throughout this assignment.

It helped with project planning, generating and explaining implementation code, understanding Prisma, debugging errors, designing test cases, and improving the project structure.

I worked through the implementation incrementally and verified the results through terminal commands, automated tests, browser interactions, and a fresh-clone setup.

One issue in the initial AI-assisted setup was that the local SQLite database was tracked by Git. During fresh-clone verification, I discovered that modified demonstration data was being carried into the cloned repository.

I corrected this by excluding SQLite database files from version control and relying on migrations and the seed script to recreate the original dataset.

This reinforced the importance of independently verifying generated solutions rather than assuming they are correct.

## 10. Limitations and Future Improvements

Given more time, I would implement:

- Staff authentication and role-based access control.
- Rate limiting for customer tracking requests.
- Effort-aware prioritization using estimated processing times.
- End-to-end browser tests.
- Improved keyboard navigation and accessibility.
- Configurable holiday calendars.
- Production deployment with a managed relational database.

The current application is a local demonstration. The operations APIs are not authenticated and should not be exposed to production users without additional security controls.

## 11. Time Spent

Approximately 4 hours spent on environment setup,
learning Prisma, application development, debugging,
automated testing, UI improvements, and documentation.

Additional time was allocated to reviewing the
implementation and preparing the demonstration video.

---

Built by Kareena Karnani as part of the Globeia Engineering Internship take-home assignment.