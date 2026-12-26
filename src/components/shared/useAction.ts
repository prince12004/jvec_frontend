import { t } from '@/i18n';
import { useRef } from 'react';
import { toast } from 'sonner';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';

// getRandomValues also works on a plain-HTTP network address, where randomUUID does not.
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

/** A write call that reports success or failure; throws so dialogs can stay open. */
export function useAction() {
  const [send, state] = api.useSendMutation();
  // Kept until the server answers, so trying again after a lost connection does not post twice.
  const key = useRef(newKey());
  const run = async (args: Parameters<typeof send>[0], success: string) => {
    try {
      const result = await send({ ...args, headers: { 'Idempotency-Key': key.current } }).unwrap();
      key.current = newKey();
      toast.success(t(success));
      return result;
    } catch (error) {
      if (typeof (error as { status?: unknown }).status === 'number') key.current = newKey();
      toast.error(errorMessage(error));
      throw error;
    }
  };
  return [run, state.isLoading] as const;
}

export function useDownload() {
  const [download, state] = api.useDownloadMutation();
  const run = async (args: Parameters<typeof download>[0]) => {
    try {
      await download(args).unwrap();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  return [run, state.isLoading] as const;
}
