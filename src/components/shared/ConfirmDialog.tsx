import { t } from '@/i18n';
import * as Primitive from '@radix-ui/react-alert-dialog';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  trigger: ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  /** Reject (throw) to keep the dialog open. */
  onConfirm: () => Promise<unknown> | unknown;
}

export function ConfirmDialog({ trigger, title, description, confirmLabel = 'Confirm', destructive, onConfirm }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      // The caller reports the error; the user can retry or cancel.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Primitive.Root open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 animate-fade bg-[#1c0d0a]/60 backdrop-blur-[3px]" />
        <Primitive.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 animate-rise rounded-2xl border bg-card p-6 shadow-overlay">
          <Primitive.Title className="font-display text-xl font-semibold">{t(title)}</Primitive.Title>
          <Primitive.Description className="mt-2 text-sm text-muted-foreground">{t(description)}</Primitive.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Primitive.Cancel asChild>
              <Button variant="outline" disabled={busy}>
                {t('Cancel')}
              </Button>
            </Primitive.Cancel>
            <Button variant={destructive ? 'destructive' : 'default'} loading={busy} onClick={confirm}>
              {t(confirmLabel)}
            </Button>
          </div>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
