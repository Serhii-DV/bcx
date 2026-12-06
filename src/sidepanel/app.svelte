<script lang="ts">
import { SIDE_PANEL_TOUR_COMPLETE_KEY } from 'src/bandcamp/domain/storageKey';
import { isBandcampAlbumUrl } from 'src/bandcamp/domain/url/helper';
import { MessageType } from 'src/core/message';
import { storage } from 'src/core/shared';
import { Url } from 'src/core/url';
import { BcxSidePanel, BcxTour } from 'src/features/bcx/components';
import { sidePanelTourSteps } from 'src/features/bcx/constants/tourSteps';
import type { SidePanelHeader } from 'src/features/bcx/sidePanelHeader';
import type { SidePanelSection } from 'src/features/treeview/SidePanelSection';
import { console } from 'src/utils/console';
import { onCtrlShiftPlusKey } from 'src/utils/keyboard';
import { onMount } from 'svelte';
import {
  type ActiveBandcampTab,
  createActiveTabSidePanelData,
  getActiveBandcampTab,
  getActiveTabPageContext,
} from './services/activeTabTreeData';
import { shouldReloadActiveTab } from './services/activeTabUpdates';

let sidePanelSections: SidePanelSection[] | null = $state(null);
const emptySections: SidePanelSection[] = [];
let activeTab: ActiveBandcampTab | null = $state(null);
let activeBrowserTabId: number | undefined;
let errorMessage = $state('');
let isLoading = $state(true);
let hasCompletedSidePanelTour = $state(true);
let sidePanelTourStateLoaded = $state(false);
let sidePanelTourCompleted = $state(false);
let sidePanelTourVersion = $state(0);
let sectionLoadGeneration = 0;
let headerGeneration = 0;
let header: SidePanelHeader | null = $state(null);

onMount(() => {
  loadSidePanelSections();
  loadSidePanelTourState();

  const handleActivated = (info: chrome.tabs.OnActivatedInfo) => {
    if (info.tabId !== activeTab?.id) void loadSidePanelSections();
  };
  const handleUpdated = (
    tabId: number,
    changeInfo: chrome.tabs.OnUpdatedInfo,
    tab: chrome.tabs.Tab,
  ) => {
    const navigationUrls =
      sidePanelSections?.flatMap((section) => section.navigationUrls ?? []) ??
      [];
    if (
      // Chrome withholds the destination URL when a Bandcamp tab leaves a permitted host.
      (activeTab?.id === tabId &&
        changeInfo.status === 'complete' &&
        !tab.url) ||
      (!activeTab &&
        tabId === activeBrowserTabId &&
        (changeInfo.url || changeInfo.status === 'complete')) ||
      shouldReloadActiveTab(activeTab, tabId, changeInfo, navigationUrls)
    ) {
      void loadSidePanelSections();
    } else if (activeTab?.id === tabId) {
      if (changeInfo.url) activeTab = { ...activeTab, url: changeInfo.url };
      if (changeInfo.url || changeInfo.status === 'complete') {
        void refreshPageContext(activeTab);
      }
    }
  };

  chrome.tabs.onActivated.addListener(handleActivated);
  chrome.tabs.onUpdated.addListener(handleUpdated);
  chrome.storage.onChanged.addListener(handleStorageChanged);

  return () => {
    sectionLoadGeneration += 1;
    headerGeneration += 1;
    chrome.tabs.onActivated.removeListener(handleActivated);
    chrome.tabs.onUpdated.removeListener(handleUpdated);
    chrome.storage.onChanged.removeListener(handleStorageChanged);
  };
});

async function refreshPageContext(tab: ActiveBandcampTab) {
  const generation = ++headerGeneration;
  header = null;
  try {
    const context = await getActiveTabPageContext(tab);
    if (generation !== headerGeneration) return;
    header = context.header;
    if (
      sidePanelSections &&
      (context.releaseSection || !isBandcampAlbumUrl(Url.create(tab.url)))
    ) {
      sidePanelSections = [
        ...(context.releaseSection ? [context.releaseSection] : []),
        ...sidePanelSections.filter((section) => !section.releasePreview),
      ];
    }
  } catch (error) {
    console.warn('BCX: Failed to load page context:', error);
  }
}

async function loadSidePanelSections() {
  const generation = ++sectionLoadGeneration;
  const currentHeaderGeneration = ++headerGeneration;
  header = null;
  isLoading = true;
  errorMessage = '';

  try {
    const [tab, browserTabs] = await Promise.all([
      getActiveBandcampTab(),
      chrome.tabs.query({ active: true, currentWindow: true }),
    ]);
    if (generation !== sectionLoadGeneration) return;
    activeBrowserTabId = browserTabs[0]?.id;
    activeTab = tab;

    const data = await createActiveTabSidePanelData(tab);
    if (generation !== sectionLoadGeneration) return;
    sidePanelSections = data.sections;
    if (currentHeaderGeneration === headerGeneration) header = data.header;
  } catch (error) {
    if (generation !== sectionLoadGeneration) return;
    errorMessage =
      error instanceof Error ? error.message : 'Failed to load Music Explorer';
    sidePanelSections = null;
  } finally {
    if (generation === sectionLoadGeneration) isLoading = false;
  }
}

async function loadSidePanelTourState() {
  try {
    hasCompletedSidePanelTour =
      (await storage.getBooleanByKey(SIDE_PANEL_TOUR_COMPLETE_KEY)) ?? false;
  } catch (error) {
    console.warn('BCX: Failed to load side panel tour state:', error);
    hasCompletedSidePanelTour = false;
  } finally {
    sidePanelTourStateLoaded = true;
  }
}

function handleKeydown(event: KeyboardEvent) {
  onCtrlShiftPlusKey('x', event, () => {
    void toggleBrowserSidePanel();
  });
}

function handleStorageChanged(
  changes: Record<string, chrome.storage.StorageChange>,
  areaName: string,
) {
  if (areaName !== 'local' || !(SIDE_PANEL_TOUR_COMPLETE_KEY in changes)) {
    return;
  }

  const change = changes[SIDE_PANEL_TOUR_COMPLETE_KEY];
  if (change.newValue === true) {
    hasCompletedSidePanelTour = true;
    return;
  }

  hasCompletedSidePanelTour = false;
  sidePanelTourCompleted = false;
  sidePanelTourVersion += 1;
}

async function toggleBrowserSidePanel() {
  await chrome.runtime.sendMessage({
    type: MessageType.TOGGLE_SIDE_PANEL,
    tabId: activeTab?.id,
  });
}
</script>

<svelte:document onkeydown={handleKeydown} />

{#if sidePanelSections || !isLoading}
  <BcxSidePanel {header} sections={sidePanelSections ?? emptySections} defaultToDashboard={!activeTab} dashboardError={errorMessage} open={true} browserPanel={true} />
  {#if activeTab && sidePanelSections && sidePanelTourStateLoaded}
    {#key sidePanelTourVersion}
      <BcxTour
        steps={sidePanelTourSteps}
        autoStart={true}
        hasCompleted={hasCompletedSidePanelTour || sidePanelTourCompleted}
        completionStorageKey={SIDE_PANEL_TOUR_COMPLETE_KEY}
        onTourComplete={() => {
          sidePanelTourCompleted = true;
          console.log('Side panel tour completed');
        }}
        onTourSkipped={() => {
          sidePanelTourCompleted = true;
          console.log('Side panel tour skipped');
        }}
      />
    {/key}
  {/if}
{:else}
  <main class="bcx-sidepanel-empty">
    <div class="bcx-sidepanel-empty-content">
      <h1>Music Explorer</h1>
      <p>Loading active Bandcamp tab...</p>
    </div>
  </main>
{/if}

<style>
  .bcx-sidepanel-empty {
    align-items: center;
    background: rgb(31 41 55);
    color: #f9fafb;
    display: flex;
    min-height: 100vh;
    padding: 24px;
  }

  .bcx-sidepanel-empty-content {
    display: grid;
    gap: 8px;
  }

  .bcx-sidepanel-empty h1 {
    font-size: 1.25rem;
    font-weight: 600;
    margin: 0;
  }

  .bcx-sidepanel-empty p {
    color: #d1d5db;
    font-size: 0.875rem;
    line-height: 1.5;
    margin: 0;
  }
</style>
