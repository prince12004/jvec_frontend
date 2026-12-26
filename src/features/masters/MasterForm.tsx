import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { createContext, useContext, useId, useState } from 'react';
import { FormProvider, useFieldArray, useForm, useFormContext, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { applyFieldErrors, errorMessage } from '@/api/errors';
import { SelectField, TextAreaField, TextField } from '@/components/shared/FormFields';
import { Button } from '@/components/ui/button';
import { words, useOptions, withCurrent } from './display';
import type { FieldDef, MasterDef, MasterRecord, Values } from './types';

// The browser checks only that required fields are filled; the server owns the rules.
const schemaFor = (fields: FieldDef[]): z.ZodType =>
  z.looseObject(
    Object.fromEntries(
      fields
        .filter((f) => f.required)
        .map((f) => [f.name, f.type === 'rows' ? z.array(schemaFor(f.columns!)).min(1, 'Add at least one row') : z.string('Required').trim().min(1, 'Required')]),
    ),
  );

const toForm = (fields: FieldDef[], values: Values | undefined): Values =>
  Object.fromEntries(
    fields.map((f) => {
      const value = values?.[f.name];
      if (f.type === 'rows') return [f.name, ((value as Values[] | undefined) ?? []).map((row) => toForm(f.columns!, row))];
      return [f.name, value === null || value === undefined ? '' : String(value)];
    }),
  );

function FileField({ name, label }: { name: string; label: string }) {
  const { watch, setValue } = useFormContext();
  const [send, { isLoading }] = api.useSendMutation();
  const id = useId();
  const attached = watch(name) as string;

  const upload = async (file: File) => {
    const body = new FormData();
    body.append('entityType', 'material_certificate');
    body.append('file', file);
    try {
      const saved = (await send({ url: '/attachments', method: 'POST', body }).unwrap()) as { id: string };
      setValue(name, saved.id, { shouldDirty: true });
      toast.success(t('File uploaded'));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="field-label">
        {t(label)}
      </label>
      <input id={id} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.csv" disabled={isLoading} onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
      {attached && <p className="text-xs text-success">{t('A file is attached.')}</p>}
    </div>
  );
}

const SavedLabels = createContext<Record<string, string>>({});

function Field({ field, name }: { field: FieldDef; name: string }) {
  const offered = useOptions(field.type === 'ref' ? field.ref : undefined);
  const saved = useContext(SavedLabels);
  const value = useWatch({ name }) as string;
  const options = field.type === 'ref' ? withCurrent(offered, value, saved[value]) : offered;
  const label = field.required ? `${t(field.label)} *` : field.label;
  if (field.type === 'ref') return <SelectField name={name} label={label} options={options} />;
  if (field.type === 'enum') return <SelectField name={name} label={label} options={field.options!.map((o) => ({ value: o, label: words(o) }))} />;
  if (field.type === 'textarea') return <TextAreaField name={name} label={label} />;
  if (field.type === 'file') return <FileField name={name} label={label} />;
  const type = field.type === 'date' ? 'date' : field.type === 'time' ? 'time' : 'text';
  const inputMode = field.type === 'decimal' ? 'decimal' : field.type === 'integer' ? 'numeric' : undefined;
  return <TextField name={name} label={label} type={type} inputMode={inputMode} autoComplete="off" />;
}

function RowsField({ field }: { field: FieldDef }) {
  const { fields, append, remove } = useFieldArray({ name: field.name });
  const { formState } = useFormContext();
  const error = formState.errors[field.name]?.message as string | undefined;
  return (
    <fieldset className="col-span-full min-w-0 space-y-3 rounded-xl border bg-muted/30 p-4">
      <legend className="float-left mb-3 w-full text-sm font-semibold">{t(field.label)} *</legend>
      {fields.map((row, index) => (
        <div key={row.id} className="clear-both grid grid-cols-1 gap-3 rounded-lg border bg-card p-3 shadow-card sm:grid-cols-3">
          {field.columns!.map((column) => (
            <Field key={column.name} field={column} name={`${field.name}.${index}.${column.name}`} />
          ))}
          <Button type="button" variant="outline" size="sm" className="self-end" onClick={() => remove(index)}>
            <Trash2 />{' '}{t('Remove row')}
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="clear-both border-dashed" onClick={() => append(toForm(field.columns!, { seq: (fields.length + 1) * 10 }))}>
        <Plus />{' '}{t('Add row')}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {t(error)}
        </p>
      )}
    </fieldset>
  );
}

export function MasterForm({ def, record, onSaved }: { def: MasterDef; record?: MasterRecord; onSaved: () => void }) {
  const form = useForm<Values>({ resolver: zodResolver(schemaFor(def.fields) as never) as never, defaultValues: toForm(def.fields, record?.values) });
  const [send] = api.useSendMutation();
  const [saving, setSaving] = useState(false);

  const submit = form.handleSubmit(async (values) => {
    setSaving(true);
    try {
      const url = `/masters/${def.kind}${record ? `/${record.id}` : ''}`;
      const saved = (await send({ url, method: record ? 'PUT' : 'POST', body: { values, version: record?.version } }).unwrap()) as MasterRecord;
      toast.success(t([saved.approvalStatus, saved.revisionState].includes('PENDING') ? 'Sent for approval' : 'Saved'));
      onSaved();
    } catch (error) {
      applyFieldErrors(error, form.setError as never, def.fields.map((f) => f.name));
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  });

  return (
    <FormProvider {...form}>
      <form className="mt-5 grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2" noValidate onSubmit={submit}>
        <SavedLabels.Provider value={record?.refLabels ?? {}}>
          {def.fields.map((field) => (field.type === 'rows' ? <RowsField key={field.name} field={field} /> : <Field key={field.name} field={field} name={field.name} />))}
        </SavedLabels.Provider>
        <div className="col-span-full flex justify-end border-t pt-4">
          <Button type="submit" className="min-w-28" loading={saving}>
            {t('Save')}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
