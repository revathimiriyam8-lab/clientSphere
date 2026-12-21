# ClientSphere — Customer Relationship Management

ClientSphere is a full-stack customer relationship management platform built with TypeScript, React, Vite, and Express. Styled in deep forest green, warm ivory, crisp white, and charcoal, it helps businesses manage leads, customers, contacts, companies, sales pipelines, activities, follow-ups, tasks, and business performance through a centralized workspace.

## Features

- **Public Landing Page:** Product overview, pricing plans, and contact inquiry form.
- **Dashboard:** Executive KPI metrics, monthly sales chart, pipeline overview, recent activities, and upcoming follow-ups.
- **Lead Management:** Create, update, search, filter, sort, paginate, and convert leads into customers, companies, and deals with one click.
- **Contact Management:** Maintain customer profiles, company linking, tags, search, and interaction history.
- **Company Management:** Organize company profiles, associated contacts directory, and revenue tracking.
- **Sales Pipeline:** Drag-and-drop Kanban board to visualize deals across sales stages with Won/Lost/Active tracking.
- **Activity Management:** Record calls, meetings, emails, and communication timelines with follow-up reminders.
- **Task Management:** Create tasks, set priorities, track deadlines, and switch between list and monthly calendar views with overdue indicators.
- **Reports and Analytics:** Analyze sales performance, customer growth, and lead conversion with interactive charts and CSV/JSON exports.
- **Data Management & Settings:** Import and export records using JSON and CSV files, update user profiles, change passwords, and toggle themes (Ivory Light / Forest Dark).
- **Authentication:** Registration, login, demo workspace sign-in, logout, and protected application routes.

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React
- **Backend:** Node.js, Express, `tsx`, Zod
- **Storage:** Atomic JSON file persistence (`data/*.json`)

## Storage

ClientSphere uses local JSON files in `data/` to store user accounts, sessions, settings, customer contacts, leads, companies, deals, tasks, and activities.

No database or external API keys are required.

## Installation

```bash
git clone <repository-url>
cd clientsphere
```

Install dependencies:

```bash
npm install --legacy-peer-deps
```

Run the development server:

```bash
npm run dev
```

Or specify a custom port:

```bash
npm run dev -- --port 3002
```

Open:

```text
http://localhost:3000
```

For production builds:

```bash
npm run build
npm start
```

## Project Structure

```text
clientsphere/
├── server.ts
├── server/
│   ├── routes/
│   ├── auth.ts
│   ├── csv.ts
│   ├── seedData.ts
│   └── storage.ts
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── lib/
│   ├── pages/
│   ├── types/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── data/
│   ├── activities.json
│   ├── companies.json
│   ├── contacts.json
│   ├── deals.json
│   ├── leads.json
│   ├── sessions.json
│   ├── settings.json
│   ├── tasks.json
│   └── users.json
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Authentication

The application includes local registration, login, and demo workspace sign-in using `scrypt` password hashing and cookie-based sessions stored in `data/sessions.json`. Authentication is intended for local demonstration use and is not production-grade security.

## Project Goal

To develop a comprehensive CRM platform that demonstrates customer lifecycle management, sales tracking, business workflows, and data-driven decision-making using TypeScript, React, Express, and local JSON persistence.
