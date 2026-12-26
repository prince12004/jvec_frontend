import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { DataTable } from '@/components/shared/DataTable';
import { CheckField, SelectField, TextField } from '@/components/shared/FormFields';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { useTabs } from '@/components/shared/Tabs';
import { useAction } from '@/components/shared/useAction';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { usePermission } from '@/features/auth/guards';

type Data = Record<string, unknown>;

/** Loads one object and shows a form for it once it has arrived. */
function Loaded({ url, children }: { url: string; children: (data: Data) => React.ReactNode }) {
  const { data, error, refetch } = api.useGetQuery({ url });
  if (error) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  if (!data) return <LoadingState />;
  return <>{children(data.data as Data)}</>;
}

const organizationSchema = z.object({
  name: z.string().trim().min(2, 'Enter the name'),
  address: z.string(),
  gstin: z.string().max(15, 'At most 15 characters'),
  phone: z.string(),
  email: z.string(),
  timezone: z.string().min(1, 'Required'),
});

function OrganizationForm({ data }: { data: Data }) {
  const canConfigure = usePermission('organization.configure');
  const [run, busy] = useAction();
  const keys = Object.keys(organizationSchema.shape) as (keyof z.infer<typeof organizationSchema>)[];
  const form = useForm({ resolver: zodResolver(organizationSchema), defaultValues: Object.fromEntries(keys.map((k) => [k, String(data[k] ?? '')])) as z.infer<typeof organizationSchema> });
  const submit = form.handleSubmit((body) => run({ url: '/admin/organization', method: 'PUT', body }, 'Organization saved').catch(() => {}));
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={submit}>
        <fieldset disabled={!canConfigure} className="grid grid-cols-1 items-start gap-x-5 gap-y-3.5 sm:grid-cols-2">
          <TextField name="name" label={t('Organization name')} />
          <TextField name="gstin" label={t('GSTIN')} />
          <TextField name="address" label={t('Address')} />
          <TextField name="phone" label={t('Phone')} />
          <TextField name="email" label={t('Email')} />
          <TextField name="timezone" label={t('Time zone')} />
        </fieldset>
        {canConfigure && (
          <Button type="submit" className="mt-6" loading={busy}>
            {t('Save organization')}
          </Button>
        )}
      </form>
    </FormProvider>
  );
}

const whole = (min: number, max: number) => z.coerce.number().int().min(min, `At least ${min}`).max(max, `At most ${max}`);
const settingsSchema = z.object({
  passwordMinLength: whole(12, 64),
  sessionDays: whole(1, 30),
  maxLoginAttempts: whole(3, 20),
  backupKeep: whole(1, 90),
  allowSelfApproval: z.boolean(),
  multipleItemsPerChallan: z.boolean(),
  requireGatePhoto: z.boolean(),
  allowIssueAboveRequest: z.boolean(),
  blockApprovalPendingThirdParty: z.boolean(),
  enableJobCards: z.boolean(),
  limitProductionByRmPerPart: z.boolean(),
  vibroGrossRule: z.enum(['UNDECIDED', 'SEPARATE', 'TOTAL']),
  multipleItemsPerEdChallan: z.boolean(),
  allowNonEdPacking: z.boolean(),
  damageDeductsUnpacked: z.boolean(),
  multipleBatchesPerPacking: z.boolean(),
  requireOrderReference: z.boolean(),
  enableCustomerReturns: z.boolean(),
  emailAlerts: z.boolean(),
  enableOpeningStock: z.boolean(),
  authorisedStockRules: z.array(z.string()),
});

// Each rule rests on a calculation the client has not defined (see the decision register).
const STOCK_RULES = [
  ['wip-consumption', 'Verify production and receive WIP transfers (how one operation consumes the previous one: DEC-09-02)'],
  ['vibro-rejection', 'Receive Vibro checks and approve dispositions (how rejections reconcile: DEC-13B-01, 13B-02)'],
  ['ed-rework', 'Send and receive ED rework (effect on the vendor balance: DEC-16-02, 17-01 to 17-03)'],
];

function SecurityForm({ data }: { data: Data }) {
  const canConfigure = usePermission('settings.configure');
  const [run, busy] = useAction();
  const form = useForm({ resolver: zodResolver(settingsSchema), defaultValues: data as z.input<typeof settingsSchema> });
  const submit = form.handleSubmit((body) => run({ url: '/admin/settings', method: 'PUT', body }, 'Settings saved').catch(() => {}));
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={submit}>
        <fieldset disabled={!canConfigure} className="grid grid-cols-1 items-start gap-x-5 gap-y-3.5 sm:grid-cols-2">
          <TextField name="passwordMinLength" label={t('Minimum password length')} type="number" />
          <TextField name="sessionDays" label={t('Sign-in lasts (days)')} type="number" />
          <TextField name="maxLoginAttempts" label={t('Failed sign-ins before lock')} type="number" />
          <TextField name="backupKeep" label={t('Backups to keep')} type="number" />
          <CheckField name="allowSelfApproval" label={t('A person may approve their own request')} />
          <p className="col-span-full mt-4 border-b pb-2 text-sm font-semibold">{t('Gate and raw material (proposals until the client confirms)')}</p>
          <CheckField name="multipleItemsPerChallan" label={t('One challan may list several items')} />
          <CheckField name="requireGatePhoto" label={t('A gate entry needs a photo before it is submitted')} />
          <CheckField name="blockApprovalPendingThirdParty" label={t('No approval while the third-party report is pending')} />
          <CheckField name="allowIssueAboveRequest" label={t('The store may issue more than was requested')} />
          <p className="col-span-full mt-4 border-b pb-2 text-sm font-semibold">{t('Production (proposals until the client confirms)')}</p>
          <CheckField name="limitProductionByRmPerPart" label={t('Limit the first operation to what the issued material makes (route quantity per part)')} />
          <CheckField name="enableJobCards" label={t('Use job cards (point 08: the client marked it “hold it”)')} />
          <p className="col-span-full mt-4 border-b pb-2 text-sm font-semibold">{t('Vibro and ED (proposals until the client confirms)')}</p>
          <SelectField
            name="vibroGrossRule"
            label={t('Meaning of “gross rejection”')}
            options={[
              { value: 'UNDECIDED', label: 'Not decided: record the counts only' },
              { value: 'SEPARATE', label: 'A separate category: dent + paint + gross = not OK' },
              { value: 'TOTAL', label: 'The total rejection, including dent and paint' },
            ]}
          />
          <CheckField name="multipleItemsPerEdChallan" label={t('One ED challan may carry several batches and parts')} />
          <p className="col-span-full mt-4 border-b pb-2 text-sm font-semibold">{t('Stock rules not yet confirmed (tick only if you, as project owner, allow the current provisional calculation)')}</p>
          {STOCK_RULES.map(([value, label]) => (
            <label key={value} className="col-span-full flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-[13px] font-medium has-[:checked]:border-primary/40 has-[:checked]:bg-accent/60">
              <input type="checkbox" className="mt-0.5" value={value} {...form.register('authorisedStockRules')} />
              {t(label)}
            </label>
          ))}
          <p className="col-span-full mt-4 border-b pb-2 text-sm font-semibold">{t('Packing and dispatch (switch on only what the client has approved)')}</p>
          <CheckField name="allowNonEdPacking" label={t('Parts may go to packing without ED coating')} />
          <CheckField name="damageDeductsUnpacked" label={t('Damage found in packing reduces unpacked stock (otherwise it is only recorded)')} />
          <CheckField name="multipleBatchesPerPacking" label={t('One packing entry may carry several batches')} />
          <CheckField name="requireOrderReference" label={t('A dispatch must name the customer order')} />
          <CheckField name="enableCustomerReturns" label={t('Accept customer returns (return policy confirmed)')} />
          <CheckField name="emailAlerts" label={t('Also send alerts by email (the server needs mail settings)')} />
          <CheckField name="enableOpeningStock" label={t('Open the go-live stock loading screen (switch off after loading)')} />
        </fieldset>
        {canConfigure && (
          <Button type="submit" className="mt-6" loading={busy}>
            {t('Save settings')}
          </Button>
        )}
      </form>
    </FormProvider>
  );
}

interface Rule {
  docType: string;
  prefix: string;
  padding: number;
  reset: string;
  example: string;
}

function NumberingRow({ rule }: { rule: Rule }) {
  const canConfigure = usePermission('numbering.configure');
  const [draft, setDraft] = useState(rule);
  const [run, busy] = useAction();
  const changed = draft.prefix !== rule.prefix || draft.padding !== rule.padding || draft.reset !== rule.reset;
  const save = () => run({ url: `/admin/numbering/${rule.docType}`, method: 'PUT', body: { prefix: draft.prefix, padding: draft.padding, reset: draft.reset } }, 'Numbering saved').catch(() => {});
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input className="h-9 w-28" placeholder={t('Prefix')} aria-label={t('{name} prefix', { name: t(rule.docType) })} disabled={!canConfigure} value={draft.prefix} onChange={(e) => setDraft({ ...draft, prefix: e.target.value })} />
      <Input className="h-9 w-20" placeholder={t('Digits')} type="number" min={3} max={8} aria-label={t('{name} digits', { name: t(rule.docType) })} disabled={!canConfigure} value={draft.padding} onChange={(e) => setDraft({ ...draft, padding: Number(e.target.value) })} />
      <Select wrapperClassName="w-48" className="h-9" aria-label={t('{name} restart', { name: t(rule.docType) })} disabled={!canConfigure} value={draft.reset} onChange={(e) => setDraft({ ...draft, reset: e.target.value })}>
        <option value="financialYear">{t('Each financial year')}</option>
        <option value="calendarYear">{t('Each calendar year')}</option>
        <option value="never">{t('Never restart')}</option>
      </Select>
      {changed && (
        <Button size="sm" loading={busy} onClick={save}>
          {t('Save')}
        </Button>
      )}
    </div>
  );
}

function Numbering() {
  const { data, error, isLoading, refetch } = api.useGetQuery({ url: '/admin/numbering' });
  return (
    <DataTable
      noDetails
      caption={t('Document numbering')}
      rows={data?.data as Rule[] | undefined}
      rowKey={(r) => r.docType}
      loading={isLoading}
      error={error ? errorMessage(error) : undefined}
      onRetry={refetch}
      columns={[
        { key: 'docType', header: 'Document', cell: (r) => t(r.docType.replace(/-/g, ' ')) },
        { key: 'format', header: 'Prefix, digits, restart', cell: (r) => <NumberingRow key={r.example} rule={r} /> },
        { key: 'example', header: 'Looks like', cell: (r) => <code className="whitespace-nowrap rounded-md bg-muted px-2 py-1 text-xs font-semibold">{r.example}</code> },
      ]}
    />
  );
}

export function SettingsPage() {
  const { active, bar } = useTabs([
    { id: 'organization', label: 'Organization' },
    { id: 'security', label: 'Security and system' },
    { id: 'numbering', label: 'Document numbering' },
  ]);
  return (
    <>
      <PageHeader title={t('Settings')} description={t('Organization, security and document numbers. Number formats are proposals until confirmed.')} />
      {bar}
      <Card>
        {active === 'numbering' ? (
          <Numbering />
        ) : (
          <CardContent className="p-6">
            {active === 'organization' ? (
              <Loaded url="/admin/organization">{(data) => <OrganizationForm data={data} />}</Loaded>
            ) : (
              <Loaded url="/admin/settings">{(data) => <SecurityForm data={data} />}</Loaded>
            )}
          </CardContent>
        )}
      </Card>
    </>
  );
}
