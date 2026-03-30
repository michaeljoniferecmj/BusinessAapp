"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface Category {
  id: string;
  name: string;
}

const UNIT_OPTIONS = [
  { value: "pcs", label: "Pieces (pcs)" },
  { value: "kg", label: "Kilograms (kg)" },
  { value: "lbs", label: "Pounds (lbs)" },
  { value: "boxes", label: "Boxes" },
  { value: "packs", label: "Packs" },
  { value: "licenses", label: "Licenses" },
];

export default function NewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    categoryId: "",
    unitPrice: "",
    costPrice: "",
    quantity: "",
    reorderLevel: "10",
    unit: "pcs",
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/inventory/categories");
      if (!res.ok) throw new Error("Failed to fetch categories");
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear field error on change
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};

    if (!form.name.trim()) {
      errors.name = "Product name is required.";
    }

    const unitPrice = parseFloat(form.unitPrice);
    if (isNaN(unitPrice) || unitPrice < 0) {
      errors.unitPrice = "Enter a valid unit price.";
    }

    const costPrice = parseFloat(form.costPrice);
    if (form.costPrice && (isNaN(costPrice) || costPrice < 0)) {
      errors.costPrice = "Enter a valid cost price.";
    }

    const quantity = parseInt(form.quantity);
    if (form.quantity && (isNaN(quantity) || quantity < 0)) {
      errors.quantity = "Enter a valid quantity.";
    }

    const reorderLevel = parseInt(form.reorderLevel);
    if (form.reorderLevel && (isNaN(reorderLevel) || reorderLevel < 0)) {
      errors.reorderLevel = "Enter a valid reorder level.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        name: form.name.trim(),
        unitPrice: parseFloat(form.unitPrice),
        unit: form.unit,
      };

      if (form.description.trim()) {
        body.description = form.description.trim();
      }

      if (form.categoryId && form.categoryId !== "none") {
        body.categoryId = form.categoryId;
      }

      if (form.costPrice) {
        body.costPrice = parseFloat(form.costPrice);
      }

      if (form.quantity) {
        body.quantity = parseInt(form.quantity);
      }

      if (form.reorderLevel) {
        body.reorderLevel = parseInt(form.reorderLevel);
      }

      const res = await fetch("/api/inventory/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create product");
      }

      const product = await res.json();
      router.push(`/dashboard/products/${product.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/products">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Add New Product
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Fill in the details below to add a new product to your inventory.
          </p>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Basic Information</CardTitle>
            <CardDescription>
              Enter the core details for this product.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">
                Product Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                placeholder="e.g. Wireless Bluetooth Headset"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
              />
              {fieldErrors.name && (
                <p className="text-xs text-red-500">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                rows={3}
                placeholder="Optional product description..."
                className="flex w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={form.categoryId || "none"}
                onValueChange={(val) =>
                  updateField("categoryId", val === "none" ? "" : val)
                }
              >
                <SelectTrigger id="category">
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
          </CardContent>
        </Card>

        <Separator className="my-6" />

        {/* Pricing */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pricing</CardTitle>
            <CardDescription>
              Set the selling and cost price for this product.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="unitPrice">
                  Unit Price ($) <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="unitPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.unitPrice}
                  onChange={(e) => updateField("unitPrice", e.target.value)}
                />
                {fieldErrors.unitPrice && (
                  <p className="text-xs text-red-500">
                    {fieldErrors.unitPrice}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="costPrice">Cost Price ($)</Label>
                <Input
                  id="costPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.costPrice}
                  onChange={(e) => updateField("costPrice", e.target.value)}
                />
                {fieldErrors.costPrice && (
                  <p className="text-xs text-red-500">
                    {fieldErrors.costPrice}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Separator className="my-6" />

        {/* Inventory */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Inventory</CardTitle>
            <CardDescription>
              Set stock quantities and measurement units.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="quantity">Initial Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.quantity}
                  onChange={(e) => updateField("quantity", e.target.value)}
                />
                {fieldErrors.quantity && (
                  <p className="text-xs text-red-500">
                    {fieldErrors.quantity}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="reorderLevel">Reorder Level</Label>
                <Input
                  id="reorderLevel"
                  type="number"
                  min="0"
                  placeholder="10"
                  value={form.reorderLevel}
                  onChange={(e) => updateField("reorderLevel", e.target.value)}
                />
                {fieldErrors.reorderLevel && (
                  <p className="text-xs text-red-500">
                    {fieldErrors.reorderLevel}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <Select
                  value={form.unit}
                  onValueChange={(val) => updateField("unit", val)}
                >
                  <SelectTrigger id="unit">
                    <SelectValue placeholder="Select unit" />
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
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="mt-6 flex items-center justify-end gap-3">
          <Link href="/dashboard/products">
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Create Product
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
