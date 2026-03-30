"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Loader2, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

interface PayrollRun {
  id: string;
  runNumber: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  totalGross: number;
  totalTax: number;
  totalNet: number;
  employeeCount: number;
  processedAt: string | null;
}

const statusStyles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  processing: "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function PayRunsPage() {
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/payroll/runs")
      .then(r => r.json())
      .then(d => { setRuns(d.data || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Pay Runs</h2>
          <p className="text-sm text-slate-500">Manage payroll processing</p>
        </div>
        <Link href="/dashboard/pay-runs/new">
          <Button><Plus className="mr-2 h-4 w-4" /> New Pay Run</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Run #</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Employees</TableHead>
                <TableHead className="text-right">Total Gross</TableHead>
                <TableHead className="text-right">Total Net</TableHead>
                <TableHead className="w-[80px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
                  </TableCell>
                </TableRow>
              ) : runs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                    <Banknote className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                    No payroll runs yet
                  </TableCell>
                </TableRow>
              ) : (
                runs.map(run => (
                  <TableRow key={run.id}>
                    <TableCell className="font-medium">{run.runNumber}</TableCell>
                    <TableCell className="text-sm text-slate-500">
                      {formatDate(run.periodStart)} — {formatDate(run.periodEnd)}
                    </TableCell>
                    <TableCell>
                      <Badge className={statusStyles[run.status]}>{run.status}</Badge>
                    </TableCell>
                    <TableCell className="text-center">{run.employeeCount}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(run.totalGross)}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(run.totalNet)}</TableCell>
                    <TableCell>
                      <Link href={`/dashboard/pay-runs/${run.id}`}>
                        <Button variant="ghost" size="sm">View</Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
