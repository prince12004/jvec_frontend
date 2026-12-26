import { lower, t } from '@/i18n';
import { Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { ApiFailure } from '@/api/types';
import { useDownload } from '@/components/shared/useAction';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { MasterDef } from './types';

export function ImportDialog({ def }: { def: MasterDef }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File>();
  const [problems, setProblems] = useState<ApiFailure['errors']>([]);
  const [checked, setChecked] = useState<number>();
  const [send, { isLoading }] = api.useSendMutation();
  const [download] = useDownload();

  const reset = () => {
    setFile(undefined);
    setProblems([]);
    setChecked(undefined);
  };

  const run = async (dryRun: boolean) => {
    const body = new FormData();
    body.append('file', file!);
    setProblems([]);
    try {
      const result = (await send({ url: `/masters/${def.kind}/import?dryRun=${dryRun}`, method: 'POST', body }).unwrap()) as { rows: number };
      if (dryRun) setChecked(result.rows);
      else {
        toast.success(t('{count} records imported', { count: result.rows }));
        setOpen(false);
        reset();
      }
    } catch (error) {
      setProblems((error as { data?: ApiFailure }).data?.errors ?? []);
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (setOpen(next), !next && reset())}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload />{' '}{t('Import')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t('Import {name}', { name: lower(t(def.label)) })}</DialogTitle>
        <DialogDescription>{t('CSV file, saved from Excel as "CSV UTF-8". Nothing is imported unless every row is valid.')}</DialogDescription>
        <div className="mt-5 space-y-4">
          <Button variant="outline" size="sm" onClick={() => download({ url: `/masters/${def.kind}/import-template`, filename: `${def.kind}-template.csv` })}>
            {t('Download template')}
          </Button>
          <input type="file" accept=".csv" aria-label={t('CSV file')} className="block w-full rounded-lg border border-dashed bg-muted/30 p-4" onChange={(e) => (reset(), setFile(e.target.files?.[0]))} />
          {checked !== undefined && <p className="rounded-lg border border-success/25 bg-success/5 p-3 font-medium text-success">{t('{count} rows are ready to import.', { count: checked })}</p>}
          {problems.length > 0 && (
            <ul role="alert" className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-xs text-destructive">
              {problems.map((p, i) => (
                <li key={i}>
                  {p.field}: {t(p.message)}
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={!file} loading={isLoading} onClick={() => run(true)}>
              {t('Check file')}
            </Button>
            <Button disabled={!file || checked === undefined} onClick={() => run(false)}>
              {t('Import')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
