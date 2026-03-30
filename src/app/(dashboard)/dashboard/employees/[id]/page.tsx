"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Pencil,
  UserX,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  DollarSign,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Payslip {
  id: string;
  grossPay: number;
  taxDeduction: number;
  otherDeductions: number;
  netPay: number;
  bonus: number;
  overtime: number;
  createdAt: string;
  payrollRun: {
    id: string;
    runNumber: string;
    periodStart: string;
    periodEnd: string;
    status: string;
  };
}

interface Employee {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  department: string;
  position: string;
  baseSalary: number;
  payFrequency: string;
  taxRate: number;
  startDate: string;
  endDate: string | null;
  status: string;
  payslips: Payslip[];
}

const DEPARTMENTS = [
  "Engineering",
  "Marketing",
  "Sales",
  "Finance",
  "HR",
  "Operations",
];

function statusBadgeVariant(status: string) {
  switch (status) {
    case "active":
      return "success" as const;
    case "inactive":
      return "warning" as const;
    case "terminated":
      return "destructive" as const;
    default:
      return "secondary" as const;
  }
}

export default function EmployeeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [terminateOpen, setTerminateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    department: "",
    position: "",
    baseSalary: "",
    payFrequency: "monthly",
    taxRate: "",
  });

  const fetchEmployee = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/payroll/employees/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setEmployee(data);
        setEditForm({
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone || "",
          department: data.department,
          position: data.position,
          baseSalary: data.baseSalary.toString(),
          payFrequency: data.payFrequency,
          taxRate: data.taxRate.toString(),
        });
      } else {
        setError("Employee not found");
      }
    } catch {
      setError("Failed to load employee");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchEmployee();
  }, [fetchEmployee]);

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch(`/api/payroll/employees/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: editForm.firstName,
          lastName: editForm.lastName,
          email: editForm.email,
          phone: editForm.phone || null,
          department: editForm.department,
          position: editForm.position,
          baseSalary: parseFloat(editForm.baseSalary),
          payFrequency: editForm.payFrequency,
          taxRate: parseFloat(editForm.taxRate),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update employee");
        return;
      }

      setEditOpen(false);
      fetchEmployee();
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSaving(false);
    }
  }

  async function handleTerminate() {
    setSaving(true);
    try {
      const res = await fetch(`/api/payroll/employees/${params.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setTerminateOpen(false);
        router.push("/dashboard/employees");
      } else {
        const data = await res.json();
        setError(data.error || "Failed to terminate employee");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        <span className="ml-2 text-sm text-slate-500">Loading employee...</span>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-lg font-semibold text-slate-900">Employee not found</p>
        <p className="mt-1 text-sm text-slate-500">
          The employee you are looking for does not exist or has been removed.
        </p>
        <Link href="/dashboard/employees" className="mt-4">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Employees
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/dashboard/employees"
        className="inline-flex items-center text-sm text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="mr-1 h-4 w-4" />
        Back to Employees
      </Link>

      {/* Header with actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {employee.firstName} {employee.lastName}
            </h2>
            <Badge variant={statusBadgeVariant(employee.status)}>
              {employee.status.charAt(0).toUpperCase() +
                employee.status.slice(1)}
            </Badge>
          </div>
          <p className="mt-1 font-mono text-sm text-slate-500">
            {employee.employeeId}
          </p>
        </div>
        <div className="flex gap-2">
          {/* Edit dialog */}
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Edit Employee</DialogTitle>
                <DialogDescription>
                  Update the employee information below.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleEdit} className="space-y-4">
                {error && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-3">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="edit-firstName">First Name</Label>
                    <Input
                      id="edit-firstName"
                      value={editForm.firstName}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          firstName: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-lastName">Last Name</Label>
                    <Input
                      id="edit-lastName"
                      value={editForm.lastName}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          lastName: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="edit-email">Email</Label>
                    <Input
                      id="edit-email"
                      type="email"
                      value={editForm.email}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, email: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-phone">Phone</Label>
                    <Input
                      id="edit-phone"
                      value={editForm.phone}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, phone: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="edit-department">Department</Label>
                    <Select
                      value={editForm.department}
                      onValueChange={(value) =>
                        setEditForm((p) => ({ ...p, department: value }))
                      }
                    >
                      <SelectTrigger id="edit-department">
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        {DEPARTMENTS.map((dept) => (
                          <SelectItem key={dept} value={dept}>
                            {dept}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-position">Position</Label>
                    <Input
                      id="edit-position"
                      value={editForm.position}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          position: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="edit-baseSalary">Base Salary</Label>
                    <Input
                      id="edit-baseSalary"
                      type="number"
                      min="0"
                      step="0.01"
                      value={editForm.baseSalary}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          baseSalary: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-payFrequency">Pay Frequency</Label>
                    <Select
                      value={editForm.payFrequency}
                      onValueChange={(value) =>
                        setEditForm((p) => ({ ...p, payFrequency: value }))
                      }
                    >
                      <SelectTrigger id="edit-payFrequency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="biweekly">Bi-weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-taxRate">Tax Rate</Label>
                    <Input
                      id="edit-taxRate"
                      type="number"
                      min="0"
                      max="1"
                      step="0.01"
                      value={editForm.taxRate}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          taxRate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Terminate dialog */}
          {employee.status !== "terminated" && (
            <Dialog open={terminateOpen} onOpenChange={setTerminateOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <UserX className="mr-2 h-4 w-4" />
                  Terminate
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Terminate Employee</DialogTitle>
                  <DialogDescription>
                    Are you sure you want to terminate{" "}
                    <strong>
                      {employee.firstName} {employee.lastName}
                    </strong>
                    ? This will set their status to terminated and record
                    today as their end date. This action cannot be easily undone.
                  </DialogDescription>
                </DialogHeader>
                {error && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-3">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setTerminateOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleTerminate}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Terminating...
                      </>
                    ) : (
                      "Confirm Termination"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Employee info card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Employee Information
          </CardTitle>
          <CardDescription>
            Personal and employment details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-slate-100 p-2">
                <Mail className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Email
                </p>
                <p className="mt-0.5 text-sm text-slate-900">
                  {employee.email}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-slate-100 p-2">
                <Phone className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Phone
                </p>
                <p className="mt-0.5 text-sm text-slate-900">
                  {employee.phone || "Not provided"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-slate-100 p-2">
                <Building2 className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Department
                </p>
                <p className="mt-0.5 text-sm text-slate-900">
                  {employee.department}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-slate-100 p-2">
                <Briefcase className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Position
                </p>
                <p className="mt-0.5 text-sm text-slate-900">
                  {employee.position}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-slate-100 p-2">
                <DollarSign className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Base Salary
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">
                  {formatCurrency(employee.baseSalary)}{" "}
                  <span className="font-normal text-slate-500">
                    / {employee.payFrequency}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-slate-100 p-2">
                <Receipt className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Tax Rate
                </p>
                <p className="mt-0.5 text-sm text-slate-900">
                  {(employee.taxRate * 100).toFixed(0)}%
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-slate-100 p-2">
                <Calendar className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Start Date
                </p>
                <p className="mt-0.5 text-sm text-slate-900">
                  {formatDate(employee.startDate)}
                </p>
              </div>
            </div>
            {employee.endDate && (
              <div className="flex items-start gap-3">
                <div className="rounded-md bg-red-50 p-2">
                  <Calendar className="h-4 w-4 text-red-600" />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    End Date
                  </p>
                  <p className="mt-0.5 text-sm text-red-600">
                    {formatDate(employee.endDate)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Payslip history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Payslip History
          </CardTitle>
          <CardDescription>
            Recent pay records for this employee.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {employee.payslips.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="rounded-full bg-slate-100 p-3">
                <Receipt className="h-6 w-6 text-slate-400" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-900">
                No payslips yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Payslips will appear here after pay runs are created.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pay Run</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Gross Pay</TableHead>
                  <TableHead className="text-right">Tax</TableHead>
                  <TableHead className="text-right">Deductions</TableHead>
                  <TableHead className="text-right">Net Pay</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employee.payslips.map((payslip) => (
                  <TableRow key={payslip.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/pay-runs/${payslip.payrollRun.id}`}
                        className="font-mono text-xs text-blue-600 hover:underline"
                      >
                        {payslip.payrollRun.runNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {formatDate(payslip.payrollRun.periodStart)} -{" "}
                      {formatDate(payslip.payrollRun.periodEnd)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(payslip.grossPay)}
                    </TableCell>
                    <TableCell className="text-right text-slate-600">
                      {formatCurrency(payslip.taxDeduction)}
                    </TableCell>
                    <TableCell className="text-right text-slate-600">
                      {formatCurrency(payslip.otherDeductions)}
                    </TableCell>
                    <TableCell className="text-right font-medium text-emerald-700">
                      {formatCurrency(payslip.netPay)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          payslip.payrollRun.status === "completed"
                            ? "success"
                            : payslip.payrollRun.status === "processing"
                            ? "warning"
                            : "secondary"
                        }
                      >
                        {payslip.payrollRun.status.charAt(0).toUpperCase() +
                          payslip.payrollRun.status.slice(1)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
