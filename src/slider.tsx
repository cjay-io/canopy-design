import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { I18nProvider, useLocale } from 'react-aria/I18nProvider';
import { mergeProps } from 'react-aria/mergeProps';
import { useFocusRing } from 'react-aria/useFocusRing';
import { useNumberFormatter } from 'react-aria/useNumberFormatter';
import { useSlider, useSliderThumb } from 'react-aria/useSlider';
import { useSliderState } from 'react-stately/useSliderState';
import { cx } from './cx.js';

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;

const READ_ONLY_BLOCKED_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

function stepFractionDigits(step: number): number {
  const text = step.toString().toLowerCase();
  const expIndex = text.indexOf('e-');
  if (expIndex > 0) {
    const mantissa = text.slice(0, expIndex);
    const dot = mantissa.indexOf('.');
    const mantissaDigits = dot >= 0 ? mantissa.length - dot - 1 : 0;
    return Number(text.slice(expIndex + 2)) + mantissaDigits;
  }
  const dot = text.indexOf('.');
  return dot >= 0 ? text.length - dot - 1 : 0;
}

function unwrapSingle(value: number | number[]): number {
  return Array.isArray(value) ? value[0]! : value;
}

export interface SliderProps {
  /** Visible label naming the slider group and thumb input. */
  label: string;
  /** Lower bound of the slider range. Default: 0. */
  min?: number;
  /** Upper bound of the slider range. Default: 100. */
  max?: number;
  /** Step increment (supports integers and decimals). Default: 1. */
  step?: number;
  /** Controlled numeric value. */
  value?: number;
  /** Initial value when uncontrolled. Defaults to min. */
  defaultValue?: number;
  /** Fires once per value change with the clamped, step-snapped number. */
  onChange?: (value: number) => void;
  /** Fires when a drag, track press, or keyboard step finishes after changing the value. */
  onChangeEnd?: (value: number) => void;
  /** Disables interaction, removes the thumb from tab order, and omits the input from form data. */
  disabled?: boolean;
  /** Keeps the thumb focusable and submitted in form data while blocking value changes. */
  readOnly?: boolean;
  /** Native range input name for HTML form serialization. */
  name?: string;
  /** Native range input form attribute targeting an external form by id. */
  form?: string;
  /** Optional base id for the slider group and associated labels/descriptions. */
  id?: string;
  /** Formats the numeric value for both the visible output and aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Shows the formatted value beside the label. Default: true. */
  showValue?: boolean;
  /** Optional helper text linked to the range input via aria-describedby. */
  description?: ReactNode;
  /** Visible validation error linked via aria-describedby with aria-invalid="true". */
  error?: ReactNode;
  className?: string;
}

interface SliderInnerProps {
  label: string;
  min: number;
  max: number;
  step: number;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  disabled: boolean;
  readOnly: boolean;
  name?: string;
  form?: string;
  baseId: string;
  showValue: boolean;
  description?: ReactNode;
  error?: ReactNode;
  formatter: Intl.NumberFormat;
}

function SliderInner({
  label,
  min,
  max,
  step,
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  disabled,
  readOnly,
  name,
  form,
  baseId,
  showValue,
  description,
  error,
  formatter,
}: SliderInnerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const changedRef = useRef(false);
  const { direction } = useLocale();

  const descriptionId = description ? `${baseId}-description` : undefined;
  const errorId = error ? `${baseId}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;

  const handleChange = (next: number | number[]) => {
    if (disabled || readOnly) return;
    changedRef.current = true;
    onChange?.(unwrapSingle(next));
  };

  const handleChangeEnd = (next: number | number[]) => {
    if (disabled || readOnly || !changedRef.current) return;
    changedRef.current = false;
    onChangeEnd?.(unwrapSingle(next));
  };

  const sliderProps = {
    id: baseId,
    label,
    minValue: min,
    maxValue: max,
    step,
    value,
    defaultValue,
    isDisabled: disabled,
    onChange: handleChange,
    onChangeEnd: handleChangeEnd,
    'aria-describedby': describedBy,
  };

  const state = useSliderState({
    ...sliderProps,
    numberFormatter: formatter,
  });

  const { groupProps, trackProps, labelProps, outputProps } = useSlider(sliderProps, state, trackRef);

  const { thumbProps, inputProps, isDragging, isFocused } = useSliderThumb(
    {
      index: 0,
      trackRef,
      inputRef,
      name,
      form,
      isDisabled: disabled,
      isInvalid: Boolean(error),
    },
    state,
  );

  // useSliderThumb resets thumb editability to !isDisabled during render; keep read-only thumbs non-editable.
  state.setThumbEditable(0, !disabled && !readOnly);

  const { focusProps, isFocusVisible } = useFocusRing();

  const rawPercent = state.getThumbPercent(0);
  const percent = Number.isFinite(rawPercent) ? Math.min(1, Math.max(0, rawPercent)) : 0;
  const fillStyle: CSSProperties =
    direction === 'rtl'
      ? { right: 0, width: `${percent * 100}%` }
      : { left: 0, width: `${percent * 100}%` };

  const thumbLeft = `${(direction === 'rtl' ? 1 - percent : percent) * 100}%`;
  const resolvedTrackProps = readOnly
    ? { style: trackProps.style }
    : trackProps;

  const resolvedThumbProps = readOnly
    ? {
        style: { ...thumbProps.style, left: thumbLeft, top: '50%' },
        onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => {
          if (!disabled && event.button === 0) inputRef.current?.focus();
        },
      }
    : {
        ...thumbProps,
        style: { ...thumbProps.style, left: thumbLeft, top: '50%' },
      };

  const { onChange: _thumbInputChange, ...baseInputProps } = inputProps;
  const mergedInputProps = mergeProps(baseInputProps, focusProps, {
    'aria-readonly': readOnly ? true : undefined,
    'aria-describedby': inputProps['aria-describedby'] || undefined,
    'aria-details': inputProps['aria-details'] || undefined,
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (readOnly && READ_ONLY_BLOCKED_KEYS.has(event.key)) {
        event.preventDefault();
      }
    },
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      if (disabled || readOnly) return;
      const parsed = parseFloat(event.currentTarget.value);
      if (!Number.isFinite(parsed)) return;
      state.setThumbDragging(0, true);
      state.setThumbValue(0, parsed);
      state.setThumbDragging(0, false);
    },
  });

  const valueText = state.getThumbValueLabel(0);

  return (
    <div {...groupProps} className="cn-slider-group">
      <div className="cn-slider-head">
        <label {...labelProps} className="cn-label cn-slider-label">
          {label}
        </label>
        {showValue ? (
          <output {...outputProps} className="cn-slider-value">
            {valueText}
          </output>
        ) : null}
      </div>
      <div className="cn-slider-control">
        <div ref={trackRef} {...resolvedTrackProps} className="cn-slider-track">
          <div className="cn-slider-rail" aria-hidden="true">
            <div className="cn-slider-fill" style={fillStyle} />
          </div>
          <div
            {...resolvedThumbProps}
            className="cn-slider-thumb"
            data-dragging={isDragging && !readOnly ? 'true' : undefined}
            data-focused={isFocused ? 'true' : undefined}
            data-focus-visible={isFocusVisible ? 'true' : undefined}
          >
            <span className="cn-slider-knob" aria-hidden="true" />
            <input ref={inputRef} {...mergedInputProps} className="cn-slider-input" />
          </div>
        </div>
      </div>
      {description ? (
        <span className="cn-hint cn-slider-description" id={descriptionId}>
          {description}
        </span>
      ) : null}
      {error ? (
        <span className="cn-hint cn-slider-error" id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

/** Labelled horizontal single-value slider built on React Aria hooks and React Stately state. */
export function Slider({
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  disabled = false,
  readOnly = false,
  name,
  form,
  id,
  formatValue,
  showValue = true,
  description,
  error,
  className,
}: SliderProps) {
  const autoId = useId();
  const baseId = id ?? autoId;
  const rootRef = useRef<HTMLDivElement>(null);
  const outerLocale = useLocale();
  const [domDirection, setDomDirection] = useState<'ltr' | 'rtl' | null>(null);

  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max >= safeMin ? max : safeMin;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const isControlled = value !== undefined;
  const normalizedValue = isControlled ? (Number.isFinite(value) ? value : safeMin) : undefined;
  const normalizedDefault = !isControlled
    ? defaultValue !== undefined && Number.isFinite(defaultValue)
      ? defaultValue
      : safeMin
    : undefined;

  const maxFractionDigits = Math.max(3, stepFractionDigits(safeStep));
  const defaultFormatter = useNumberFormatter({ maximumFractionDigits: maxFractionDigits });
  const formatter = useMemo<Intl.NumberFormat>(() => {
    if (!formatValue) return defaultFormatter;
    return {
      format: (val: number) => formatValue(val),
      resolvedOptions: () => defaultFormatter.resolvedOptions(),
    } as unknown as Intl.NumberFormat;
  }, [defaultFormatter, formatValue]);

  useIsomorphicLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const syncDirection = () => {
      const explicit = el.closest('[dir]')?.getAttribute('dir')?.toLowerCase();
      if (explicit === 'rtl' || explicit === 'ltr') {
        setDomDirection(explicit);
        return;
      }
      setDomDirection(getComputedStyle(el).direction === 'rtl' ? 'rtl' : null);
    };
    syncDirection();
    const observer = new MutationObserver(syncDirection);
    for (let ancestor: HTMLElement | null = el; ancestor; ancestor = ancestor.parentElement) {
      observer.observe(ancestor, { attributes: true, attributeFilter: ['dir', 'style'] });
    }
    return () => observer.disconnect();
  }, []);

  const effectiveDirection = domDirection ?? outerLocale.direction;

  const inner = (
    <SliderInner
      label={label}
      min={safeMin}
      max={safeMax}
      step={safeStep}
      value={normalizedValue}
      defaultValue={normalizedDefault}
      onChange={onChange}
      onChangeEnd={onChangeEnd}
      disabled={disabled}
      readOnly={readOnly}
      name={name}
      form={form}
      baseId={baseId}
      showValue={showValue}
      description={description}
      error={error}
      formatter={formatter}
    />
  );

  return (
    <div
      ref={rootRef}
      className={cx('cn-field cn-slider', className)}
      data-disabled={disabled ? 'true' : undefined}
      data-readonly={readOnly ? 'true' : undefined}
      data-invalid={error ? 'true' : undefined}
    >
      {effectiveDirection !== outerLocale.direction ? (
        <I18nProvider locale={effectiveDirection === 'rtl' ? 'ar' : 'en'}>{inner}</I18nProvider>
      ) : (
        inner
      )}
    </div>
  );
}
