import { CalendarDate, createCalendar, getWeeksInMonth, isToday, getLocalTimeZone, parseDate } from '@internationalized/date';
import { useMemo, useRef, type ReactNode } from 'react';
import { I18nProvider, useLocale } from 'react-aria/I18nProvider';
import { mergeProps } from 'react-aria/mergeProps';
import { useButton } from 'react-aria/useButton';
import { useCalendar, useCalendarCell, useCalendarGrid } from 'react-aria/useCalendar';
import { useDateField, useDateSegment } from 'react-aria/useDateField';
import { useDatePicker } from 'react-aria/useDatePicker';
import { useDialog } from 'react-aria/useDialog';
import { useFocusRing } from 'react-aria/useFocusRing';
import type { AriaButtonProps } from 'react-aria/useButton';
import type { AriaDialogProps } from 'react-aria/useDialog';
import { useCalendarState, type CalendarProps, type CalendarState } from 'react-stately/useCalendarState';
import { useDateFieldState, type DateFieldState, type DateSegment } from 'react-stately/useDateFieldState';
import { useDatePickerState, type DateValue } from 'react-stately/useDatePickerState';
import { cx } from './cx.js';
import { Icon, type IconName } from './icons.js';
import { PopoverSurface } from './popover.js';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses a strict `YYYY-MM-DD` string into a CalendarDate, or null when it is malformed or not a real day. */
function parseIso(value: string | null | undefined): CalendarDate | null {
  if (!value) return null;
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > 12 || day < 1) return null;
  try {
    const date = parseDate(value);
    // parseDate constrains out-of-range days; reject instead of silently moving the day.
    return date.year === year && date.month === month && date.day === day ? date : null;
  } catch {
    return null;
  }
}

/**
 * Returns the local calendar day of a Date as `YYYY-MM-DD`. Reads local year, month and day,
 * never `toISOString()`, so late-evening times do not move to the next or previous UTC day.
 * Returns null for an invalid Date.
 */
export function toIsoDate(date: Date): string | null {
  if (Number.isNaN(date.getTime())) return null;
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate()).toString();
}

/**
 * Returns a Date at local midnight for a `YYYY-MM-DD` string, or null when the string is empty,
 * malformed or names a day that does not exist (such as 2023-02-29).
 */
export function fromIsoDate(value: string): Date | null {
  const date = parseIso(value);
  if (!date) return null;
  const local = new Date(date.year, date.month - 1, date.day);
  // Years 0–99 would otherwise map to 1900–1999.
  local.setFullYear(date.year);
  return local;
}

export interface DatePickerProps {
  /** Visible label naming the date group, each segment and the calendar dialog. */
  label: string;
  /** Controlled value: an ISO 8601 calendar date (`YYYY-MM-DD`), or null for empty. */
  value?: string | null;
  /** Initial value when uncontrolled (`YYYY-MM-DD`). */
  defaultValue?: string | null;
  /** Fires with `YYYY-MM-DD` once every segment holds a value, or null when the field is cleared. */
  onChange?: (value: string | null) => void;
  /** Earliest allowed date (`YYYY-MM-DD`). */
  min?: string;
  /** Latest allowed date (`YYYY-MM-DD`). */
  max?: string;
  /** Marks the field required. */
  required?: boolean;
  /** Blocks editing and the calendar, removes the field from tab order and form data. */
  disabled?: boolean;
  /** Keeps the segments focusable and submitted while blocking changes and the calendar. */
  readOnly?: boolean;
  /** BCP 47 locale for segment order and month/weekday names. Defaults to the surrounding locale. */
  locale?: string;
  /** Helper text linked via aria-describedby. */
  description?: ReactNode;
  /** App-owned error. Shown under the field, sets aria-invalid, and replaces the built-in range message. */
  error?: ReactNode;
  /** Hidden input name; forms submit `YYYY-MM-DD` or an empty string. */
  name?: string;
  /** Hidden input form attribute targeting an external form by id. */
  form?: string;
  /** Opens the calendar on first render (uncontrolled), for example in a review screen. */
  defaultOpen?: boolean;
  /** Called when the calendar opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Optional base id for the field. */
  id?: string;
  className?: string;
}

type InnerProps = Omit<DatePickerProps, 'locale' | 'className'>;

/**
 * Labelled single calendar date field: real day, month and year segments plus an optional
 * calendar popup. Built on React Aria date picker hooks; the value is a date-only ISO string.
 */
export function DatePicker({ locale, className, ...props }: DatePickerProps) {
  if (!locale) return <DatePickerInner {...props} className={className} />;
  // An explicit locale also sets the field's writing direction, so right-to-left locales lay out right to left.
  return (
    <I18nProvider locale={locale}>
      <DatePickerInner {...props} className={className} ownDirection />
    </I18nProvider>
  );
}

function DatePickerInner({
  label,
  value,
  defaultValue,
  onChange,
  min,
  max,
  required = false,
  disabled = false,
  readOnly = false,
  description,
  error,
  name,
  form,
  defaultOpen,
  onOpenChange,
  id,
  className,
  ownDirection = false,
}: InnerProps & { className?: string; ownDirection?: boolean }) {
  const { direction } = useLocale();
  const isControlled = value !== undefined;
  const controlledValue = useMemo(() => (isControlled ? parseIso(value) : undefined), [isControlled, value]);
  const initialValue = useMemo(() => parseIso(defaultValue), [defaultValue]);
  const minValue = useMemo(() => parseIso(min) ?? undefined, [min]);
  const maxValue = useMemo(() => parseIso(max) ?? undefined, [max]);
  const hasAppError = error !== undefined && error !== null && error !== false;

  const pickerProps = {
    id,
    label,
    value: controlledValue,
    defaultValue: isControlled ? undefined : initialValue,
    onChange: (next: DateValue | null) => onChange?.(next ? next.toString() : null),
    minValue,
    maxValue,
    granularity: 'day' as const,
    isRequired: required,
    isDisabled: disabled,
    isReadOnly: readOnly,
    isInvalid: hasAppError || undefined,
    validationBehavior: 'aria' as const,
    description: description ? true : undefined,
    // A function keeps the error id linked whenever the field is invalid; the text is rendered below.
    errorMessage: () => true,
    name,
    form,
    defaultOpen,
    onOpenChange,
  };

  const state = useDatePickerState(pickerProps);
  const groupRef = useRef<HTMLDivElement>(null);
  const {
    groupProps,
    labelProps,
    fieldProps,
    buttonProps,
    dialogProps,
    calendarProps,
    descriptionProps,
    errorMessageProps,
    isInvalid,
    validationErrors,
  } = useDatePicker(pickerProps, state, groupRef);

  const message = hasAppError ? error : isInvalid ? validationErrors.join(' ') : null;

  return (
    <div
      dir={ownDirection ? direction : undefined}
      className={cx('cn-field cn-date-picker', className)}
      data-disabled={disabled ? 'true' : undefined}
      data-readonly={readOnly ? 'true' : undefined}
      data-invalid={isInvalid ? 'true' : undefined}
      data-open={state.isOpen ? 'true' : undefined}
    >
      <span {...labelProps} className="cn-label cn-date-label">
        {label}
      </span>
      <div {...groupProps} ref={groupRef} className="cn-date-group">
        <DateField {...fieldProps} name={name} form={form} />
        <CalendarButton {...buttonProps} />
      </div>
      {description ? (
        <span {...descriptionProps} className="cn-hint cn-date-description">
          {description}
        </span>
      ) : null}
      {message ? (
        <span {...errorMessageProps} className="cn-hint cn-date-error">
          {message}
        </span>
      ) : null}
      <PopoverSurface triggerRef={groupRef} state={state} placement="bottom start" className="cn-date-popover">
        <CalendarDialog dialogProps={dialogProps} calendarProps={calendarProps} />
      </PopoverSurface>
    </div>
  );
}

function DateField(props: Parameters<typeof useDateField>[0]) {
  const { locale } = useLocale();
  const state = useDateFieldState({ ...props, locale, createCalendar });
  const ref = useRef<HTMLDivElement>(null);
  const { fieldProps, inputProps } = useDateField(props, state, ref);
  return (
    <div {...fieldProps} ref={ref} className="cn-date-field">
      {state.segments.map((segment, index) => (
        <Segment key={index} segment={segment} state={state} />
      ))}
      <input {...inputProps} />
    </div>
  );
}

function Segment({ segment, state }: { segment: DateSegment; state: DateFieldState }) {
  const ref = useRef<HTMLDivElement>(null);
  const { segmentProps } = useDateSegment(segment, state, ref);
  return (
    <div
      {...segmentProps}
      ref={ref}
      className={cx('cn-date-segment', segment.type === 'literal' && 'cn-date-literal')}
      data-segment={segment.type}
      data-placeholder={segment.isPlaceholder ? 'true' : undefined}
    >
      {segment.isPlaceholder ? segment.placeholder : segment.text}
    </div>
  );
}

function PressButton({
  icon,
  className,
  ...props
}: AriaButtonProps & { icon: IconName; className: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { buttonProps, isPressed } = useButton(props, ref);
  const { focusProps, isFocusVisible } = useFocusRing();
  return (
    <button
      {...mergeProps(buttonProps, focusProps)}
      ref={ref}
      className={className}
      data-pressed={isPressed ? 'true' : undefined}
      data-focus-visible={isFocusVisible ? 'true' : undefined}
    >
      <Icon name={icon} size={18} />
    </button>
  );
}

function CalendarButton(props: AriaButtonProps) {
  return <PressButton {...props} icon="calendar" className="cn-date-button" />;
}

function CalendarDialog({
  dialogProps,
  calendarProps,
}: {
  dialogProps: AriaDialogProps;
  calendarProps: CalendarProps<DateValue>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { dialogProps: resolvedDialogProps } = useDialog(dialogProps, ref);
  return (
    <div {...resolvedDialogProps} ref={ref} className="cn-date-dialog">
      <Calendar {...calendarProps} />
    </div>
  );
}

function Calendar(props: CalendarProps<DateValue>) {
  const { locale, direction } = useLocale();
  const state = useCalendarState({ ...props, locale, createCalendar });
  const { calendarProps, prevButtonProps, nextButtonProps, title } = useCalendar(props, state);
  const rtl = direction === 'rtl';
  return (
    <div {...calendarProps} className="cn-date-calendar">
      <div className="cn-date-calendar-head">
        <PressButton {...prevButtonProps} icon={rtl ? 'chevronRight' : 'chevronLeft'} className="cn-date-nav" />
        <h2 className="cn-date-title">
          {title}
        </h2>
        <PressButton {...nextButtonProps} icon={rtl ? 'chevronLeft' : 'chevronRight'} className="cn-date-nav" />
      </div>
      <CalendarGrid state={state} />
    </div>
  );
}

function CalendarGrid({ state }: { state: CalendarState }) {
  const { locale } = useLocale();
  const { gridProps, headerProps, weekDays } = useCalendarGrid({}, state);
  const weeks = getWeeksInMonth(state.visibleRange.start, locale);
  return (
    <table {...gridProps} className="cn-date-grid">
      <thead {...headerProps}>
        <tr>
          {weekDays.map((day, index) => (
            <th key={index} className="cn-date-weekday">
              {day}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: weeks }, (_, weekIndex) => (
          <tr key={weekIndex}>
            {state.getDatesInWeek(weekIndex).map((date, index) =>
              date ? <CalendarCell key={index} state={state} date={date} /> : <td key={index} />,
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CalendarCell({ state, date }: { state: CalendarState; date: CalendarDate }) {
  const ref = useRef<HTMLDivElement>(null);
  const { cellProps, buttonProps, isSelected, isOutsideVisibleRange, isDisabled, isUnavailable, isPressed, formattedDate } =
    useCalendarCell({ date }, state, ref);
  const { focusProps, isFocusVisible } = useFocusRing();
  return (
    <td {...cellProps} className="cn-date-cell" data-date={date.toString()}>
      <div
        {...mergeProps(buttonProps, focusProps)}
        ref={ref}
        hidden={isOutsideVisibleRange}
        className="cn-date-day"
        data-selected={isSelected ? 'true' : undefined}
        data-today={isToday(date, getLocalTimeZone()) ? 'true' : undefined}
        data-disabled={isDisabled || isUnavailable ? 'true' : undefined}
        data-pressed={isPressed ? 'true' : undefined}
        data-focus-visible={isFocusVisible ? 'true' : undefined}
      >
        {formattedDate}
      </div>
    </td>
  );
}
