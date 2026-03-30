"use client";

import { useEffect, useState } from "react";
import { ArrowUpDown, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

interface StockMovement {
  id: string;
  type: string;
  quantity: number;
  reference: string | null;
  notes: string | null;
  createdAt: string;
  product: { name: string; sku: string };
}

const typeStyles: Record<string, string> = {
  in: "bg-emerald-100 text-emerald-700",
  out: "bg-red-100 text-red-700",
  adjustment: "bg-amber-100 text-amber-700",
};

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filter) params.set("type", filter);
    fetch(`/api/inventory/stock-movements?${params}`)
      .then(r => r.json())
      .then(d => {
        setMovements(d.data || []);
        setTotal(d.meta?.total || 0);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [page, filter]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Stock Movements</h2>
        <p className="text-sm text-slate-500">Track all inventory movements</p>
      </div>

      <div className="flex gap-2">
        {["", "in", "out", "adjustment"].map(type => (
          <Button
            key={type}
            variant={filter === type ? "default" : "outline"}
            size="sm"
            onClick={() => { setFilter(type); setPage(1); }}
          >
            {type === "" ? "All" : type === "in" ? "Stock In" : type === "out" ? "Stock Out" : "Adjustments"}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
                  </TableCell>
                </TableRow>
              ) : movements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                    <ArrowUpDown className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                    No stock movements found
                  </TableCell>
                </TableRow>
              ) : (
                movements.map(m => (
                  <TableRow key={m.id}>
                    <TableCell className="text-sm text-slate-500">{formatDate(m.createdAt)}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{m.product.name}</p>
                        <p className="text-xs text-slate-400">{m.product.sku}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={typeStyles[m.type] || ""}>{m.type}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <span className={m.type === "out" ? "text-red-600" : m.type === "in" ? "text-emerald-600" : "text-amber-600"}>
                        {m.type === "out" ? "-" : m.type === "in" ? "+" : ""}{m.quantity}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-slate-500">{m.reference || "—"}</TableCell>
                    <TableCell className="text-sm text-slate-500 max-w-[200px] truncate">{m.notes || "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">{total} total movements</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <span className="flex items-center text-sm text-slate-500">Page {page} of {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}
