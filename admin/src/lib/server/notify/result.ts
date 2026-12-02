import 'server-only';
import type { ChannelResult } from '@/lib/types';

export const sent = (): ChannelResult => ({ status: 'sent' });
export const skipped = (reason: string): ChannelResult => ({ status: 'skipped', reason });

/** Runs a delivery attempt; any error becomes a `failed` result (notifications never throw). */
export async function attempt(channel: string, send: () => Promise<ChannelResult>): Promise<ChannelResult> {
  try {
    const result = await send();
    if (result.status === 'skipped') console.info(`[notify:${channel}] skipped: ${result.reason}`);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[notify:${channel}] failed: ${message}`);
    return { status: 'failed', error: message };
  }
}
