'use client';

import { useState } from 'react';
import { Package } from 'lucide-react';
import { ProductRow } from '@/components/products/ProductRow';
import { Card } from '@/components/ui/Card';
import { SearchInput, Select } from '@/components/ui/Fields';
import { PageHeader } from '@/components/ui/PageHeader';
import { QueryState } from '@/components/ui/States';
import { useDealerPrices, useProducts } from '@/hooks/useAdminData';
import { PRODUCT_CATEGORIES, type ProductCategory } from '@/lib/types';

export default function ProductsPage() {
  const products = useProducts();
  const { byProduct } = useDealerPrices();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | 'all'>('all');

  const term = search.trim().toLowerCase();
  const visible = products.data.filter(
    (product) =>
      (category === 'all' || product.category === category) &&
      (!term || product.name.toLowerCase().includes(term) || product.brand?.toLowerCase().includes(term)),
  );
  const activeCount = products.data.filter((product) => product.active).length;

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.data.length} products · ${activeCount} live in the app. Prices are whole rupees.`}
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search products or brands" />
          <Select
            aria-label="Filter by category"
            className="sm:ml-auto sm:w-48"
            value={category}
            onChange={(event) => setCategory(event.target.value as ProductCategory | 'all')}
          >
            <option value="all">All categories</option>
            {PRODUCT_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {value[0].toUpperCase() + value.slice(1)}
              </option>
            ))}
          </Select>
        </div>
        <QueryState
          loading={products.loading}
          error={products.error}
          empty={visible.length === 0}
          emptyIcon={Package}
          emptyTitle={products.data.length === 0 ? 'No products yet' : 'No products match'}
          emptyDescription={products.data.length === 0 ? 'Run the catalog seed script to add products.' : undefined}
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Price / MRP</th>
                  <th className="px-4 py-3">Dealer price / min qty</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Active</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((product) => (
                  <ProductRow key={product.id} product={product} dealerPrice={byProduct.get(product.id)} />
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
      </Card>
    </>
  );
}
