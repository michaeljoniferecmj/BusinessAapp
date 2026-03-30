"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Send,
  CheckCircle,
  XCircle,
  Trash2,
  Loader2,
  FileText,
  Building,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  country: string;
}

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface InvoiceUser {
  id: string;
  name: string;
  email: string;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  userId: string;
  status: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  notes: string | null;
  createdAt: string;
  customer: Customer;
  items: InvoiceItem[];
  user: InvoiceUser;
}

function getStatusBadgeVariant(
  status: string
): "default" | "secondary" | "destructive" | "outline" | "success" | "warning" {
  switch (status) {
    case "paid":
      return "success";
    case "sent":
      return "warning";
    case "overdue":
      return "destructive";
    case "draft":
      return "secondary";
    case "cancelled":
      return "outline";
    default:
      return "secondary";
  }
}

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const fetchInvoice = useCallback(async () => {
    try {
      const res = await fetch(`/api/billing/invoices/${invoiceId}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError("Invoice not found.");
          return;
        }
        throw new Error("Failed to fetch invoice");
      }
      const data = await res.json();
      setInvoice(data);
    } catch (err) {
      console.error("Error fetching invoice:", err);
      setError("Failed to load invoice.");
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    fetchInvoice();
  }, [fetchInvoice]);

  const updateStatus = async (newStatus: string) => {
    if (!invoice) return;
    setActionLoading(newStatus);
    setError("");

    try {
      const res = await fetch(`/api/billing/invoices/${invoiceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update status");
      }

      const updated = await res.json();
      setInvoice(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update status"
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!invoice) return;
    if (!window.confirm("Are you sure you want to delete this draft invoice?")) {
      return;
    }

    setActionLoading("delete");
    setError("");

    try {
      const res = await fetch(`/api/billing/invoices/${invoiceId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete invoice");
      }

      router.push("/dashboard/invoices");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete invoice"
      );
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        <span className="ml-2 text-sm text-slate-500">Loading invoice...</span>
      </div>
    );
  }

  if (error && !invoice) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/invoices">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Invoices
          </Button>
        </Link>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="rounded-full bg-red-50 p-3">
            <FileText className="h-6 w-6 text-red-400" />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-900">{error}</p>
        </div>
      </div>
    );
  }

  if (!invoice) return null;

  const customerAddress = [
    invoice.customer.address,
    invoice.customer.city,
    invoice.customer.state,
    invoice.customer.zipCode,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/invoices">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {invoice.invoiceNumber}
              </h2>
              <Badge variant={getStatusBadgeVariant(invoice.status)}>
                {invoice.status.charAt(0).toUpperCase() +
                  invoice.status.slice(1)}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Created {formatDate(invoice.createdAt)}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {invoice.status === "draft" && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateStatus("sent")}
                disabled={actionLoading !== null}
              >
                {actionLoading === "sent" ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-1 h-4 w-4" />
                )}
                Mark Sent
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={actionLoading !== null}
              >
                {actionLoading === "delete" ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="mr-1 h-4 w-4" />
                )}
                Delete
              </Button>
            </>
          )}
          {invoice.status === "sent" && (
            <>
              <Button
                size="sm"
                onClick={() => updateStatus("paid")}
                disabled={actionLoading !== null}
              >
                {actionLoading === "paid" ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle className="mr-1 h-4 w-4" />
                )}
                Mark Paid
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateStatus("overdue")}
                disabled={actionLoading !== null}
              >
                {actionLoading === "overdue" ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="mr-1 h-4 w-4" />
                )}
                Mark Overdue
              </Button>
            </>
          )}
          {invoice.status === "overdue" && (
            <Button
              size="sm"
              onClick={() => updateStatus("paid")}
              disabled={actionLoading !== null}
            >
              {actionLoading === "paid" ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle className="mr-1 h-4 w-4" />
              )}
              Mark Paid
            </Button>
          )}
          {(invoice.status === "draft" ||
            invoice.status === "sent" ||
            invoice.status === "overdue") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateStatus("cancelled")}
              disabled={actionLoading !== null}
            >
              {actionLoading === "cancelled" ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="mr-1 h-4 w-4" />
              )}
              Cancel
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Invoice details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Line Items */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Invoice Items</CardTitle>
              <CardDescription>
                {invoice.items.length} item
                {invoice.items.length !== 1 ? "s" : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.description}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(item.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={3} className="text-right">
                      Subtotal
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(invoice.subtotal)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={3} className="text-right">
                      Tax ({invoice.taxRate}%)
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(invoice.taxAmount)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="text-right text-base font-semibold"
                    >
                      Total
                    </TableCell>
                    <TableCell className="text-right text-base font-bold">
                      {formatCurrency(invoice.total)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </CardContent>
          </Card>

          {/* Notes */}
          {invoice.notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-slate-600">
                  {invoice.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Customer info & dates */}
        <div className="space-y-6">
          {/* Invoice Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Invoice Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Invoice Number
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {invoice.invoiceNumber}
                </p>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Issue Date
                  </p>
                  <p className="text-sm text-slate-900">
                    {formatDate(invoice.issueDate)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Due Date
                  </p>
                  <p className="text-sm text-slate-900">
                    {formatDate(invoice.dueDate)}
                  </p>
                </div>
              </div>
              <Separator />
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Amount Due
                </p>
                <p className="text-2xl font-bold text-slate-900">
                  {formatCurrency(invoice.total)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Customer Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building className="h-4 w-4" />
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm font-semibold text-slate-900">
                {invoice.customer.name}
              </p>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {invoice.customer.email}
                </div>
                {invoice.customer.phone && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {invoice.customer.phone}
                  </div>
                )}
                {customerAddress && (
                  <div className="flex items-start gap-2 text-sm text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{customerAddress}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Created By */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Created By</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium text-slate-900">
                {invoice.user.name}
              </p>
              <p className="text-xs text-slate-500">{invoice.user.email}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
