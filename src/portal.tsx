import { useLayoutEffect, useState, type RefObject } from 'react';

export interface PortalHost {
  element: HTMLElement;
  key: number;
  modal: boolean;
}

/**
 * Resolves the portal host for an anchored floating surface.
 * Inside a native <dialog>, portals stay inside that dialog's top layer so they
 * escape inner scroll clipping without becoming inert behind the dialog.
 */
export function usePortalHost(triggerRef: RefObject<HTMLElement | null>): PortalHost | null {
  const [host, setHost] = useState<PortalHost | null>(null);
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger || !trigger.isConnected) return;
    const element = trigger.closest('dialog') ?? trigger.ownerDocument.body;
    const modal = element.tagName === 'DIALOG';
    setHost((current) =>
      current?.element === element ? current : { element, key: (current?.key ?? 0) + 1, modal },
    );
  });
  return host;
}

/**
 * Copies computed Canopy custom properties (--cn-*) and text direction from the
 * trigger element onto an open portal root, tracking live ancestor theme, brand,
 * density, style, direction, and color-scheme updates.
 */
export function usePortalThemeSync(
  triggerRef: RefObject<HTMLElement | null>,
  portalRef: RefObject<HTMLElement | null>,
  portalHost: HTMLElement,
  onSync?: () => void,
) {
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const portal = portalRef.current;
    if (!trigger || !portal) return;
    const ownerWindow = portalHost.ownerDocument.defaultView ?? window;
    const syncTheme = () => {
      if (!trigger.isConnected) return;
      const computed = ownerWindow.getComputedStyle(trigger);
      for (const property of Array.from(portal.style)) {
        if (property.startsWith('--cn-') && !computed.getPropertyValue(property)) {
          portal.style.removeProperty(property);
        }
      }
      for (const property of computed) {
        if (property.startsWith('--cn-')) {
          portal.style.setProperty(property, computed.getPropertyValue(property));
        }
      }
      portal.style.direction = computed.direction;
      onSync?.();
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    for (let ancestor: HTMLElement | null = trigger; ancestor; ancestor = ancestor.parentElement) {
      observer.observe(ancestor, {
        attributes: true,
        attributeFilter: ['class', 'style', 'data-theme', 'data-density', 'dir'],
      });
    }
    const media = ownerWindow.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', syncTheme);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', syncTheme);
    };
  }, [triggerRef, portalRef, portalHost, onSync]);
}
