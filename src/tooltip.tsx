import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactElement, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { mergeProps } from 'react-aria/mergeProps';
import { useIsSSR } from 'react-aria/SSRProvider';
import { useOverlayPosition, type Placement } from 'react-aria/useOverlayPosition';
import { useTooltip, useTooltipTrigger } from 'react-aria/useTooltipTrigger';
import { useTooltipTriggerState, type TooltipTriggerState } from 'react-stately/useTooltipTriggerState';
import { cx } from './cx.js';

export interface TooltipProps<T extends HTMLElement = HTMLButtonElement> {
  /** Brief, optional help only. Plain text keeps links and other controls out of the tooltip. */
  content: string;
  /** Spread these props and attach the ref to one named, focusable control. Compose any overlapping handlers. */
  trigger: (props: HTMLAttributes<T>, ref: RefObject<T | null>) => ReactElement;
  /** IDs of existing descriptions for the trigger, kept when the help opens and closes. */
  'aria-describedby'?: string;
  placement?: Placement;
  /** First hover delay in ms. Keyboard focus is immediate. Default: 1500. */
  delay?: number;
  /** Pointer leave delay in ms, allowing travel into the help. Default: 500. */
  closeDelay?: number;
  /** Controlled visibility. Respond to onOpenChange to honor dismissal. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Disables the help, not the trigger. */
  disabled?: boolean;
  className?: string;
}

/** Noninteractive help for an already named control. Touch users must not need it to complete a task. */
export function Tooltip<T extends HTMLElement = HTMLButtonElement>({
  content, trigger, placement = 'top', delay = 1500, closeDelay = 500,
  open, defaultOpen, onOpenChange, disabled = false, className, 'aria-describedby': describedBy,
}: TooltipProps<T>) {
  const triggerRef = useRef<T>(null);
  const isSSR = useIsSSR();
  const unavailable = disabled || !content.trim();
  const state = useTooltipTriggerState({ isOpen: open, defaultOpen, onOpenChange, delay, closeDelay, isDisabled: unavailable });
  // Use the hook for hover and focus, and let the visible surface handle Escape in its own dialog.
  const { triggerProps, tooltipProps } = useTooltipTrigger({ isDisabled: unavailable }, { ...state, isOpen: false }, triggerRef);
  const visible = !isSSR && !unavailable && state.isOpen;
  const description = visible && tooltipProps.id
    ? [describedBy?.trim(), tooltipProps.id].filter(Boolean).join(' ')
    : describedBy;
  const controlProps: HTMLAttributes<T> = {
    ...triggerProps,
    'aria-describedby': description,
    onKeyDown: (event) => {
      // The press handler would close help before its dialog can handle Escape.
      if (event.key !== 'Escape') triggerProps.onKeyDown?.(event);
    },
  };
  return <>
    {trigger(controlProps, triggerRef)}
    {visible ? <TooltipHost content={content} placement={placement} triggerRef={triggerRef} state={state} tooltipProps={tooltipProps} className={className} /> : null}
  </>;
}

interface SurfaceProps {
  content: string;
  placement: Placement;
  triggerRef: RefObject<HTMLElement | null>;
  state: TooltipTriggerState;
  tooltipProps: HTMLAttributes<HTMLElement>;
  className?: string;
}

function TooltipHost(props: SurfaceProps) {
  const { triggerRef } = props;
  const [host, setHost] = useState<{ element: HTMLElement; key: number } | null>(null);
  // The trigger's ref is only attached after commit, so the portal host is
  // resolved here rather than during render. A default or controlled open
  // tooltip would otherwise mount into the body first, then move.
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    // A body portal is inert and painted behind a native modal's top layer.
    // Stay in the closest dialog while escaping its inner scroll containers.
    const element = trigger.closest('dialog') ?? trigger.ownerDocument.body;
    setHost((current) => current?.element === element ? current : { element, key: (current?.key ?? 0) + 1 });
  });
  // Remount on a new host so the portal, observers and positioning bind to it.
  return host ? <TooltipSurface key={host.key} {...props} portalHost={host.element} /> : null;
}

function TooltipSurface({ content, placement, triggerRef, state, tooltipProps: triggerTooltipProps, className, portalHost }: SurfaceProps & { portalHost: HTMLElement }) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);
  const modal = portalHost.tagName === 'DIALOG';
  const { tooltipProps } = useTooltip(triggerTooltipProps, state);
  const { overlayProps, updatePosition } = useOverlayPosition({
    targetRef: triggerRef, overlayRef, placement, isOpen: true,
    // Keep collision and anchor spacing on the same scale as the CSS.
    offset: 8, containerPadding: 12, shouldFlip: true,
    // A native modal is fixed in the top layer, so page scrolling (including
    // the scroll the browser makes when the modal takes focus) leaves the
    // trigger in place. Inside a modal, only scrolling within it closes help.
    onClose: modal ? undefined : () => state.close(true),
  });

  useLayoutEffect(() => {
    const ownerWindow = portalHost.ownerDocument.defaultView!;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const path = event.composedPath();
      const dialog = path.find((target) => target instanceof Element && target.matches('dialog[open]'));
      if (dialog !== (modal ? portalHost : undefined)) return;
      const trigger = triggerRef.current;
      const pointerOverHelp = trigger?.matches(':hover') || overlayRef.current?.matches(':hover');
      if (!modal && !pointerOverHelp && event.target !== portalHost && (!trigger || !path.includes(trigger))) return;
      // Focused controls get the key first. Keep an unhandled Escape from closing the dialog.
      if (modal) event.preventDefault();
      state.close(true);
    };
    const dismissBeforeDialogCloses = (event: Event) => {
      if (event.target !== portalHost || event.defaultPrevented) return;
      event.preventDefault();
      state.close(true);
    };
    ownerWindow.addEventListener('keydown', dismissOnEscape);
    // Native modal cancellation runs after focused controls handle the key.
    if (modal) portalHost.addEventListener('cancel', dismissBeforeDialogCloses);
    return () => {
      ownerWindow.removeEventListener('keydown', dismissOnEscape);
      if (modal) portalHost.removeEventListener('cancel', dismissBeforeDialogCloses);
    };
  }, [modal, portalHost, state, triggerRef]);

  useLayoutEffect(() => {
    if (!modal) return;
    const ownerWindow = portalHost.ownerDocument.defaultView!;
    const closeOnInnerScroll = (event: Event) => {
      const scrolled = event.target;
      const trigger = triggerRef.current;
      if (scrolled instanceof Node && portalHost.contains(scrolled) && trigger && scrolled.contains(trigger)) state.close(true);
    };
    ownerWindow.addEventListener('scroll', closeOnInnerScroll, true);
    portalHost.addEventListener('animationend', updatePosition);
    return () => {
      ownerWindow.removeEventListener('scroll', closeOnInnerScroll, true);
      portalHost.removeEventListener('animationend', updatePosition);
    };
  }, [modal, portalHost, triggerRef, state, updatePosition]);

  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const portal = themeRef.current;
    if (!trigger || !portal) return;
    const syncTheme = () => {
      const computed = getComputedStyle(trigger);
      for (const property of Array.from(portal.style)) {
        if (property.startsWith('--cn-') && !computed.getPropertyValue(property)) portal.style.removeProperty(property);
      }
      for (const property of computed) {
        if (property.startsWith('--cn-')) portal.style.setProperty(property, computed.getPropertyValue(property));
      }
      portal.style.direction = computed.direction;
      updatePosition();
    };
    syncTheme();
    // Theme, brand and custom-token updates still reach an already open body portal.
    const observer = new MutationObserver(syncTheme);
    for (let ancestor: HTMLElement | null = trigger; ancestor; ancestor = ancestor.parentElement) {
      observer.observe(ancestor, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'dir'] });
    }
    const media = matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', syncTheme);
    return () => { observer.disconnect(); media.removeEventListener('change', syncTheme); };
  }, [triggerRef, portalHost, updatePosition]);

  return createPortal(
    <div ref={themeRef} className={cx('cn-root cn-tooltip-root', modal && 'cn-tooltip-root-modal')}>
      <div {...mergeProps(tooltipProps, overlayProps)} ref={overlayRef} style={{ ...overlayProps.style, zIndex: 'var(--cn-layer-float)' }} className={cx('cn-tooltip', className)}>{content}</div>
    </div>,
    portalHost,
  );
}
