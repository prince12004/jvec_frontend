// Bill photos for a new gate entry or pass: they are kept with the record and, where reading is
// switched on, used to fill the form. The guard still checks every value and saves it.
import { Camera, ScanLine, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { t } from '@/i18n';
import type { Values } from '@/features/masters/types';
import type { OperationDef } from './types';

export interface Reading {
  values: Values;
  review: { field: string; label: string; problem: string }[];
  duplicate: { id: string; number: string } | null;
  partyName: string | null;
}

const MAX_PAGES = 4;
const LONGEST_SIDE = 2000;

/** A phone photo is far larger than needed to read a bill. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
    if (scale === 1 && file.size < 1_500_000) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

function Preview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return (
    <li className="relative w-28">
      <a href={url} target="_blank" rel="noreferrer" className="block h-28 overflow-hidden rounded-lg border bg-card">
        {file.type.startsWith('image/') ? <img src={url} alt={file.name} className="size-full object-cover" /> : <span className="flex size-full items-center justify-center p-2 text-center text-xs break-all">{file.name}</span>}
      </a>
      <button type="button" aria-label={t('Remove {name}', { name: file.name })} onClick={onRemove} className="absolute -right-2 -top-2 rounded-full border bg-card p-1 shadow-card">
        <X className="size-3.5" />
      </button>
    </li>
  );
}

export function BillReader({ def, files, onFiles, reading, onRead }: { def: OperationDef; files: File[]; onFiles: (files: File[]) => void; reading?: Reading; onRead: (reading: Reading) => void }) {
  const [send, { isLoading }] = api.useSendMutation();
  const id = useId();

  const add = async (chosen: FileList | null) => {
    if (!chosen?.length) return;
    if (files.length + chosen.length > MAX_PAGES) toast.error(t('At most 4 pages for one bill'));
    const next = await Promise.all([...chosen].slice(0, MAX_PAGES - files.length).map(shrink));
    onFiles([...files, ...next]);
  };

  const read = async () => {
    const body = new FormData();
    files.forEach((file) => body.append('files', file));
    try {
      onRead((await send({ url: `/${def.kind}/scan`, method: 'POST', body }).unwrap()) as Reading);
      toast.success(t('Bill read. Check every value before saving.'));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Card className="mb-5">
      <CardHeader>
        <CardTitle>{t('Bill photos')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label htmlFor={id} className="field-label mb-2 flex items-center gap-2">
            <Camera className="size-4 text-muted-foreground" aria-hidden />
            {t('Take or choose a clear photo of the bill or challan')}
          </label>
          <input
            id={id}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,.pdf"
            className="block text-sm"
            disabled={files.length >= MAX_PAGES}
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-4">
            {files.map((file, i) => (
              <Preview key={`${file.name}-${i}`} file={file} onRemove={() => onFiles(files.filter((_, j) => j !== i))} />
            ))}
          </ul>
        )}
        {def.scan === 'on' ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={read} disabled={!files.length} loading={isLoading}>
              <ScanLine /> {t('Read bill')}
            </Button>
            <p className="text-xs text-muted-foreground">{t('Reading fills the form below and replaces what is typed there. Nothing is saved until you press Save.')}</p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{t('Automatic reading is not switched on. Type the details from the bill. The photos are kept with the entry.')}</p>
        )}
        {reading?.duplicate && (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 font-medium">
            {t('This bill is already entered:')}{' '}
            <Link className="text-link" to={`/ops/${def.kind}/${reading.duplicate.id}`}>
              {reading.duplicate.number}
            </Link>
          </p>
        )}
        {reading && (
          <div role="status" className="rounded-lg border border-warning/30 bg-warning/[0.07] p-3">
            <p className="font-medium">{t('Check every value against the bill before saving.')}</p>
            {reading.partyName && (
              <p className="mt-1 text-xs">
                {t('Name on the bill:')} {reading.partyName}
              </p>
            )}
            {reading.review.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-xs">
                {reading.review.map((r) => {
                  const row = r.field.match(/^lines\.(\d+)\./);
                  return (
                    <li key={r.field}>
                      {row ? t('Row {number}, {column}: {problem}', { number: Number(row[1]) + 1, column: t(r.label), problem: t(r.problem) }) : `${t(r.label)}: ${t(r.problem)}`}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
