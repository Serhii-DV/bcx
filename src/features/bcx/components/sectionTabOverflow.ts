export function getVisibleSectionTabIds(
  tabs: ReadonlyArray<{ id: string; width: number; keepVisible?: boolean }>,
  activeId: string,
  availableWidth: number,
  moreWidth: number,
  gap = 4,
): string[] {
  if (!tabs.length) return [];

  const totalWidth =
    tabs.reduce((total, tab) => total + tab.width, 0) + gap * (tabs.length - 1);
  if (totalWidth <= availableWidth) return tabs.map((tab) => tab.id);

  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];
  const requiredTabs = tabs.filter(
    (tab) => tab.id === active.id || tab.keepVisible,
  );
  const visible = new Set(requiredTabs.map((tab) => tab.id));
  let remaining =
    availableWidth -
    moreWidth -
    requiredTabs.reduce((total, tab) => total + tab.width + gap, 0);

  for (const tab of tabs) {
    if (visible.has(tab.id)) continue;
    if (tab.width + gap <= remaining) {
      visible.add(tab.id);
      remaining -= tab.width + gap;
    }
  }

  return tabs.filter((tab) => visible.has(tab.id)).map((tab) => tab.id);
}
