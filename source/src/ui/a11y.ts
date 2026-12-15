/** Blurs the focused descendant before its container becomes hidden/inert. */
export function releaseFocus(root: HTMLElement): void {
  const active = document.activeElement;
  if (active instanceof HTMLElement && root.contains(active)) {
    active.blur();
  }
}
