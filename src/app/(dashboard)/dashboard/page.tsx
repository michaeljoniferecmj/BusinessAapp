import {
  DollarSign,
  FileText,
  Package,
  Users,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/utils";

async function getStats() {
  try {
    // Total revenue from paid invoices
    const revenueResult = await prisma.invoice.aggregate({
      _sum: { total: true },
      where: { status: "paid" },
    });

    // Outstanding invoices
    const outstandingInvoices = await prisma.invoice.count({
      where: { status: { in: ["sent", "overdue"] } },
    });

    // Total products
    const totalProducts = await prisma.product.count();

    // Active employees
    const activeEmployees = await prisma.employee.count({
      where: { status: "active" },
    });

    // Recent invoices
    const recentInvoices = await prisma.invoice.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { customer: true },
    });

    return {
      totalRevenue: revenueResult._sum.total ?? 0,
      outstandingInvoices,
      totalProducts,
      activeEmployees,
      recentInvoices,
    };
  } catch {
    // Return fallback data if database is not yet set up
    return {
      totalRevenue: 0,
      outstandingInvoices: 0,
      totalProducts: 0,
      activeEmployees: 0,
      recentInvoices: [],
    };
  }
}

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
  trend?: "up" | "down" | "neutral";
}

function StatCard({ title, value, description, icon: Icon, trend }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-slate-500">
          {title}
        </CardTitle>
        <div className="rounded-md bg-slate-100 p-2">
          <Icon className="h-4 w-4 text-slate-600" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-slate-900">{value}</div>
        <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          {trend === "up" && (
            <TrendingUp className="h-3 w-3 text-emerald-500" />
          )}
          {trend === "down" && (
            <TrendingDown className="h-3 w-3 text-red-500" />
          )}
          <span>{description}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default async function DashboardPage() {
  const stats = await getStats();

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Welcome back
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Here is an overview of your business performance.
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(stats.totalRevenue)}
          description="From paid invoices"
          icon={DollarSign}
          trend="up"
        />
        <StatCard
          title="Outstanding Invoices"
          value={stats.outstandingInvoices.toString()}
          description="Pending or overdue"
          icon={FileText}
          trend={stats.outstandingInvoices > 0 ? "down" : "neutral"}
        />
        <StatCard
          title="Total Products"
          value={stats.totalProducts.toString()}
          description="In inventory"
          icon={Package}
          trend="neutral"
        />
        <StatCard
          title="Active Employees"
          value={stats.activeEmployees.toString()}
          description="On payroll"
          icon={Users}
          trend="up"
        />
      </div>

      {/* Recent Invoices */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Recent Invoices
          </CardTitle>
          <CardDescription>
            The latest invoices from your billing activity.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats.recentInvoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="rounded-full bg-slate-100 p-3">
                <FileText className="h-6 w-6 text-slate-400" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-900">
                No invoices yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create your first invoice to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-0">
              {/* Table header */}
              <div className="grid grid-cols-12 gap-4 border-b border-slate-100 pb-3 text-xs font-medium uppercase tracking-wider text-slate-500">
                <div className="col-span-4">Customer</div>
                <div className="col-span-3">Date</div>
                <div className="col-span-2 text-right">Amount</div>
                <div className="col-span-3 text-right">Status</div>
              </div>

              {/* Table rows */}
              {stats.recentInvoices.map((invoice: {
                id: string;
                customer: { name: string } | null;
                createdAt: Date;
                total: { toNumber?: () => number } | number;
                status: string;
              }) => (
                <div
                  key={invoice.id}
                  className="grid grid-cols-12 items-center gap-4 border-b border-slate-50 py-3.5 last:border-0"
                >
                  <div className="col-span-4">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {invoice.customer?.name ?? "Unknown"}
                    </p>
                  </div>
                  <div className="col-span-3 flex items-center gap-1.5 text-sm text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDate(invoice.createdAt)}
                  </div>
                  <div className="col-span-2 text-right text-sm font-medium text-slate-900">
                    {formatCurrency(
                      typeof invoice.total === "number"
                        ? invoice.total
                        : invoice.total?.toNumber?.() ?? 0
                    )}
                  </div>
                  <div className="col-span-3 flex justify-end">
                    <InvoiceStatusBadge status={invoice.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <QuickActionCard
          title="Create Invoice"
          description="Bill a customer for products or services"
          href="/dashboard/invoices/new"
          icon={FileText}
        />
        <QuickActionCard
          title="Add Product"
          description="Add a new product to your inventory"
          href="/dashboard/products/new"
          icon={Package}
        />
        <QuickActionCard
          title="Run Payroll"
          description="Start a new pay run for your employees"
          href="/dashboard/pay-runs/new"
          icon={Users}
        />
      </div>
    </div>
  );
}

function InvoiceStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
    sent: "bg-amber-50 text-amber-700 border-amber-200",
    overdue: "bg-red-50 text-red-700 border-red-200",
    draft: "bg-slate-50 text-slate-600 border-slate-200",
    cancelled: "bg-slate-50 text-slate-500 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[status] ?? styles.draft
      }`}
    >
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

function QuickActionCard({
  title,
  description,
  href,
  icon: Icon,
}: {
  title: string;
  description: string;
  href: string;
  icon: React.ElementType;
}) {
  return (
    <a href={href} className="group block">
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="flex items-center gap-4 p-5">
          <div className="rounded-lg bg-blue-50 p-2.5 transition-colors group-hover:bg-blue-100">
            <Icon className="h-5 w-5 text-blue-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-600" />
        </CardContent>
      </Card>
    </a>
  );
}
