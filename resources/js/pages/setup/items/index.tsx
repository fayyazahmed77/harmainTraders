"use client";

import * as React from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Plus, FileSpreadsheet, Download } from "lucide-react";
import { BreadcrumbItem } from "@/types";
import { router, Link, usePage } from "@inertiajs/react";
import { DataTable } from "@/components/setup/items/DataTable";

const breadcrumbs: BreadcrumbItem[] = [
  { title: "Items", href: "#" },
  { title: "List", href: "/items" },
];

interface FilterData {
  category_id?: string;
  company_id?: string;
  status?: string;
  stock_status?: string;
  search?: string;
}

interface SummaryData {
  total_items: number;
  active_items: number;
  stock_value: number;
  out_of_stock: number;
  low_stock: number;
}

interface Item {
  id: number;
  code: string;
  title: string;
  company: string;
  category: { id: number; name: string };
  type: string;
  trade_price: string;
  retail: string;
  retail_tp_diff?: string | number | null;
  discount?: string | number | null;
  pt2?: string | number | null;
  pt3?: string | number | null;
  pt4?: string | number | null;
  pt5?: string | number | null;
  pt6?: string | number | null;
  pt7?: string | number | null;
  scheme?: string | null;
  scheme2?: string | null;
  stock_1: string | number;
  stock_2: string | number;
  opening_stock_1?: number;
  opening_stock_2?: number;
  opening_total_pcs?: number;
  available_stock?: number;
  available_full?: number;
  available_pcs?: number;
  stock_breakdown?: string;
  is_negative_stock?: boolean;
  purchase_pcs?: number;
  sale_pcs?: number;
  sale_return_pcs?: number;
  purchase_return_pcs?: number;
  net_movement_pcs?: number;
  is_import: boolean;
  is_active: boolean;
  created_at: string;
  packing_qty: string | number;
  reorder_level: string | number;
  primary_image_url?: string;
}

interface Category {
  id: number;
  name: string;
}

interface Company {
  id: number;
  title: string;
}

interface Props {
  items: Item[];
  summary: SummaryData;
  filters: FilterData;
  categories: Category[];
  companies?: Company[];
  isLimited?: boolean;
}

import ItemsSummary from "./ItemsSummary";
import ItemsFilters from "./ItemsFilters";

export default function ItemsPage({ items, summary, filters, categories, companies = [], isLimited }: Props) {
  function routeHelper(name: string): string {
    if (name === "items.create") return "/items/create";
    if (name === "items.bulk-upload") return "/items/bulk-upload";
    return "/";
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 61)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader breadcrumbs={breadcrumbs} />

        <div className="mt-4 sm:mt-6 px-3 sm:px-4 md:px-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4 gap-3">
            <div>
              <h1 className="text-2xl font-bold mb-1">Items List</h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Manage and view all your items.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a href="/items/bulk-upload/sample?format=xlsx" download>
                <Button variant="outline" size="sm" className="border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300">
                  <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Export Excel
                </Button>
              </a>
              <a href="/items/bulk-upload/sample?format=csv" download>
                <Button variant="outline" size="sm" className="border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300">
                  <Download className="mr-1.5 h-3.5 w-3.5 text-sky-600 dark:text-sky-400" /> Export CSV
                </Button>
              </a>
              <Link href={routeHelper("items.bulk-upload")}>
                <Button variant="outline" size="sm" className="border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40">
                  <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Bulk Upload
                </Button>
              </Link>
              <Link href={routeHelper("items.create")}>
                <Button size="sm">
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Item
                </Button>
              </Link>
            </div>
          </div>

          <ItemsSummary summary={summary} />

          <ItemsFilters filters={filters} categories={categories} companies={companies} />

          {isLimited && (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-semibold">
              <span className="flex items-center gap-2">
                <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 110 20A10 10 0 0112 2z" /></svg>
                Showing latest 100 items for fast loading. Apply search, category, or stock filter to search all items.
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-3 text-xs font-bold border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900 shrink-0"
                onClick={() => router.get("/items", { all: "true" }, { preserveState: true, preserveScroll: true })}
              >
                Load All
              </Button>
            </div>
          )}

          {items.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              No items found.
            </div>
          ) : (
            <DataTable data={items} />
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
