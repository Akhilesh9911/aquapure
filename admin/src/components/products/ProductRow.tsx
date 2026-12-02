'use client';

import { useState } from 'react';
import { ImageOff, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Fields';
import { Toggle } from '@/components/ui/Toggle';
import { useAdminAction } from '@/hooks/useAdminAction';
import { saveDealerPrice, updateProduct } from '@/lib/client/actions';
import { formatInr } from '@/lib/format';
import type { DealerPrice, Product } from '@/lib/types';

interface Draft {
  price: string;
  mrp: string;
  stock: string;
  dealerPrice: string;
  minQty: string;
}

const toDraft = (product: Product, dealer?: DealerPrice): Draft => ({
  price: String(product.price),
  mrp: String(product.mrp),
  stock: String(product.stock),
  dealerPrice: dealer ? String(dealer.price) : '',
  minQty: dealer ? String(dealer.minQty) : '1',
});

const toInt = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value) : NaN);

/** Returns an error message, or the parsed values when the draft is valid. */
function parseDraft(draft: Draft) {
  const price = toInt(draft.price);
  const mrp = toInt(draft.mrp);
  const stock = toInt(draft.stock);
  const hasDealerPrice = draft.dealerPrice.trim() !== '';
  const dealerPrice = toInt(draft.dealerPrice);
  const minQty = toInt(draft.minQty);

  if (!(price > 0) || !(mrp > 0)) return 'Price and MRP must be whole rupees above 0';
  if (mrp < price) return 'MRP cannot be lower than the selling price';
  if (Number.isNaN(stock)) return 'Stock must be a whole number';
  if (hasDealerPrice && !(dealerPrice > 0)) return 'Dealer price must be a whole rupee amount above 0';
  if (hasDealerPrice && !(minQty >= 1)) return 'Dealer min qty must be at least 1';
  return { price, mrp, stock, dealer: hasDealerPrice ? { price: dealerPrice, minQty } : null };
}

function NumberCell({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <Input
      aria-label={label}
      inputMode="numeric"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-24 py-1.5"
    />
  );
}

export function ProductRow({ product, dealerPrice }: { product: Product; dealerPrice?: DealerPrice }) {
  const { db, busy, run } = useAdminAction();
  const [draft, setDraft] = useState<Draft | null>(null);
  const field = (key: keyof Draft) => (value: string) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  async function save() {
    if (!draft) return;
    const parsed = parseDraft(draft);
    if (typeof parsed === 'string') {
      toast.error(parsed);
      return;
    }
    const saved = await run('save', {
      write: async () => {
        await updateProduct(db, product.id, { price: parsed.price, mrp: parsed.mrp, stock: parsed.stock });
        if (parsed.dealer) await saveDealerPrice(db, { productId: product.id, ...parsed.dealer });
      },
      success: `${product.name} updated`,
    });
    if (saved) setDraft(null);
  }

  const toggleActive = (active: boolean) =>
    run('active', {
      write: () => updateProduct(db, product.id, { active }),
      success: `${product.name} ${active ? 'is now live' : 'hidden from the app'}`,
    });

  return (
    <tr className={product.active ? '' : 'bg-slate-50/70'}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URLs of any host
            <img src={product.imageUrl} alt="" className="size-11 shrink-0 rounded-lg bg-slate-100 object-cover" />
          ) : (
            <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400">
              <ImageOff className="size-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="max-w-64 truncate font-medium text-slate-900">{product.name}</p>
            <p className="text-xs capitalize text-slate-500">
              {product.brand} · {product.category}
            </p>
          </div>
        </div>
      </td>
      {draft ? (
        <>
          <td className="px-4 py-3">
            <div className="flex gap-2">
              <NumberCell label="Price" value={draft.price} onChange={field('price')} />
              <NumberCell label="MRP" value={draft.mrp} onChange={field('mrp')} />
            </div>
          </td>
          <td className="px-4 py-3">
            <div className="flex gap-2">
              <NumberCell label="Dealer price" value={draft.dealerPrice} onChange={field('dealerPrice')} />
              <NumberCell label="Dealer min qty" value={draft.minQty} onChange={field('minQty')} />
            </div>
          </td>
          <td className="px-4 py-3">
            <NumberCell label="Stock" value={draft.stock} onChange={field('stock')} />
          </td>
        </>
      ) : (
        <>
          <td className="whitespace-nowrap px-4 py-3">
            <p className="font-semibold text-slate-900">{formatInr(product.price)}</p>
            {product.mrp > product.price && <p className="text-xs text-slate-400 line-through">{formatInr(product.mrp)}</p>}
          </td>
          <td className="whitespace-nowrap px-4 py-3">
            {dealerPrice ? (
              <>
                <p className="font-medium text-slate-900">{formatInr(dealerPrice.price)}</p>
                <p className="text-xs text-slate-500">min {dealerPrice.minQty} units</p>
              </>
            ) : (
              <span className="text-xs text-slate-400">Not set</span>
            )}
          </td>
          <td className="px-4 py-3">
            {product.stock > 0 ? (
              <Badge tone={product.stock < 10 ? 'warning' : 'success'}>{product.stock} in stock</Badge>
            ) : (
              <Badge tone="danger">Out of stock</Badge>
            )}
          </td>
        </>
      )}
      <td className="px-4 py-3">
        <Toggle
          checked={product.active}
          onChange={toggleActive}
          label={`${product.name} active`}
          disabled={busy !== null}
        />
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right">
        {draft ? (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)} disabled={busy !== null}>
              Cancel
            </Button>
            <Button size="sm" onClick={save} loading={busy === 'save'}>
              Save
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setDraft(toDraft(product, dealerPrice))}>
            <Pencil className="size-3.5" /> Edit
          </Button>
        )}
      </td>
    </tr>
  );
}
