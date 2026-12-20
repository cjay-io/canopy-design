import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { mergeProps } from 'react-aria/mergeProps';
import { useButton } from 'react-aria/useButton';
import { useComboBox } from 'react-aria/useComboBox';
import { useFilter } from 'react-aria/useFilter';
import { useListBox, useOption } from 'react-aria/useListBox';
import type { AriaListBoxOptions } from 'react-aria/useListBox';
import { useComboBoxState, type ComboBoxState } from 'react-stately/useComboBoxState';
import { Item } from 'react-stately/Item';
import { Button } from './components.js';
import { cx } from './cx.js';
import { Icon } from './icons.js';
import { PopoverSurface } from './popover.js';

/** One choice in a Combobox. */
export interface ComboboxOption {
  /** Stable id. Selection, the active option and the form value follow it, never the position. */
  id: string;
  /** Visible text. The input shows it once chosen, and typing filters on it. */
  label: string;
  /** Optional second line, read as part of the option. */
  description?: string;
  /** Shown but skipped by the arrow keys, and cannot be chosen. */
  disabled?: boolean;
}

/** Why the input text changed: the person typed, chose an option, or the text was put back to match the value. */
export type ComboboxInputReason = 'type' | 'select' | 'reset';

export interface ComboboxProps {
  /** Visible label. It names the input and the list. */
  label: string;
  /** The options, or the app's current async results. */
  options: ComboboxOption[];
  /** Controlled chosen option id, or null for none. */
  value?: string | null;
  /** Initial chosen option id when uncontrolled. */
  defaultValue?: string | null;
  /** Fires when the chosen option changes (null when cleared). */
  onChange?: (value: string | null) => void;
  /** Controlled input text. */
  inputValue?: string;
  /** Initial input text when uncontrolled. Defaults to the chosen option's label. */
  defaultInputValue?: string;
  /** Fires when the input text changes, with the reason. Load async results on 'type'. */
  onInputChange?: (text: string, reason: ComboboxInputReason) => void;
  /** How typing narrows `options`: 'contains' (default), 'startsWith', or 'none' when the app filters. */
  filter?: 'contains' | 'startsWith' | 'none';
  /** App-owned: results are loading. */
  loading?: boolean;
  /** App-owned: loading failed. Shown under the field and in the open list with a Retry button when `onRetry` is set. */
  loadError?: ReactNode;
  /** Called by the Retry button. */
  onRetry?: () => void;
  /** Popup text when there are no options at all. Default "No options". */
  emptyMessage?: ReactNode;
  /** Popup text when the typed text matches nothing. Default "No matches". */
  noMatchesMessage?: ReactNode;
  placeholder?: string;
  /** Helper text linked with aria-describedby. */
  description?: ReactNode;
  /** App-owned validation message. Sets aria-invalid. */
  error?: ReactNode;
  required?: boolean;
  /** Removes the field from the tab order and from form data. */
  disabled?: boolean;
  /** Keeps the value focusable and submitted, but blocks typing and the list. */
  readOnly?: boolean;
  /** Hidden input name: forms submit the chosen option id, or an empty string. */
  name?: string;
  /** Hidden input form attribute. */
  form?: string;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  id?: string;
  className?: string;
}

function useControllable<T>(controlled: T | undefined, initial: () => T): [T, (next: T) => void] {
  const [inner, setInner] = useState(initial);
  const isControlled = controlled !== undefined;
  return [isControlled ? controlled : inner, (next: T) => { if (!isControlled) setInner(next); }];
}

const isSet = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== '';

/**
 * Labelled single-select searchable field: type to narrow a list and choose one option.
 * Built on React Aria combobox and listbox hooks, with the list on the shared nonmodal PopoverSurface.
 * Only options can be chosen; typed text is a query.
 */
export function Combobox({
  label,
  options,
  value,
  defaultValue,
  onChange,
  inputValue,
  defaultInputValue,
  onInputChange,
  filter = 'contains',
  loading = false,
  loadError,
  onRetry,
  emptyMessage = 'No options',
  noMatchesMessage = 'No matches',
  placeholder,
  description,
  error,
  required = false,
  disabled = false,
  readOnly = false,
  name,
  form,
  onOpenChange,
  id,
  className,
}: ComboboxProps) {
  // Remember every label seen, so the text stays right when the chosen option leaves `options`.
  const labels = useRef(new Map<string, string>());
  for (const option of options) labels.current.set(option.id, option.label);
  const labelFor = (key: string | null) => (key == null ? '' : (labels.current.get(key) ?? ''));

  const [selected, setSelected] = useControllable<string | null>(value, () => defaultValue ?? null);
  const [text, setTextState] = useControllable<string>(inputValue, () => defaultInputValue ?? labelFor(value ?? defaultValue ?? null));
  const selectedLabel = labelFor(selected);
  const [showAll, setShowAll] = useState(false);
  const typing = useRef(false);

  const setText = (next: string, reason: ComboboxInputReason) => {
    if (next === text) return;
    setTextState(next);
    onInputChange?.(next, reason);
  };
  const commit = (key: string | null) => {
    if (key !== selected) {
      setSelected(key);
      onChange?.(key);
    }
    setText(labelFor(key), 'select');
  };

  const { contains, startsWith } = useFilter({ sensitivity: 'base' });
  const shown = useMemo(() => {
    if (showAll || filter === 'none' || text === '') return options;
    const match = filter === 'startsWith' ? startsWith : contains;
    return options.filter((option) => match(option.label, text));
  }, [options, showAll, filter, text, contains, startsWith]);
  const disabledKeys = useMemo(() => options.filter((o) => o.disabled).map((o) => o.id), [options]);

  const hasError = isSet(error);
  const state = useComboBoxState<ComboboxOption>({
    label,
    items: shown,
    children: (option: ComboboxOption) => (
      <Item key={option.id} textValue={option.label}>
        {option.label}
      </Item>
    ),
    disabledKeys,
    value: selected,
    onChange: (key) => {
      const next = key == null ? null : String(key);
      // React Stately reports the same key when the text should go back to the chosen option.
      if (next === selected) setText(selectedLabel, 'reset');
      else commit(next);
    },
    inputValue: text,
    onInputChange: (next: string) => {
      if (!typing.current) {
        setText(next === '' ? '' : selectedLabel, 'reset');
        return;
      }
      setShowAll(false);
      setText(next, 'type');
      if (next === '' && selected != null) {
        setSelected(null);
        onChange?.(null);
      }
    },
    // Canopy opens the list on typing itself, so stately never reopens it after a reset.
    menuTrigger: 'manual',
    allowsEmptyCollection: true,
    allowsCustomValue: false,
    onOpenChange: (open, trigger) => {
      if (open) setShowAll(trigger === 'manual');
      onOpenChange?.(open);
    },
    isDisabled: disabled,
    isReadOnly: readOnly,
    isRequired: required,
    isInvalid: hasError || undefined,
    validationBehavior: 'aria',
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listBoxRef = useRef<HTMLUListElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);

  const { labelProps, inputProps, listBoxProps, buttonProps, descriptionProps, errorMessageProps } = useComboBox(
    {
      id,
      label,
      placeholder,
      inputRef,
      buttonRef,
      listBoxRef,
      popoverRef,
      isDisabled: disabled,
      isReadOnly: readOnly,
      isRequired: required,
      isInvalid: hasError || undefined,
      validationBehavior: 'aria',
      description: isSet(description) ? true : undefined,
      // A function keeps the error id linked whenever the field is invalid; the text is rendered below.
      errorMessage: () => true,
    },
    state,
  );

  // A late result can remove the active option. Clear it so Enter never commits an option that is gone.
  const focusedKey = state.selectionManager.focusedKey;
  useLayoutEffect(() => {
    if (focusedKey == null) return;
    const option = shown.find((o) => o.id === String(focusedKey));
    if (!option || option.disabled) state.selectionManager.setFocusedKey(null);
  });

  // Keep the text in step with the value: a controlled value change, or a label that arrives late.
  const synced = useRef({ key: selected, label: selectedLabel });
  useEffect(() => {
    const previous = synced.current;
    synced.current = { key: selected, label: selectedLabel };
    if (previous.key !== selected) {
      if (text !== selectedLabel) setText(selectedLabel, 'reset');
    } else if (previous.label !== selectedLabel && !state.isFocused && text !== selectedLabel) {
      setText(selectedLabel, 'reset');
    }
  });

  const { buttonProps: chevronProps, isPressed } = useButton(buttonProps, buttonRef);
  const resolvedInputProps = mergeProps(inputProps, { 'aria-busy': loading || undefined });
  const onInputChangeEvent = (event: ChangeEvent<HTMLInputElement>) => {
    typing.current = true;
    try {
      inputProps.onChange?.(event);
    } finally {
      typing.current = false;
    }
    if (!state.isOpen && !readOnly && !disabled) state.open(null, 'input');
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter that confirms an input method composition belongs to the input method.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    inputProps.onKeyDown?.(event);
  };

  const hasLoadError = isSet(loadError);
  let status: ReactNode = null;
  if (loading) status = 'Loading options';
  else if (hasLoadError) status = loadError;
  else if (shown.length === 0) {
    status = options.length === 0 && (filter !== 'none' || text === '') ? emptyMessage : noMatchesMessage;
  }

  return (
    <div
      className={cx('cn-field cn-combobox', className)}
      data-disabled={disabled ? 'true' : undefined}
      data-readonly={readOnly ? 'true' : undefined}
      data-invalid={hasError ? 'true' : undefined}
      data-open={state.isOpen ? 'true' : undefined}
    >
      <label {...labelProps} className="cn-label cn-combobox-label">
        {label}
      </label>
      <div ref={groupRef} className="cn-combobox-group">
        <input
          {...resolvedInputProps}
          onChange={onInputChangeEvent}
          onKeyDown={onKeyDown}
          ref={inputRef}
          className="cn-combobox-input"
        />
        <button
          {...chevronProps}
          ref={buttonRef}
          aria-label="Show suggestions"
          className="cn-combobox-button"
          data-pressed={isPressed ? 'true' : undefined}
        >
          <Icon name="chevronDown" size={18} />
        </button>
      </div>
      {name ? <input type="hidden" name={name} form={form} value={selected ?? ''} disabled={disabled} /> : null}
      {isSet(description) ? (
        <span {...descriptionProps} className="cn-hint cn-combobox-description">
          {description}
        </span>
      ) : null}
      {hasError ? (
        <span {...errorMessageProps} className="cn-hint cn-combobox-error">
          {error}
        </span>
      ) : null}
      {hasLoadError ? (
        <div className="cn-combobox-load-error">
          <span className="cn-combobox-load-error-text">{loadError}</span>
          {onRetry ? (
            <Button size="sm" onClick={onRetry} disabled={disabled} className="cn-combobox-retry">
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}
      {/* Announces list states. Marked as a top layer so it stays exposed while the open list hides the page. */}
      <div role="status" className="cn-visually-hidden" data-react-aria-top-layer="true">
        {state.isOpen ? status : null}
      </div>
      <PopoverSurface
        triggerRef={groupRef}
        state={state}
        modal={false}
        matchTriggerWidth
        placement="bottom start"
        popoverRef={popoverRef}
        className="cn-combobox-popover"
      >
        <ListBox {...listBoxProps} state={state} listBoxRef={listBoxRef} options={shown} />
        {status ? (
          <div className="cn-combobox-message" data-tone={hasLoadError && !loading ? 'danger' : undefined}>
            {loading ? <span className="cn-spinner cn-spinner-sm" aria-hidden="true" /> : null}
            <span>{status}</span>
            {hasLoadError && !loading && onRetry ? (
              <Button
                size="sm"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  inputRef.current?.focus();
                  onRetry();
                }}
                disabled={disabled}
                className="cn-combobox-retry"
              >
                Retry
              </Button>
            ) : null}
          </div>
        ) : null}
      </PopoverSurface>
    </div>
  );
}

function ListBox({
  state,
  listBoxRef,
  options,
  ...props
}: AriaListBoxOptions<ComboboxOption> & {
  state: ComboBoxState<ComboboxOption>;
  listBoxRef: RefObject<HTMLUListElement | null>;
  options: ComboboxOption[];
}) {
  const { listBoxProps } = useListBox(props, state, listBoxRef);
  const byId = new Map(options.map((o) => [o.id, o]));
  return (
    <ul {...listBoxProps} ref={listBoxRef} className="cn-combobox-list">
      {[...state.collection].map((node) => (
        <Option key={node.key} node={node} state={state} option={byId.get(String(node.key))} />
      ))}
    </ul>
  );
}

type OptionNode = ComboBoxState<ComboboxOption>['collection'] extends Iterable<infer N> ? N : never;

function Option({
  node,
  state,
  option,
}: {
  node: OptionNode;
  state: ComboBoxState<ComboboxOption>;
  option: ComboboxOption | undefined;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const { optionProps, isSelected, isFocused, isDisabled, isPressed, labelProps, descriptionProps } = useOption(
    { key: node.key },
    state,
    ref,
  );
  // Name the option by all its visible text (label and description), so the name matches what is shown.
  const named = option?.description
    ? { 'aria-labelledby': `${labelProps.id} ${descriptionProps.id}`, 'aria-describedby': undefined }
    : { 'aria-describedby': undefined };
  return (
    <li
      {...optionProps}
      {...named}
      ref={ref}
      className="cn-combobox-option"
      data-selected={isSelected ? 'true' : undefined}
      data-focused={isFocused ? 'true' : undefined}
      data-disabled={isDisabled ? 'true' : undefined}
      data-pressed={isPressed ? 'true' : undefined}
    >
      <span className="cn-combobox-check" aria-hidden="true">
        {isSelected ? <Icon name="check" size={16} /> : null}
      </span>
      <span className="cn-combobox-option-text">
        <span {...labelProps} className="cn-combobox-option-label">
          {node.textValue}
        </span>
        {option?.description ? ' ' : null}
        {option?.description ? (
          <span {...descriptionProps} className="cn-combobox-option-description">
            {option.description}
          </span>
        ) : null}
      </span>
    </li>
  );
}
