import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type AriaRole,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { FocusScope } from 'react-aria/FocusScope';
import { DismissButton } from 'react-aria/Overlay';
import { useIsSSR } from 'react-aria/SSRProvider';
import { mergeProps } from 'react-aria/mergeProps';
import { useDialog } from 'react-aria/useDialog';
import { useInteractOutside } from 'react-aria/useInteractOutside';
import type { Placement } from 'react-aria/useOverlayPosition';
import { useOverlayTrigger } from 'react-aria/useOverlayTrigger';
import { usePopover } from 'react-aria/usePopover';
import { useOverlayTriggerState, type OverlayTriggerState } from 'react-stately/useOverlayTriggerState';
import { IconButton } from './components.js';
import { cx } from './cx.js';
import { usePortalHost, usePortalThemeSync } from './portal.js';

export interface PopoverSurfaceProps {
  /** Anchor element the surface positions itself against. */
  triggerRef: RefObject<HTMLElement | null>;
  /** React Stately overlay trigger state (useOverlayTriggerState). */
  state: OverlayTriggerState;
  children: ReactNode;
  /** Preferred placement relative to the trigger. Flips on viewport collision. Default: 'bottom start'. */
  placement?: Placement;
  /**
   * Modal (default true) marks the outside page inert, locks page scroll, contains Tab focus
   * and restores focus on close without forcing initial focus (so calendars or dialogs choose
   * their own focus target). Nonmodal (false) leaves focus on the trigger (such as a combobox
   * input), keeps the page interactive, closes on ancestor scroll and outside press, and leaves
   * Escape and arrow keys to the caller.
   */
  modal?: boolean;
  /** Match the surface's minimum width to the trigger element (for combobox listboxes). */
  matchTriggerWidth?: boolean;
  /** Optional predicate to control whether an outside interaction dismisses the surface. */
  shouldCloseOnInteractOutside?: (element: Element) => boolean;
  /** Distance in px between trigger and surface. Default: 8 (--cn-space-3). */
  offset?: number;
  /** Viewport edge collision padding in px. Default: 12 (--cn-space-5). */
  containerPadding?: number;
  /** Optional explicit maxHeight in px; otherwise React Aria fits available viewport height. */
  maxHeight?: number;
  id?: string;
  role?: AriaRole;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  className?: string;
  /** Optional ref to the rendered surface element. */
  popoverRef?: RefObject<HTMLDivElement | null>;
}

interface InternalDialogConfig {
  id?: string;
  title?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  renderChildren: ReactNode | ((close: () => void) => ReactNode);
}

/**
 * Reusable anchored floating surface for Popover, Combobox listboxes, and DatePicker calendars.
 * Handles React Aria positioning/flipping, portal theming, top-layer dialog hosting, trigger
 * removal cleanup, and modal vs nonmodal dismissal and focus rules.
 */
export function PopoverSurface(props: PopoverSurfaceProps) {
  const isSSR = useIsSSR();
  if (isSSR || !props.state.isOpen) return null;
  return <PopoverSurfaceHost {...props} />;
}

function PopoverSurfaceHost(props: PopoverSurfaceProps & { dialogConfig?: InternalDialogConfig }) {
  const { triggerRef, state } = props;
  const host = usePortalHost(triggerRef);

  // If the trigger unmounts or disconnects while open, close immediately so inert/scroll lock release.
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger || !trigger.isConnected) state.close();
  });

  return host ? (
    <PopoverPortalSurface key={host.key} {...props} portalHost={host.element} inDialog={host.modal} />
  ) : null;
}

function PopoverPortalSurface({
  triggerRef,
  state,
  children,
  placement = 'bottom start',
  modal = true,
  matchTriggerWidth = false,
  shouldCloseOnInteractOutside,
  offset = 8,
  containerPadding = 12,
  maxHeight,
  id,
  role,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  className,
  popoverRef: externalRef,
  portalHost,
  inDialog,
  dialogConfig,
}: PopoverSurfaceProps & { portalHost: HTMLElement; inDialog: boolean; dialogConfig?: InternalDialogConfig }) {
  const internalRef = useRef<HTMLDivElement>(null);
  const surfaceRef = externalRef ?? internalRef;
  const themeRef = useRef<HTMLDivElement>(null);
  const [triggerWidth, setTriggerWidth] = useState<number | undefined>(undefined);

  const resolvedShouldClose = useCallback(
    (element: Element) => {
      if (shouldCloseOnInteractOutside) return shouldCloseOnInteractOutside(element);
      if (!modal && triggerRef.current?.contains(element)) return false;
      return true;
    },
    [modal, shouldCloseOnInteractOutside, triggerRef],
  );

  const { popoverProps, underlayProps } = usePopover(
    {
      triggerRef,
      popoverRef: surfaceRef,
      placement,
      offset,
      containerPadding,
      shouldFlip: true,
      maxHeight,
      isNonModal: !modal,
      shouldCloseOnInteractOutside: resolvedShouldClose,
    },
    state,
  );

  // React Aria's usePopover sets isDismissable to false when isNonModal is true.
  // Wire useInteractOutside for nonmodal surfaces (such as combobox listboxes whose
  // focus stays on the input) so clicking outside still dismisses cleanly.
  useInteractOutside({
    ref: surfaceRef,
    isDisabled: modal || !state.isOpen,
    onInteractOutside: (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target && !resolvedShouldClose(target)) return;
      state.close();
    },
  });

  // Match trigger width when requested (e.g. combobox listbox), tracking trigger resize.
  useLayoutEffect(() => {
    if (!matchTriggerWidth) {
      setTriggerWidth(undefined);
      return;
    }
    const trigger = triggerRef.current;
    if (!trigger) return;
    const measure = () => setTriggerWidth(trigger.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(trigger);
    return () => observer.disconnect();
  }, [matchTriggerWidth, triggerRef]);

  // Close if the trigger node is removed from the DOM while the surface is open.
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger || !trigger.isConnected) {
      state.close();
      return;
    }
    const observer = new MutationObserver(() => {
      if (!triggerRef.current || !triggerRef.current.isConnected) state.close();
    });
    observer.observe(portalHost, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [portalHost, state, triggerRef]);

  // Guard native <dialog> cancel events and reposition after modal opening animations.
  useLayoutEffect(() => {
    if (!inDialog) return;
    const ownerWindow = portalHost.ownerDocument.defaultView!;
    const dismissBeforeDialogCloses = (event: Event) => {
      if (event.target !== portalHost || event.defaultPrevented) return;
      event.preventDefault();
      state.close();
    };
    const nudgePosition = () => ownerWindow.dispatchEvent(new Event('resize'));
    portalHost.addEventListener('cancel', dismissBeforeDialogCloses);
    portalHost.addEventListener('animationend', nudgePosition);
    return () => {
      portalHost.removeEventListener('cancel', dismissBeforeDialogCloses);
      portalHost.removeEventListener('animationend', nudgePosition);
    };
  }, [inDialog, portalHost, state]);

  usePortalThemeSync(triggerRef, themeRef, portalHost);

  const passthroughProps: HTMLAttributes<HTMLDivElement> = {
    id: dialogConfig?.id ?? id,
    role,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
  };

  const mergedStyle = {
    ...popoverProps.style,
    zIndex: 'var(--cn-layer-float)',
    ...(matchTriggerWidth && triggerWidth !== undefined ? { minWidth: triggerWidth } : null),
  };

  const surfaceElement = dialogConfig ? (
    <PopoverDialogElement
      surfaceRef={surfaceRef}
      popoverProps={popoverProps}
      passthroughProps={passthroughProps}
      style={mergedStyle}
      className={cx('cn-popover-surface cn-popover', className)}
      dialogConfig={dialogConfig}
      onClose={state.close}
    />
  ) : (
    <div
      {...mergeProps(popoverProps, passthroughProps)}
      ref={surfaceRef}
      style={mergedStyle}
      className={cx('cn-popover-surface', className)}
    >
      {modal ? <DismissButton onDismiss={state.close} /> : null}
      {children}
      {modal ? <DismissButton onDismiss={state.close} /> : null}
    </div>
  );

  const content = modal ? (
    <>
      <div {...underlayProps} className="cn-popover-underlay" aria-hidden="true" />
      <FocusScope
        contain
        restoreFocus={({ defaultTarget }) =>
          defaultTarget ?? (triggerRef.current?.isConnected ? triggerRef.current : true)
        }
      >
        {surfaceElement}
      </FocusScope>
    </>
  ) : (
    surfaceElement
  );

  return createPortal(
    <div ref={themeRef} className={cx('cn-root cn-portal-root', inDialog && 'cn-portal-root-modal')}>
      {content}
    </div>,
    portalHost,
  );
}

function PopoverDialogElement({
  surfaceRef,
  popoverProps,
  passthroughProps,
  style,
  className,
  dialogConfig,
  onClose,
}: {
  surfaceRef: RefObject<HTMLDivElement | null>;
  popoverProps: HTMLAttributes<HTMLElement>;
  passthroughProps: HTMLAttributes<HTMLDivElement>;
  style: HTMLAttributes<HTMLDivElement>['style'];
  className: string;
  dialogConfig: InternalDialogConfig;
  onClose: () => void;
}) {
  const { dialogProps, titleProps } = useDialog(
    {
      'aria-label': dialogConfig['aria-label'],
      'aria-describedby': dialogConfig['aria-describedby'],
    },
    surfaceRef,
  );
  const body =
    typeof dialogConfig.renderChildren === 'function'
      ? dialogConfig.renderChildren(onClose)
      : dialogConfig.renderChildren;

  return (
    <div
      {...mergeProps(popoverProps, passthroughProps, dialogProps)}
      ref={surfaceRef}
      style={style}
      className={className}
    >
      <DismissButton onDismiss={onClose} />
      {dialogConfig.title ? (
        <div className="cn-popover-head">
          <h2 {...titleProps} className="cn-popover-title">
            {dialogConfig.title}
          </h2>
          <IconButton icon="close" label={`Close ${dialogConfig.title}`} onClick={onClose} />
        </div>
      ) : null}
      <div className="cn-popover-body">{body}</div>
      <DismissButton onDismiss={onClose} />
    </div>
  );
}

type PopoverLabelProps =
  | {
      /** Visible heading that labels the panel via aria-labelledby. */
      title: string;
      /** Optional accessible name override. */
      'aria-label'?: string;
    }
  | {
      title?: string;
      /** Accessible name when no visible title heading is rendered. */
      'aria-label': string;
    };

export type PopoverProps<T extends HTMLElement = HTMLButtonElement> = PopoverLabelProps & {
  /** Spread these props and attach the ref to one real button. Compose any overlapping onClick handler. */
  trigger: (props: HTMLAttributes<T>, ref: RefObject<T | null>) => ReactElement;
  /** Panel content, or a render function receiving a close callback. */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Preferred placement relative to the trigger. Flips on viewport collision. Default: 'bottom start'. */
  placement?: Placement;
  /** Controlled visibility. Respond to onOpenChange to honor dismissal. */
  open?: boolean;
  /** Initial uncontrolled visibility. */
  defaultOpen?: boolean;
  /** Called when the popover opens or requests dismissal. */
  onOpenChange?: (open: boolean) => void;
  /** Optional description IDs for the dialog panel. */
  'aria-describedby'?: string;
  /** Extra class name applied to the popover surface. */
  className?: string;
};

/**
 * Anchored interactive dialog panel for compact forms, filters, links, or secondary actions.
 * Always modal: contains Tab focus, marks the background inert, locks page scroll, dismisses
 * on Escape or outside press, and restores focus to the trigger.
 */
export function Popover<T extends HTMLElement = HTMLButtonElement>({
  trigger,
  title,
  'aria-label': ariaLabel,
  children,
  placement = 'bottom start',
  open,
  defaultOpen,
  onOpenChange,
  'aria-describedby': ariaDescribedBy,
  className,
}: PopoverProps<T>) {
  const triggerRef = useRef<T>(null);
  const isSSR = useIsSSR();
  const state = useOverlayTriggerState({ isOpen: open, defaultOpen, onOpenChange });
  const { overlayProps } = useOverlayTrigger({ type: 'dialog' }, state, triggerRef);
  const visible = !isSSR && state.isOpen;

  const buttonProps: HTMLAttributes<T> = {
    'aria-haspopup': 'dialog',
    'aria-expanded': visible,
    'aria-controls': visible ? overlayProps.id : undefined,
    onClick: () => state.toggle(),
  };

  return (
    <>
      {trigger(buttonProps, triggerRef)}
      {visible ? (
        <PopoverSurfaceHost
          triggerRef={triggerRef}
          state={state}
          placement={placement}
          modal
          className={className}
          dialogConfig={{
            id: overlayProps.id,
            title,
            'aria-label': ariaLabel,
            'aria-describedby': ariaDescribedBy,
            renderChildren: children,
          }}
        >
          {null}
        </PopoverSurfaceHost>
      ) : null}
    </>
  );
}
