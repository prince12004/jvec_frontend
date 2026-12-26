import { t } from '@/i18n';
import * as Label from '@radix-ui/react-label';
import { useEffect, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { Input, Select, Textarea } from '@/components/ui/input';
import type { PickerMode } from './date-text';
import { DatePicker } from './DatePicker';

// Use inside <FormProvider>. Errors from Zod and from the API both show here.
function useFieldError(name: string) {
  const { getFieldState, formState } = useFormContext();
  return getFieldState(name, formState).error?.message;
}

/** "Enter <field name>", without the required-field star. A field may give its own instead. */
const hintFor = (label: string) => t('Enter {name}', { name: t(label).replace(/\s*\*$/, '') });

function Wrapper({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label.Root htmlFor={id} className="field-label">
        {t(label)}
      </Label.Root>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
          {t(error)}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{t(hint)}</p>
      )}
    </div>
  );
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; hint?: string };

const PICKERS: Record<string, PickerMode> = { date: 'date', time: 'time', 'datetime-local': 'datetime' };

function DateField({ name, label, hint, mode, disabled }: { name: string; label: string; hint?: string; mode: PickerMode; disabled?: boolean }) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const error = fieldState.error?.message;
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <DatePicker mode={mode} id={id} name={name} ref={field.ref} disabled={disabled} value={(field.value as string) ?? ''} onChange={field.onChange} onBlur={field.onBlur} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
    </Wrapper>
  );
}

export function TextField(props: TextFieldProps) {
  const mode = PICKERS[props.type ?? ''];
  // The type of a field never changes, so each branch keeps its own hooks.
  return mode ? <DateField name={props.name} label={props.label} hint={props.hint} disabled={props.disabled} mode={mode} /> : <PlainField {...props} />;
}

function PlainField({ name, label, hint, ...props }: TextFieldProps) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <Input id={id} placeholder={hintFor(label)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...register(name)} {...props} />
    </Wrapper>
  );
}

export function CheckboxGroupField({ name, label, options }: { name: string; label: string; options: { value: string; label: string }[] }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <fieldset className="space-y-2">
      <legend className="field-label mb-2">{t(label)}</legend>
      {options.map((o) => (
        <label key={o.value} className="flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 transition-colors hover:bg-muted/60 has-[:checked]:border-primary/40 has-[:checked]:bg-accent/60">
          <input type="checkbox" value={o.value} {...register(name)} />
          {t(o.label)}
        </label>
      ))}
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {t(error)}
        </p>
      )}
    </fieldset>
  );
}

export function SelectField({ name, label, hint, options, placeholder = 'Select…', disabled }: { name: string; label: string; hint?: string; options: { value: string; label: string }[]; placeholder?: string; disabled?: boolean }) {
  const { register, watch, setValue } = useFormContext();
  const error = useFieldError(name);
  const id = useId();
  const value = watch(name) as string | undefined;
  // Options can arrive after the form value; re-apply it so the choice shows.
  useEffect(() => {
    if (value) setValue(name, value);
  }, [options.length, name, setValue, value]);
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <Select id={id} aria-invalid={!!error} disabled={disabled} {...register(name)}>
        <option value="">{t(placeholder)}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.label)}
          </option>
        ))}
      </Select>
    </Wrapper>
  );
}

export function TextAreaField({ name, label }: { name: string; label: string }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error}>
      <Textarea id={id} rows={3} placeholder={hintFor(label)} aria-invalid={!!error} {...register(name)} />
    </Wrapper>
  );
}

export function CheckField({ name, label }: { name: string; label: string }) {
  const { register } = useFormContext();
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-[13px] font-medium transition-colors hover:bg-muted/60 has-[:checked]:border-primary/40 has-[:checked]:bg-accent/60">
      <input type="checkbox" className="mt-0.5" {...register(name)} />
      {t(label)}
    </label>
  );
}
