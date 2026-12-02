'use client';

import { ExternalLink, ImageOff, Sparkles } from 'lucide-react';
import { StatusBadge } from '@/components/ui/Badge';
import { LiveIndicator, PageHeader } from '@/components/ui/PageHeader';
import { QueryState } from '@/components/ui/States';
import { useInstagramPosts } from '@/hooks/useAdminData';
import { formatDateTime } from '@/lib/format';
import { INSTAGRAM_STATUS_META } from '@/lib/status';
import type { InstagramPost } from '@/lib/types';

function PostCard({ post }: { post: InstagramPost }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="relative aspect-square bg-slate-100">
        {post.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URLs of any host
          <img src={post.imageUrl} alt={post.productName} className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center text-slate-400">
            <ImageOff className="size-8" />
          </div>
        )}
        <div className="absolute left-3 top-3">
          <StatusBadge status={post.status} meta={INSTAGRAM_STATUS_META} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-sm font-semibold text-slate-900">{post.productName}</p>
        <p className="mt-1 line-clamp-4 whitespace-pre-line text-sm text-slate-600">{post.caption}</p>
        {post.hashtags?.length > 0 && (
          <p className="mt-2 line-clamp-2 text-xs text-brand-700">{post.hashtags.join(' ')}</p>
        )}
        {post.error && <p className="mt-2 rounded-md bg-rose-50 px-2 py-1 text-xs text-rose-700">{post.error}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-slate-500">
          <span>{formatDateTime(post.createdAt)}</span>
          {post.permalink && (
            <a
              href={post.permalink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
            >
              View on Instagram <ExternalLink className="size-3" />
            </a>
          )}
        </div>
        <p className="mt-1 text-[11px] text-slate-400">
          {post.captionModel} · {post.imageProvider}
        </p>
      </div>
    </article>
  );
}

export default function AutomationPage() {
  const { data, loading, error } = useInstagramPosts();

  return (
    <>
      <PageHeader
        title="Automation"
        description="Daily AI-generated Instagram posts (caption, image and publish run on a GitHub Actions schedule)."
        actions={<LiveIndicator />}
      />
      <QueryState
        loading={loading}
        error={error}
        empty={data.length === 0}
        emptyIcon={Sparkles}
        emptyTitle="No posts yet"
        emptyDescription="Posts appear here after the daily automation runs."
      >
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      </QueryState>
    </>
  );
}
