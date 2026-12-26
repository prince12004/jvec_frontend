import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { createContext, useContext, useEffect, useState } from 'react';
import { FormProvider, useFieldArray, useForm, useFormContext, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { applyFieldErrors, errorMessage } from '@/api/errors';
import { CheckField, SelectField, TextAreaField, TextField } from '@/components/shared/FormFields';
import { Button } from '@/components/ui/button';
import { words, withCurrent } from '@/features/masters/display';
import type { Values } from '@/features/masters/types';
import { lookupLabel } from './display';
import type { FieldDef, OperationDef, OperationRecord } from './types';

// The browser checks only that required fields are filled; the server owns the rules.
const schemaFor = (fields: FieldDef[]): z.ZodType =>
  z.looseObject(
    Object.fromEntries(
      fields
        .filter((f) => f.required && f.type !== 'boolean')
        .map((f) => [f.name, f.type === 'rows' ? z.array(schemaFor(f.columns!)).min(1, 'Add at least one row') : z.string('Required').trim().min(1, 'Required')]),
    ),
  );

/** The plant works in India time, whatever the device is set to. */
const plantTime = (iso: string) => new Date(new Date(iso).getTime() + 19_800_000).toISOString().slice(0, 16);

const toForm = (fields: FieldDef[], values: Values | undefined): Values =>
  Object.fromEntries(
    fields.map((f) => {
      const value = values?.[f.name];
      if (f.type === 'rows') return [f.name, ((value as Values[] | undefined) ?? []).map((row) => toForm(f.columns!, row))];
      if (f.type === 'boolean') return [f.name, Boolean(value)];
      if (f.type === 'datetime' && value) return [f.name, plantTime(value as string)];
      return [f.name, value === null || value === undefined ? '' : String(value)];
    }),
  );

/** A new document opens with one empty row in each list, ready to type in. */
const withFirstRows = (fields: FieldDef[], values: Values): Values => {
  for (const f of fields) if (f.type === 'rows' && !(values[f.name] as Values[]).length) values[f.name] = [toForm(f.columns!, {})];
  return values;
};

/** A row nobody typed in is not sent. */
const withoutBlankRows = (fields: FieldDef[], values: Values): Values => ({
  ...values,
  ...Object.fromEntries(fields.filter((f) => f.type === 'rows').map((f) => [f.name, (values[f.name] as Values[]).filter((row) => Object.values(row).some((v) => v !== '' && v !== false))])),
});

/** Whether a box is shown for what has been entered so far. */
const isShown = (field: FieldDef, values: Values) =>
  !field.showWhen || field.showWhen.some((group) => group.every((c) => c.in.includes(String(values[c.field] ?? ''))));

const hasValue = (field: FieldDef, value: unknown) =>
  field.type === 'rows' ? (value as Values[] | undefined)?.some((row) => Object.values(row).some((v) => v !== '' && v !== false)) : field.type === 'boolean' ? value === true : value !== '' && value !== null && value !== undefined;

const Editing = createContext<{ kind: string; record?: OperationRecord }>({ kind: '' });

function RefSelect({ field, name, label }: { field: FieldDef; name: string; label: string }) {
  const { data } = api.useGetQuery({ url: `/masters/${field.ref}/options` });
  const { record } = useContext(Editing);
  const { setValue } = useFormContext();
  const value = useWatch({ name }) as string;
  const chosenBy = useWatch({ name: field.groupsWhen?.field ?? '__none' }) as string | undefined;
  const groups = (field.groupsWhen && chosenBy ? field.groupsWhen.map[chosenBy] : undefined) ?? field.groups;
  const offered = ((data?.data ?? []) as { id: string; label: string; group?: string }[])
    .filter((o) => !groups || !o.group || groups.includes(o.group))
    .map((o) => ({ value: o.id, label: o.label }));
  // A choice made for the other kind is dropped, so the box never holds what it does not offer.
  const stale = Boolean(field.groupsWhen && chosenBy && data && value && !offered.some((o) => o.value === value));
  useEffect(() => {
    if (stale) setValue(name, '');
  }, [stale, name, setValue]);
  return <SelectField name={name} label={label} options={withCurrent(offered, value, record?.refLabels[value])} />;
}

function LookupSelect({ field, name, label }: { field: FieldDef; name: string; label: string }) {
  const { kind, record } = useContext(Editing);
  const context = (useWatch({ name: field.dependsOn ?? '__none' }) as string | undefined) ?? '';
  const value = useWatch({ name }) as string;
  const { data } = api.useGetQuery({ url: `/${kind}/lookups/${field.lookup}`, params: { context } }, { skip: Boolean(field.dependsOn) && !context });
  const options = (data?.data ?? []) as { value: string; label: string; hint?: string }[];
  const saved = record && [record.data, ...((record.data.lines as Values[] | undefined) ?? [])].find((v) => v[field.name] === value);
  const hint = field.dependsOn && !context ? t('Choose the field above first') : options.find((o) => o.value === value)?.hint;
  return <SelectField name={name} label={label} hint={hint} options={withCurrent(options, value, saved ? lookupLabel(field, saved) : null)} />;
}

function Field({ field, name }: { field: FieldDef; name: string }) {
  const label = field.required ? `${t(field.label)} *` : field.label;
  if (field.type === 'ref') return <RefSelect field={field} name={name} label={label} />;
  if (field.type === 'lookup') return <LookupSelect field={field} name={name} label={label} />;
  if (field.type === 'enum') return <SelectField name={name} label={label} options={field.options!.map((o) => ({ value: o, label: words(o) }))} />;
  if (field.type === 'textarea') return <TextAreaField name={name} label={label} />;
  if (field.type === 'boolean') return <CheckField name={name} label={field.label} />;
  const type = field.type === 'date' ? 'date' : field.type === 'datetime' ? 'datetime-local' : field.type === 'time' ? 'time' : 'text';
  const inputMode = field.type === 'qty' ? 'decimal' : field.type === 'integer' ? 'numeric' : undefined;
  return <TextField name={name} label={label} type={type} inputMode={inputMode} autoComplete="off" />;
}

function RowsField({ field }: { field: FieldDef }) {
  const { fields, append, remove } = useFieldArray({ name: field.name });
  const { formState } = useFormContext();
  const error = formState.errors[field.name]?.message as string | undefined;
  // The next row opens only when the last one is filled: its required boxes, or any box if none is required.
  const last = (useWatch({ name: field.name }) as Values[] | undefined)?.at(-1);
  const filled = (name: string) => Boolean(String(last?.[name] ?? '').trim());
  const needed = field.columns!.filter((c) => c.required && c.type !== 'boolean');
  const incomplete = Boolean(last) && !(needed.length ? needed.every((c) => filled(c.name)) : field.columns!.some((c) => c.type !== 'boolean' && filled(c.name)));
  return (
    <fieldset className="col-span-full min-w-0 space-y-3 rounded-xl border bg-muted/30 p-4">
      <legend className="float-left mb-3 w-full text-sm font-semibold">{field.required ? `${t(field.label)} *` : t(field.label)}</legend>
      {fields.map((row, index) => (
        <div key={row.id} role="group" aria-label={t('{name} row {number}', { name: t(field.label), number: index + 1 })} className="clear-both grid grid-cols-1 gap-3 rounded-lg border bg-card p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
          {field.columns!.map((column) => (
            <Field key={column.name} field={column} name={`${field.name}.${index}.${column.name}`} />
          ))}
          <Button type="button" variant="outline" size="sm" className="self-end justify-self-start text-destructive hover:border-destructive/40 hover:bg-destructive/5" onClick={() => remove(index)}>
            <Trash2 />{' '}{t('Remove row')}
          </Button>
        </div>
      ))}
      <div className="clear-both flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="sm" className="border-dashed" disabled={incomplete} onClick={() => append(toForm(field.columns!, {}))}>
          <Plus />{' '}{t('Add row')}
        </Button>
        {incomplete && <p className="text-xs text-muted-foreground">{t('Fill the row above to add another.')}</p>}
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {t(error)}
        </p>
      )}
    </fieldset>
  );
}

/** The boxes that fit what has been entered; the ones that no longer fit are emptied. */
function Fields({ def }: { def: OperationDef }) {
  const values = useWatch() as Values;
  const { setValue } = useFormContext();
  const hidden = def.fields.filter((f) => !isShown(f, values));
  const leftover = hidden.filter((f) => hasValue(f, values[f.name]));
  useEffect(() => {
    for (const f of leftover) setValue(f.name, f.type === 'rows' ? [] : f.type === 'boolean' ? false : '');
  }, [leftover.map((f) => f.name).join(','), setValue]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {def.fields
        .filter((f) => isShown(f, values))
        .map((field) => (field.type === 'rows' ? <RowsField key={field.name} field={field} /> : <Field key={field.name} field={field} name={field.name} />))}
    </>
  );
}

interface Props {
  def: OperationDef;
  record?: OperationRecord;
  /** Values filled in for a new document, such as those read from a bill. */
  initial?: Values;
  /** Boxes the user is asked to look at before saving. */
  flagged?: { field: string; problem: string }[];
  onSaved: (saved: OperationRecord) => void | Promise<void>;
}

export function RecordForm({ def, record, initial, flagged, onSaved }: Props) {
  // Fixed when the form opens. A saved document keeps its own times.
  const [defaults] = useState(() => {
    const opened = new Date().toISOString();
    const stamps = record ? [] : def.fields.filter((f) => f.now).map((f) => [f.name, opened]);
    if (record) return toForm(def.fields, record.data);
    return withFirstRows(def.fields, toForm(def.fields, { ...Object.fromEntries(stamps), ...initial }));
  });
  const form = useForm<Values>({ resolver: zodResolver(schemaFor(def.fields) as never) as never, defaultValues: defaults });
  const [send] = api.useSendMutation();
  const [saving, setSaving] = useState(false);
  const { setError } = form;
  useEffect(() => {
    flagged?.forEach((f) => setError(f.field, { type: 'review', message: f.problem }));
  }, [flagged, setError]);

  const submit = form.handleSubmit(async (values) => {
    setSaving(true);
    try {
      const url = `/${def.kind}${record ? `/${record.id}` : ''}`;
      const saved = (await send({ url, method: record ? 'PUT' : 'POST', body: { values: withoutBlankRows(def.fields, values), version: record?.version } }).unwrap()) as OperationRecord;
      toast.success(t('{number} saved', { number: saved.number }));
      await onSaved(saved);
    } catch (error) {
      applyFieldErrors(error, form.setError as never, def.fields.map((f) => f.name));
      // Errors inside rows are not tied to a box, so say where they are.
      const rows = ((error as { data?: { errors?: { field: string; message: string }[] } }).data?.errors ?? []).filter((e) => e.field.includes('.'));
      const where = rows.map((e) => {
        const [list, index, name] = e.field.split('.');
        const column = def.fields.find((f) => f.name === list)?.columns?.find((c) => c.name === name);
        return t('Row {number}, {column}: {problem}', { number: Number(index) + 1, column: t(column?.label ?? name), problem: t(e.message) });
      });
      toast.error(where.length ? where.join('. ') : errorMessage(error));
    } finally {
      setSaving(false);
    }
  });

  return (
    <FormProvider {...form}>
      <Editing.Provider value={{ kind: def.kind, record }}>
        <form noValidate onSubmit={submit}>
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Fields def={def} />
          </div>
          {/* On the left: messages appear at the bottom right and must not cover it. */}
          <div className="mt-6 flex border-t pt-5">
            <Button type="submit" className="min-w-32" loading={saving}>
              {t('Save')}
            </Button>
          </div>
        </form>
      </Editing.Provider>
    </FormProvider>
  );
}
