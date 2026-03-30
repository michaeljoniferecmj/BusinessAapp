"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  Loader2,
  Plus,
  Pencil,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
  Save,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
}

interface StockMovement {
  id: string;
  productId: string;
  type: string;
  quantity: number;
  reference: string | null;
  notes: string | null;
  createdAt: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  categoryId: string | null;
  unitPrice: number;
  costPrice: number;
  quantity: number;
  reorderLevel: number;
  unit: string;
  status: string;
  category: Category | null;
  stockMovements: StockMovement[];
  createdAt: string;
  updatedAt: string;
}

const UNIT_OPTIONS = [
  { value: "pcs", label: "Pieces (pcs)" },
  { value: "kg", label: "Kilograms (kg)" },
  { value: "lbs", label: "Pounds (lbs)" },
  { value: "boxes", label: "Boxes" },
  { value: "packs", label: "Packs" },
  { value: "licenses", label: "Licenses" },
];

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Stock movement dialog
  const [movementOpen, setMovementOpen] = useState(false);
  const [movementForm, setMovementForm] = useState({
    type: "in",
    quantity: "",
    reference: "",
    notes: "",
  });
  const [movementSubmitting, setMovementSubmitting] = useState(false);
  const [movementError, setMovementError] = useState<string | null>(null);

  // Edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    categoryId: "",
    unitPrice: "",
    costPrice: "",
    reorderLevel: "",
    unit: "pcs",
    status: "active",
  });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const fetchProduct = useCallback(async () => {
    try {
      const res = await fetch(`/api/inventory/products/${productId}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError("Product not found.");
          return;
        }
        throw new Error("Failed to fetch product");
      }
      const data = await res.json();
      setProduct(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/inventory/categories");
      if (!res.ok) return;
      const data = await res.json();
      setCategories(data);
    } catch {
      // Silently fail - categories are optional for the edit form
    }
  }, []);

  useEffect(() => {
    fetchProduct();
    fetchCategories();
  }, [fetchProduct, fetchCategories]);

  // Populate edit form when product loads or edit dialog opens
  useEffect(() => {
    if (product && editOpen) {
      setEditForm({
        name: product.name,
        description: product.description || "",
        categoryId: product.categoryId || "",
        unitPrice: product.unitPrice.toString(),
        costPrice: product.costPrice.toString(),
        reorderLevel: product.reorderLevel.toString(),
        unit: product.unit,
        status: product.status,
      });
      setEditError(null);
    }
  }, [product, editOpen]);

  async function handleStockMovement(e: React.FormEvent) {
    e.preventDefault();
    setMovementError(null);

    const quantity = parseInt(movementForm.quantity);
    if (isNaN(quantity) || quantity < 1) {
      setMovementError("Enter a valid quantity (minimum 1).");
      return;
    }

    setMovementSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        productId,
        type: movementForm.type,
        quantity,
      };

      if (movementForm.reference.trim()) {
        body.reference = movementForm.reference.trim();
      }
      if (movementForm.notes.trim()) {
        body.notes = movementForm.notes.trim();
      }

      const res = await fetch("/api/inventory/stock-movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to record stock movement");
      }

      // Reset form and close dialog
      setMovementForm({ type: "in", quantity: "", reference: "", notes: "" });
      setMovementOpen(false);

      // Refresh product data
      setLoading(true);
      await fetchProduct();
    } catch (err) {
      setMovementError(
        err instanceof Error ? err.message : "An error occurred"
      );
    } finally {
      setMovementSubmitting(false);
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    setEditError(null);

    if (!editForm.name.trim()) {
      setEditError("Product name is required.");
      return;
    }

    const unitPrice = parseFloat(editForm.unitPrice);
    if (isNaN(unitPrice) || unitPrice < 0) {
      setEditError("Enter a valid unit price.");
      return;
    }

    setEditSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        name: editForm.name.trim(),
        unitPrice,
        unit: editForm.unit,
        status: editForm.status,
      };

      body.description = editForm.description.trim() || null;
      body.categoryId =
        editForm.categoryId && editForm.categoryId !== "none"
          ? editForm.categoryId
          : null;

      if (editForm.costPrice) {
        body.costPrice = parseFloat(editForm.costPrice);
      }

      if (editForm.reorderLevel) {
        body.reorderLevel = parseInt(editForm.reorderLevel);
      }

      const res = await fetch(`/api/inventory/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update product");
      }

      setEditOpen(false);

      // Refresh product data
      setLoading(true);
      await fetchProduct();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setEditSubmitting(false);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case "active":
        return <Badge variant="success">Active</Badge>;
      case "inactive":
        return <Badge variant="secondary">Inactive</Badge>;
      case "discontinued":
        return <Badge variant="destructive">Discontinued</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  }

  function getMovementTypeBadge(type: string) {
    switch (type) {
      case "in":
        return (
          <Badge variant="success">
            <ArrowDownToLine className="mr-1 h-3 w-3" />
            Stock In
          </Badge>
        );
      case "out":
        return (
          <Badge variant="destructive">
            <ArrowUpFromLine className="mr-1 h-3 w-3" />
            Stock Out
          </Badge>
        );
      case "adjustment":
        return (
          <Badge variant="warning">
            <RefreshCw className="mr-1 h-3 w-3" />
            Adjustment
          </Badge>
        );
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  }

  function getStockLevelColor(quantity: number, reorderLevel: number) {
    if (quantity === 0) return "bg-red-500";
    if (quantity <= reorderLevel) return "bg-amber-500";
    return "bg-emerald-500";
  }

  function getStockPercentage(quantity: number, reorderLevel: number) {
    // Show the bar relative to a reasonable max (3x reorder level or 100)
    const max = Math.max(reorderLevel * 3, 100);
    return Math.min((quantity / max) * 100, 100);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        <span className="ml-2 text-sm text-slate-500">Loading product...</span>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="rounded-full bg-slate-100 p-3">
          <Package className="h-6 w-6 text-slate-400" />
        </div>
        <p className="mt-3 text-sm font-medium text-slate-900">
          {error || "Product not found"}
        </p>
        <Link href="/dashboard/products" className="mt-4">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Products
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/products">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {product.name}
              </h2>
              {getStatusBadge(product.status)}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              SKU: {product.sku}
              {product.category && (
                <span className="ml-3">Category: {product.category.name}</span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={movementOpen} onOpenChange={setMovementOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Record Stock Movement
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleStockMovement}>
                <DialogHeader>
                  <DialogTitle>Record Stock Movement</DialogTitle>
                  <DialogDescription>
                    Add a stock in, stock out, or adjustment for{" "}
                    {product.name}. Current stock:{" "}
                    <span className="font-medium">{product.quantity}</span>{" "}
                    {product.unit}.
                  </DialogDescription>
                </DialogHeader>

                {movementError && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2">
                    <p className="text-sm text-red-700">{movementError}</p>
                  </div>
                )}

                <div className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <Label>Movement Type</Label>
                    <Select
                      value={movementForm.type}
                      onValueChange={(val) =>
                        setMovementForm((prev) => ({ ...prev, type: val }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="in">Stock In</SelectItem>
                        <SelectItem value="out">Stock Out</SelectItem>
                        <SelectItem value="adjustment">Adjustment</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-slate-500">
                      {movementForm.type === "in" &&
                        "Adds to current stock quantity."}
                      {movementForm.type === "out" &&
                        "Subtracts from current stock quantity."}
                      {movementForm.type === "adjustment" &&
                        "Sets the stock to this exact quantity."}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="movement-quantity">Quantity</Label>
                    <Input
                      id="movement-quantity"
                      type="number"
                      min="1"
                      placeholder="Enter quantity"
                      value={movementForm.quantity}
                      onChange={(e) =>
                        setMovementForm((prev) => ({
                          ...prev,
                          quantity: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="movement-reference">Reference</Label>
                    <Input
                      id="movement-reference"
                      placeholder="e.g. PO-12345, INV-001"
                      value={movementForm.reference}
                      onChange={(e) =>
                        setMovementForm((prev) => ({
                          ...prev,
                          reference: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="movement-notes">Notes</Label>
                    <textarea
                      id="movement-notes"
                      rows={2}
                      placeholder="Optional notes..."
                      className="flex w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
                      value={movementForm.notes}
                      onChange={(e) =>
                        setMovementForm((prev) => ({
                          ...prev,
                          notes: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <DialogFooter className="mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setMovementOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={movementSubmitting}>
                    {movementSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Record Movement"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Pencil className="mr-2 h-4 w-4" />
                Edit Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
              <form onSubmit={handleEdit}>
                <DialogHeader>
                  <DialogTitle>Edit Product</DialogTitle>
                  <DialogDescription>
                    Update the details for {product.name}.
                  </DialogDescription>
                </DialogHeader>

                {editError && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2">
                    <p className="text-sm text-red-700">{editError}</p>
                  </div>
                )}

                <div className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-name">
                      Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="edit-name"
                      value={editForm.name}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-description">Description</Label>
                    <textarea
                      id="edit-description"
                      rows={2}
                      className="flex w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={editForm.categoryId || "none"}
                      onValueChange={(val) =>
                        setEditForm((prev) => ({
                          ...prev,
                          categoryId: val === "none" ? "" : val,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Category</SelectItem>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="edit-unitPrice">
                        Unit Price ($) <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="edit-unitPrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={editForm.unitPrice}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            unitPrice: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-costPrice">Cost Price ($)</Label>
                      <Input
                        id="edit-costPrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={editForm.costPrice}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            costPrice: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <Label htmlFor="edit-reorderLevel">Reorder Level</Label>
                      <Input
                        id="edit-reorderLevel"
                        type="number"
                        min="0"
                        value={editForm.reorderLevel}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            reorderLevel: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Unit</Label>
                      <Select
                        value={editForm.unit}
                        onValueChange={(val) =>
                          setEditForm((prev) => ({ ...prev, unit: val }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {UNIT_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select
                        value={editForm.status}
                        onValueChange={(val) =>
                          setEditForm((prev) => ({ ...prev, status: val }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="discontinued">
                            Discontinued
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <DialogFooter className="mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={editSubmitting}>
                    {editSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Product Info Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Unit Price
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(product.unitPrice)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Cost: {formatCurrency(product.costPrice)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Current Stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {product.quantity}{" "}
              <span className="text-sm font-normal text-slate-500">
                {product.unit}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Reorder level: {product.reorderLevel}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Stock Value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(product.quantity * product.costPrice)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Based on cost price
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Margin
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {product.costPrice > 0
                ? (
                    ((product.unitPrice - product.costPrice) /
                      product.unitPrice) *
                    100
                  ).toFixed(1) + "%"
                : "--"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Profit per unit:{" "}
              {formatCurrency(product.unitPrice - product.costPrice)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Stock Level Indicator */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Stock Level</CardTitle>
          <CardDescription>
            {product.quantity === 0
              ? "Out of stock. Reorder immediately."
              : product.quantity <= product.reorderLevel
              ? "Stock is below reorder level. Consider restocking."
              : "Stock level is healthy."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">
                {product.quantity} / {Math.max(product.reorderLevel * 3, 100)}{" "}
                {product.unit}
              </span>
              {product.quantity <= product.reorderLevel && (
                <span className="flex items-center gap-1 text-amber-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {product.quantity === 0 ? "Out of Stock" : "Low Stock"}
                </span>
              )}
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${getStockLevelColor(
                  product.quantity,
                  product.reorderLevel
                )}`}
                style={{
                  width: `${getStockPercentage(
                    product.quantity,
                    product.reorderLevel
                  )}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>0</span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />
                Reorder Level ({product.reorderLevel})
              </span>
              <span>{Math.max(product.reorderLevel * 3, 100)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Product Details */}
      {product.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Stock Movement History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Stock Movement History</CardTitle>
            <CardDescription>
              Recent stock changes for this product.
            </CardDescription>
          </div>
          <Link href={`/dashboard/stock-movements?productId=${productId}`}>
            <Button variant="outline" size="sm">
              View All
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {product.stockMovements.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="rounded-full bg-slate-100 p-3">
                <RefreshCw className="h-5 w-5 text-slate-400" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-900">
                No stock movements yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Record a stock movement to track inventory changes.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {product.stockMovements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell className="text-sm text-slate-600">
                      {formatDate(movement.createdAt)}
                    </TableCell>
                    <TableCell>
                      {getMovementTypeBadge(movement.type)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {movement.type === "in" && "+"}
                      {movement.type === "out" && "-"}
                      {movement.quantity}
                    </TableCell>
                    <TableCell>
                      {movement.reference ? (
                        <span className="font-mono text-xs text-slate-600">
                          {movement.reference}
                        </span>
                      ) : (
                        <span className="text-sm text-slate-400">--</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {movement.notes ? (
                        <span className="text-sm text-slate-600">
                          {movement.notes}
                        </span>
                      ) : (
                        <span className="text-sm text-slate-400">--</span>
                      )}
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
