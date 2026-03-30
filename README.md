# BusinessApp

A full-featured SaaS application for business management — handling **billing**, **inventory**, and **payroll** in one unified platform.

Built with Next.js 14, TypeScript, Tailwind CSS, Prisma, and NextAuth.

## Screenshots

### Login
![Login](screenshots/01-login.png)

### Dashboard
![Dashboard](screenshots/02-dashboard.png)

### Invoices
![Invoices](screenshots/03-invoices.png)

### Create Invoice
![New Invoice](screenshots/04-new-invoice.png)

### Customers
![Customers](screenshots/05-customers.png)

### Products
![Products](screenshots/06-products.png)

### Categories
![Categories](screenshots/07-categories.png)

### Stock Movements
![Stock Movements](screenshots/08-stock-movements.png)

### Employees
![Employees](screenshots/09-employees.png)

### Pay Runs
![Pay Runs](screenshots/10-pay-runs.png)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Database | SQLite via Prisma ORM |
| Auth | NextAuth v4 (JWT + Credentials) |
| Styling | Tailwind CSS + Radix UI |
| Validation | Zod |
| Icons | Lucide React |

## Features

### Authentication
- Email/password login and registration
- JWT-based sessions with role support (admin, manager, user)
- Middleware-protected routes

### Billing
- Customer management (CRUD with search)
- Invoice creation with dynamic line items
- Auto-calculated subtotals, tax, and totals
- Invoice status workflow: Draft → Sent → Paid
- Overdue and cancelled states

### Inventory
- Product catalog with SKU, pricing, and stock levels
- Category management
- Stock movement tracking (in/out/adjustment)
- Low stock alerts when below reorder level
- Stock quantity auto-updates on movements

### Payroll
- Employee management with department and position
- Payroll run processing with auto-generated payslips
- Tax deductions calculated per employee tax rate
- Pay run workflow: Draft → Processing → Completed
- Payslip detail with gross, tax, deductions, and net pay

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
# Clone the repo
git clone https://github.com/michaeljoniferecmj/BusinessAapp.git
cd BusinessAapp

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your NEXTAUTH_SECRET

# Run database migration
npm run db:migrate

# Seed demo data
npm run db:seed

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@businessapp.com | admin123! |
| User | user@businessapp.com | user123! |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:migrate` | Run database migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Reset database |

## Project Structure

```
src/
├── app/
│   ├── (auth)/              # Login & register pages
│   ├── (dashboard)/         # Protected dashboard pages
│   │   └── dashboard/
│   │       ├── invoices/    # Billing - invoices
│   │       ├── customers/   # Billing - customers
│   │       ├── products/    # Inventory - products
│   │       ├── categories/  # Inventory - categories
│   │       ├── stock-movements/  # Inventory - stock log
│   │       ├── employees/   # Payroll - employees
│   │       └── pay-runs/    # Payroll - pay runs
│   └── api/                 # REST API routes
│       ├── auth/
│       ├── billing/
│       ├── inventory/
│       └── payroll/
├── components/
│   ├── layout/              # Sidebar, header, shell
│   └── ui/                  # Reusable UI components
├── lib/                     # Auth, database, utilities
└── providers/               # Session provider
```

## License

MIT
