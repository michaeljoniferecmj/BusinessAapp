"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, CheckCircle, XCircle, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Payslip {
  id: string;
  grossPay: number;
  taxDeduction: number;
  otherDeductions: number;
  netPay: number;
  overtime: number;
  bonus: number;
  employee: { firstName: string; lastName: string; employeeId: string; department: string };
}

interface PayrollRunDetail {
  id: string;
  runNumber: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  totalGross: number;
  totalTax: number;
  totalNet: number;
  employeeCount: number;
  notes: string | null;
  processedAt: string | null;
  payslips: Payslip[];
}

const statusStyles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  processing: "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function PayRunDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [run, setRun] = useState<PayrollRunDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchRun = () => {
    fetch(`/api/payroll/runs/${id}`)
      .then(r => r.json())
      .then(d => { setRun(d.data || d); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchRun(); }, [id]);

  const updateStatus = async (status: string) => {
    if (status === "cancelled" && !confirm("Cancel this pay run?")) return;
    setUpdating(true);
    await fetch(`/api/payroll/runs/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setUpdating(false);
    fetchRun();
  };

  const handleDelete = async () => {
    if (!confirm("Delete this pay run? This cannot be undone.")) return;
    await fetch(`/api/payroll/runs/${id}`, { method: "DELETE" });
    router.push("/dashboard/pay-runs");
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>;
  if (!run) return <div className="text-center py-20 text-slate-500">Pay run not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/pay-runs")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-slate-900">{run.runNumber}</h2>
          <p className="text-sm text-slate-500">
            {formatDate(run.periodStart)} — {formatDate(run.periodEnd)}
          </p>
        </div>
        <Badge className={statusStyles[run.status]}>{run.status}</Badge>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2">
        {run.status === "draft" && (
          <>
            <Button onClick={() => updateStatus("processing")} disabled={updating}>
              <Play className="mr-2 h-4 w-4" /> Process
            </Button>
            <Button variant="outline" onClick={() => updateStatus("cancelled")} disabled={updating}>
              <XCircle className="mr-2 h-4 w-4" /> Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={updating}>
              <Trash2 className="mr-2 h-4 w-4" /> Delete
            </Button>
          </>
        )}
        {run.status === "processing" && (
          <Button onClick={() => updateStatus("completed")} disabled={updating} className="bg-emerald-600 hover:bg-emerald-700">
            <CheckCircle className="mr-2 h-4 w-4" /> Complete
          </Button>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Employees</p>
            <p className="text-2xl font-bold">{run.employeeCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Total Gross</p>
            <p className="text-2xl font-bold">{formatCurrency(run.totalGross)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Total Tax</p>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(run.totalTax)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Total Net</p>
            <p className="text-2xl font-bold text-emerald-600">{formatCurrency(run.totalNet)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Payslips table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payslips</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-right">Gross Pay</TableHead>
                <TableHead className="text-right">Tax</TableHead>
                <TableHead className="text-right">Deductions</TableHead>
                <TableHead className="text-right">Bonus</TableHead>
                <TableHead className="text-right">Net Pay</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {run.payslips.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-500">No payslips</TableCell>
                </TableRow>
              ) : (
                run.payslips.map(slip => (
                  <TableRow key={slip.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{slip.employee.firstName} {slip.employee.lastName}</p>
                        <p className="text-xs text-slate-400">{slip.employee.employeeId}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-slate-500">{slip.employee.department}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(slip.grossPay)}</TableCell>
                    <TableCell className="text-right text-red-600">{formatCurrency(slip.taxDeduction)}</TableCell>
                    <TableCell className="text-right text-slate-500">{formatCurrency(slip.otherDeductions)}</TableCell>
                    <TableCell className="text-right text-emerald-600">{slip.bonus > 0 ? formatCurrency(slip.bonus) : "—"}</TableCell>
                    <TableCell className="text-right font-bold">{formatCurrency(slip.netPay)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {run.notes && (
        <Card>
          <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
          <CardContent><p className="text-sm text-slate-600">{run.notes}</p></CardContent>
        </Card>
      )}
    </div>
  );
}
