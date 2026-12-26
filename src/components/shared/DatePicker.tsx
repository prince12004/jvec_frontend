import * as Popover from '@radix-ui/react-popover';
import { CalendarDays, Clock } from 'lucide-react';
import { useRef, useState, type InputHTMLAttributes, type Ref } from 'react';
import { DayPicker } from 'react-day-picker';
import { enIN, hi } from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import { Button } from '@/components/ui/button';
import { getLanguage, t } from '@/i18n';
import { cn } from '@/lib/utils';
import { hourOf, parseText, plantNow, showText, type PickerMode } from './date-text';

const HINT: Record<PickerMode, string> = { date: 'dd/mm/yyyy', time: 'hh:mm AM', datetime: 'dd/mm/yyyy hh:mm AM' };
const WRONG: Record<PickerMode, string> = {
  date: 'Enter a real date as dd/mm/yyyy',
  time: 'Enter a time as hh:mm AM or PM',
  datetime: 'Enter the date as dd/mm/yyyy, then the time',
};
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

const two = (n: number) => String(n).padStart(2, '0');
const toDay = (value: string) => new Date(+value.slice(0, 4), +value.slice(5, 7) - 1, +value.slice(8, 10));
const fromDay = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

function TimeColumn({ label, items, chosen, show, onPick }: { label: string; items: (number | string)[]; chosen?: number | string; show?: (item: number | string) => string; onPick: (item: number | string) => void }) {
  return (
    <div className="flex min-w-14 flex-col">
      <p className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <ul role="listbox" aria-label={label} className="h-28 space-y-0.5 sm:h-56 overflow-y-auto px-0.5 [scrollbar-width:thin]">
        {items.map((item) => (
          <li key={item}>
            <button
              type="button"
              role="option"
              aria-selected={item === chosen}
              // Bring the chosen entry into view when the list opens.
              ref={item === chosen ? (node) => node?.scrollIntoView?.({ block: 'nearest' }) : undefined}
              onClick={() => onPick(item)}
              className={cn('w-full rounded-md px-2 py-1.5 text-center text-[13px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', item === chosen ? 'bg-primary text-primary-foreground' : 'hover:bg-accent')}
            >
              {show ? show(item) : item}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  mode: PickerMode;
  /** Lets the form focus the box when it is the first one in error. */
  ref?: Ref<HTMLInputElement>;
  value: string;
  onChange: (value: string) => void;
};

/** Type the value, or choose it from the calendar and clock. */
export function DatePicker({ mode, value, onChange, className, id, disabled, onBlur, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  // While someone types, their text is kept; otherwise the saved value is shown.
  const text = draft !== null && (parseText(mode, draft) ?? '') === value ? draft : showText(mode, value);

  const choose = (next: string) => {
    setDraft(null);
    setWrong(false);
    onChange(next);
  };

  const date = mode === 'time' ? '' : value.slice(0, 10);
  const time = mode === 'date' ? '' : mode === 'time' ? value : value.slice(11);
  const chooseDay = (next: string) => {
    choose(mode === 'date' ? next : `${next}T${time || plantNow().slice(11)}`);
    if (mode === 'date') setOpen(false);
  };
  const chooseTime = (part: 'hour' | 'minute' | 'half', pick: number | string) => {
    const base = time || '09:00';
    let hour = hourOf(base);
    let minute = +base.slice(3, 5);
    let half = +base.slice(0, 2) < 12 ? 'AM' : 'PM';
    if (part === 'hour') hour = pick as number;
    if (part === 'minute') minute = pick as number;
    if (part === 'half') half = pick as string;
    const next = `${two((hour % 12) + (half === 'PM' ? 12 : 0))}:${two(minute)}`;
    choose(mode === 'time' ? next : `${date || plantNow().slice(0, 10)}T${next}`);
  };

  const Icon = mode === 'time' ? Clock : CalendarDays;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <div ref={anchor} className="relative">
          <input
            {...props}
            id={id}
            type="text"
            inputMode={mode === 'date' ? 'numeric' : undefined}
            autoComplete="off"
            disabled={disabled}
            placeholder={HINT[mode]}
            aria-invalid={wrong || props['aria-invalid']}
            className={cn('field h-10 pr-11 tabular-nums', className)}
            value={text}
            onClick={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' && e.altKey) setOpen(true);
              if (e.key === 'Tab') setOpen(false);
            }}
            onChange={(e) => {
              setDraft(e.target.value);
              setWrong(false);
              onChange(parseText(mode, e.target.value) ?? '');
            }}
            onBlur={(e) => {
              setWrong(!!draft?.trim() && !parseText(mode, draft));
              onBlur?.(e);
            }}
          />
          <Popover.Trigger asChild>
            <button
              type="button"
              disabled={disabled}
              className="absolute right-1 top-1 grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
              aria-label={mode === 'time' ? t('Open clock') : t('Open calendar')}
            >
              <Icon className="size-4" aria-hidden />
            </button>
          </Popover.Trigger>
        </div>
      </Popover.Anchor>
      {wrong && (
        <p role="alert" className="mt-1 text-xs font-medium normal-case tracking-normal text-destructive">
          {t(WRONG[mode])}
        </p>
      )}
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={8}
          // Focus stays in the box, so typing carries on.
          onOpenAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => anchor.current?.contains(e.target as Node) && e.preventDefault()}
          className="date-sheet z-[60] max-h-[var(--radix-popover-content-available-height)] max-w-[calc(100vw-1rem)] animate-rise overflow-auto rounded-xl border bg-card p-3 text-sm font-normal normal-case tracking-normal text-foreground shadow-raised"
        >
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
            {mode !== 'time' && (
              <DayPicker
                mode="single"
                locale={getLanguage() === 'hi' ? hi : enIN}
                captionLayout="dropdown"
                startMonth={new Date(2000, 0)}
                endMonth={new Date(+plantNow().slice(0, 4) + 10, 11)}
                defaultMonth={toDay(date || plantNow())}
                today={toDay(plantNow())}
                selected={date ? toDay(date) : undefined}
                onSelect={(picked) => picked && chooseDay(fromDay(picked))}
                showOutsideDays
                fixedWeeks
              />
            )}
            {mode !== 'date' && (
              <div className={cn('flex justify-center gap-1', mode === 'datetime' && 'self-stretch border-t pt-3 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0')}>
                <TimeColumn label={t('Hour')} items={HOURS} chosen={time ? hourOf(time) : undefined} show={(h) => two(h as number)} onPick={(h) => chooseTime('hour', h)} />
                <TimeColumn label={t('Minute')} items={MINUTES} chosen={time ? +time.slice(3, 5) : undefined} show={(m) => two(m as number)} onPick={(m) => chooseTime('minute', m)} />
                <TimeColumn label="AM / PM" items={['AM', 'PM']} chosen={time ? (+time.slice(0, 2) < 12 ? 'AM' : 'PM') : undefined} onPick={(h) => chooseTime('half', h)} />
              </div>
            )}
          </div>
          <div className="sticky -bottom-3 -mx-3 -mb-3 mt-3 flex items-center justify-between gap-2 border-t bg-card px-3 py-3">
            <Button variant="ghost" size="sm" onClick={() => choose('')}>
              {t('Clear')}
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => choose(mode === 'date' ? plantNow().slice(0, 10) : mode === 'time' ? plantNow().slice(11) : plantNow())}>
                {mode === 'date' ? t('Today') : t('Now')}
              </Button>
              <Button size="sm" onClick={() => setOpen(false)}>
                {t('Done')}
              </Button>
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
