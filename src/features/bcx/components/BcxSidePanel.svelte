<script lang="ts">
import { X } from '@lucide/svelte';
import {
  FAN_LIBRARY_REVISION_KEY,
  isFanLibraryChange,
} from 'src/bandcamp/domain/fanData/protocol';
import {
  FAN_SYNC_JOB_KEY,
  type FanSyncJob,
  syncJobStorage,
} from 'src/bandcamp/domain/fanData/sync';
import { MUSIC_LIBRARY_REVISION_KEY } from 'src/bandcamp/domain/storage/musicLibraryProtocol';
import { BANDCAMP_HISTORY_ENABLED_KEY, History } from 'src/core/history';
import type { SidePanelHeader } from 'src/features/bcx/sidePanelHeader';
import type { SidePanelSection } from 'src/features/treeview/SidePanelSection';
import { RELEASE_CALENDAR_ID } from 'src/features/treeview/sections/ReleaseCalendarSection';
import { TreeData } from 'src/features/treeview/TreeData';
import {
  hasItemPreview,
  TREE_ITEM_LAYOUT,
  type TreeItem,
} from 'src/features/treeview/TreeItem';
import { buildBreadcrumbItems, isNode } from 'src/features/treeview/utils';
import {
  ICON_DATABASE,
  ICON_DISC,
  ICON_HEADPHONES,
  ICON_HISTORY,
  ICON_INFO,
  ICON_LAYOUT_DASHBOARD,
  ICON_MIC,
  ICON_REFRESH_CCW,
} from 'src/features/treeview/utils/icon';
import { getErrorMessage } from 'src/utils/getErrorMessage';
import { onMount, tick, untrack } from 'svelte';
import * as Sidebar from '$lib/components/ui/sidebar/index.js';
import {
  createPinnedPage,
  type PinnedPage,
  samePinnedPage,
} from '../pinnedNavigation';
import { pinnedPageFromItem } from '../pinnedPage';
import { getItemPreviewId, getItemPreviewLabel } from '../stores/itemPreview';
import { pinnedNavigation } from '../stores/pinnedNavigation';
import { watchLocalCalendarDay } from '../watchLocalCalendarDay';
import BcxActivityLog from './BcxActivityLog.svelte';
import BcxBandPanel from './BcxBandPanel.svelte';
import BcxBandPreview from './BcxBandPreview.svelte';
import BcxDashboard from './BcxDashboard.svelte';
import BcxDrawerButton from './BcxDrawerButton.svelte';
import BcxExtensionInfo from './BcxExtensionInfo.svelte';
import BcxFanDataSync from './BcxFanDataSync.svelte';
import BcxFilteredCatalog from './BcxFilteredCatalog.svelte';
import BcxHistoryPrivacy from './BcxHistoryPrivacy.svelte';
import BcxItemPreviewPanel from './BcxItemPreviewPanel.svelte';
import BcxMainNavigation from './BcxMainNavigation.svelte';
import BcxPanelHeading from './BcxPanelHeading.svelte';
import BcxPinnedPage from './BcxPinnedPage.svelte';
import BcxReleasePreview from './BcxReleasePreview.svelte';
import BcxRootSectionTabs from './BcxRootSectionTabs.svelte';
import BcxStoragePanel from './BcxStoragePanel.svelte';
import BcxTreeBreadcrumb from './BcxTreeBreadcrumb.svelte';
import BcxTreeBrowser from './BcxTreeBrowser.svelte';
import BcxTreeBrowserFilter from './BcxTreeBrowserFilter.svelte';
import {
  fanReleaseFilterCategories,
  followingBandFilterCategories,
} from './catalogFilters';

interface Props {
  sections: SidePanelSection[];
  header?: SidePanelHeader | null;
  open?: boolean;
  browserPanel?: boolean;
  defaultToDashboard?: boolean;
  dashboardError?: string;
  onToggle?: () => void;
  onClose?: () => void;
}

let {
  sections,
  open = false,
  browserPanel = false,
  defaultToDashboard = false,
  dashboardError = '',
  onToggle = () => {},
  onClose = () => {},
}: Props = $props();
let sectionsContainer: HTMLDivElement;
let mainNavigation = $state<BcxMainNavigation>();
let hoverExpanded = $state(false);
let navigationOverlay = $state(true);
let navigationOverride = $state<boolean | null>(null);
const navigationExpanded = $derived(
  (navigationOverride ?? !navigationOverlay) || hoverExpanded,
);

$effect(() => {
  navigationOverlay;
  navigationOverride = null;
  hoverExpanded = false;
});

function setNavigationExpanded(expanded: boolean) {
  hoverExpanded = false;
  navigationOverride = expanded;
}
const mainContentId = $props.id();
let historyEnabled = $state<boolean>();
let sectionTreeDataById: Record<string, TreeData> = $state({});
let releaseVisitedById: Record<string, boolean> = $state({});
let requestedPreviewSections = $state<Record<string, boolean>>({});
let openedPreviews = $state<
  { id: string; item: TreeItem; pinnedPage?: PinnedPage }[]
>([]);
let previewVisitedById: Record<string, boolean> = $state({});
let closedPageSectionIds = $state<string[]>([]);
const additionalPreviews = $derived(
  openedPreviews.filter(({ item }) => !findPagePreviewSection(item)),
);

const navigationPreviews = $derived(
  additionalPreviews.filter(({ item }) => !findPin(pinnedPageFromItem(item))),
);

function findPin(page?: PinnedPage): PinnedPage | undefined {
  return page
    ? $pinnedNavigation.items.find((pin) => samePinnedPage(pin, page))
    : undefined;
}

function pageForSection(section: SidePanelSection): PinnedPage | undefined {
  if (section.releasePreview) return pinnedPageFromItem(section.releasePreview);
  if (!section.id.startsWith('band-')) return undefined;
  for (const url of section.navigationUrls ?? []) {
    const page = createPinnedPage(
      url,
      section.label,
      undefined,
      Number(section.id.slice('band-'.length)),
      section.image,
    );
    if (page?.kind === 'band') return page;
  }
  return undefined;
}

function isPagePreviewSection(section: SidePanelSection): boolean {
  return !!section.releasePreview || section.id.startsWith('band-');
}

function findPagePreviewSection(item: TreeItem): SidePanelSection | undefined {
  const id = getItemPreviewId(item);
  return sections.find((section) =>
    section.releasePreview
      ? getItemPreviewId(section.releasePreview) === id
      : !!item.bandPreview &&
        section.id.startsWith('band-') &&
        (section.id === `band-${item.bandPreview.id}` ||
          section.navigationUrls?.some(
            (url) => getItemPreviewId({ href: url }) === id,
          )),
  );
}

function keepPreview(item: TreeItem, pinnedPage?: PinnedPage): string {
  const id = `__preview__${getItemPreviewId(item)}`;
  const existing = openedPreviews.find((preview) => preview.id === id);
  if (!existing) openedPreviews = [...openedPreviews, { id, item, pinnedPage }];
  else if (pinnedPage && existing.pinnedPage)
    openedPreviews = openedPreviews.map((preview) =>
      preview.id === id ? { ...preview, pinnedPage } : preview,
    );
  const pageSection = findPagePreviewSection(item);
  if (pageSection)
    closedPageSectionIds = closedPageSectionIds.filter(
      (id) => id !== pageSection.id,
    );
  return pageSection?.id ?? id;
}

async function closePreview(id: string) {
  const destinations = navigationSections.filter(
    (section) => 'onClose' in section && !!section.onClose,
  );
  const index = destinations.findIndex((section) => section.id === id);
  const pageSection = sections.find((section) => section.id === id);
  if (pageSection) {
    closedPageSectionIds = [...closedPageSectionIds, id];
    openedPreviews = openedPreviews.filter(
      ({ item }) => findPagePreviewSection(item)?.id !== id,
    );
  } else {
    openedPreviews = openedPreviews.filter((preview) => preview.id !== id);
  }
  delete previewVisitedById[id];
  const remaining = destinations.filter((section) => section.id !== id);
  const next = remaining[Math.min(index, remaining.length - 1)];
  if (selectedSectionId === id) selectedSectionId = next?.id ?? dashboardTabId;
  await tick();
  mainNavigation?.focusSelected();
}

function openItem(item: TreeItem): string {
  const id = keepPreview(item);
  selectedSectionId = id;
  return id;
}

const selectedPinId = $derived.by(() => {
  const section = sections.find((section) => section.id === selectedSectionId);
  const preview = openedPreviews.find(({ id }) => id === selectedSectionId);
  return findPin(
    section ? pageForSection(section) : pinnedPageFromItem(preview?.item),
  )?.id;
});

function previewPinnedPage(page: PinnedPage): string {
  const item: TreeItem = {
    href: page.url,
    entityId: page.entityId,
    label: `${page.artistName ? `${page.artistName} - ` : ''}${page.title}`,
    image:
      page.image ??
      (page.kind === 'band'
        ? ICON_MIC
        : page.kind === 'track'
          ? ICON_HEADPHONES
          : ICON_DISC),
    bandPreview:
      page.kind === 'band'
        ? {
            id: page.entityId,
            name: page.title,
            url: page.url,
            image: page.image,
            cached: false,
          }
        : undefined,
  };
  return keepPreview(item, page);
}

function usesToolbarNavigation(section: SidePanelSection): boolean {
  return (
    section.rootNavigation === 'tabs' &&
    [
      'History',
      'Wishlist',
      'Collection',
      'Release Calendar',
      'Following Bands',
      'Following Genres',
    ].includes(section.label)
  );
}

function usesFilterNavigation(section: SidePanelSection): boolean {
  return (
    (section.rootNavigation === 'tabs' && section.id.startsWith('band-')) ||
    usesToolbarNavigation(section)
  );
}

const primaryTabLabels: Readonly<Partial<Record<string, string>>> = {
  history: 'All',
  [RELEASE_CALENDAR_ID]: 'Upcoming',
  wishlist: 'Releases',
  collection: 'Releases',
  'following-bands': 'Latest added',
  'following-genres': 'All',
};

let sectionLoadingById: Record<string, boolean> = $state({});
let sectionErrorById: Record<string, string> = $state({});
let sectionRootPathById: Record<string, string | null> = $state({});
const infoTabId = '__extension-info__';
const dashboardTabId = '__dashboard__';
const storageTabId = '__storage__';
const syncTabId = '__fan-sync__';
const activityTabId = '__activity-log__';
function viewActivity() {
  selectedSectionId = activityTabId;
}
async function openDashboardSection(id: string) {
  selectedSectionId = id;
  await tick();
  mainNavigation?.focusSelected();
}
let selectedSectionId = $state('');
const defaultSectionId = $derived(
  defaultToDashboard
    ? dashboardTabId
    : (sections.find((section) => section.defaultOpen)?.id ??
        sections[0]?.id ??
        dashboardTabId),
);
let fanSyncJob = $state<FanSyncJob>();
let fanSyncError = $state('');
const hasFanSync = $derived(sections.some((section) => !!section.fanSync));
const syncAccount = $derived(
  sections.find((section) => section.fanSync?.account)?.fanSync?.account,
);
const accountSyncJob = $derived(
  syncAccount && fanSyncJob?.account.fanId === syncAccount.fanId
    ? fanSyncJob
    : undefined,
);
let sectionFilterQueryById: Record<string, string> = $state({});
let sectionVisibleCountById: Record<string, number> = $state({});
let sectionTotalCountById: Record<string, number> = $state({});
let currentSections: SidePanelSection[] | null = null;
let sectionLoadGeneration = 0;
const sectionRequests = new Map<string, number>();

const sectionTitles: Record<string, string> = {
  Collection: 'Browse releases in your Bandcamp collection.',
  Wishlist: 'Browse releases saved to your Bandcamp wishlist.',
  History: 'Revisit Bandcamp pages from your browser history.',
  'Release Calendar':
    'Browse upcoming and recently released music saved by BCX.',
  'Following Bands': 'Browse artists and labels you follow on Bandcamp.',
  'Following Genres': 'Browse genres you follow on Bandcamp.',
};

function getSectionTitle(section: SidePanelSection): string {
  if (section.releasePreview)
    return `View release information for ${section.label}.`;
  if (section.id.startsWith('band-'))
    return `Browse releases and artist or label information for ${section.label}.`;
  if (section.id.startsWith('fan-'))
    return `Browse the collection and wishlist of ${section.label.replace(/^Fan: /, '')}.`;
  return sectionTitles[section.label] ?? `Browse ${section.label}.`;
}

const navigationSections = $derived([
  {
    id: dashboardTabId,
    label: 'Dashboard',
    image: ICON_LAYOUT_DASHBOARD,
    title: 'Return to your 10 most recently visited bands and releases.',
  },
  ...sections
    .filter(
      (section) =>
        !closedPageSectionIds.includes(section.id) &&
        !findPin(pageForSection(section)),
    )
    .map((section) => ({
      ...section,
      title: getSectionTitle(section),
      loaded: !!sectionTreeDataById[section.id],
      loading: !!sectionLoadingById[section.id],
      error: sectionErrorById[section.id],
      onClose: isPagePreviewSection(section)
        ? () => void closePreview(section.id)
        : undefined,
    })),
  ...navigationPreviews.map(({ id, item }) => ({
    id,
    label: getItemPreviewLabel(item),
    image:
      item.image ??
      item.bandPreview?.image ??
      item.previewImage ??
      (item.bandPreview
        ? ICON_MIC
        : item.previewInformation?.releaseType === 'Track'
          ? ICON_HEADPHONES
          : ICON_DISC),
    title: `View ${getItemPreviewLabel(item)}.\n${getItemPreviewId(item)}`,
    onClose: () => void closePreview(id),
  })),
]);
const navigationTools = $derived([
  ...(hasFanSync
    ? [
        {
          id: syncTabId,
          label: 'Sync',
          image: ICON_REFRESH_CCW,
          title: 'Sync your saved Bandcamp data and view sync progress.',
        },
      ]
    : []),
  {
    id: storageTabId,
    label: 'Storage',
    image: ICON_DATABASE,
    title: 'View extension storage usage, saved data, and daily history.',
  },
  {
    id: activityTabId,
    label: 'Activity log',
    image: ICON_HISTORY,
    title: 'View extension process progress, outcomes, and recent logs.',
  },
  {
    id: infoTabId,
    label: 'Extension Info',
    image: ICON_INFO,
    title: 'Learn about BCX features and keyboard shortcuts.',
  },
]);
const selectedNavigationSection = $derived(
  [...navigationSections, ...navigationTools, ...sections].find(
    (section) => section.id === selectedSectionId,
  ),
);
const selectedSectionHasNavigationHeader = $derived(
  sections.some(
    (section) =>
      section.id === selectedSectionId &&
      usesToolbarNavigation(section) &&
      !!sectionTreeDataById[section.id],
  ),
);
const selectedBandHasHeading = $derived(
  selectedNavigationSection?.id.startsWith('band-') &&
    !!sectionTreeDataById[selectedSectionId],
);
const navigationSyncStatus = $derived(
  hasFanSync
    ? fanSyncError || accountSyncJob?.state === 'error'
      ? 'error'
      : fanSyncJob?.state === 'running'
        ? 'running'
        : undefined
    : undefined,
);

function getTreeDataForSection(section: SidePanelSection): TreeData {
  return sectionTreeDataById[section.id] ?? new TreeData();
}

function containsPreviewItems(items: TreeItem[]): boolean {
  return items.some(
    (item) =>
      hasItemPreview(item) ||
      item.itemPreview ||
      item.releasePreview ||
      !!item.aboutProfile ||
      !!item.loadChildren ||
      (item.children && containsPreviewItems(item.children)),
  );
}

const showPreview = $derived.by(() => {
  if (requestedPreviewSections[selectedSectionId]) return true;
  if (additionalPreviews.some((preview) => preview.id === selectedSectionId))
    return false;
  const section = sections.find((section) => section.id === selectedSectionId);
  if (!section || section.label === 'Following Genres') return false;
  if (section.releasePreview) return false;
  const data = sectionTreeDataById[section.id];
  return data ? containsPreviewItems(data.items) : true;
});

function getRootPathForSection(section: SidePanelSection): string | null {
  return sectionRootPathById[section.id] ?? null;
}

function setRootPathForSection(section: SidePanelSection, path: string | null) {
  sectionRootPathById = {
    ...sectionRootPathById,
    [section.id]: path,
  };
}

function isSectionLoading(section: SidePanelSection): boolean {
  return sectionLoadingById[section.id] ?? false;
}

function getBreadcrumbItemsForSection(section: SidePanelSection): TreeItem[] {
  const rootPath = getRootPathForSection(section);

  if (!rootPath) {
    return [];
  }

  return buildBreadcrumbItems(getTreeDataForSection(section).items, rootPath);
}

function startsInTreeLayout(section: SidePanelSection): boolean {
  return getTreeDataForSection(section).layout === TREE_ITEM_LAYOUT.TREE;
}

function hasRootItemsWithChildren(section: SidePanelSection): boolean {
  return getTreeDataForSection(section).items.some(isNode);
}

function shouldShowBreadcrumb(section: SidePanelSection): boolean {
  return !startsInTreeLayout(section) && hasRootItemsWithChildren(section);
}

async function loadSectionTreeData(section: SidePanelSection, force = false) {
  if (section.releasePreview) return;
  if (section.id === 'history' && !historyEnabled) return;
  if (
    !force &&
    (sectionTreeDataById[section.id] || sectionLoadingById[section.id])
  ) {
    return;
  }

  sectionErrorById = { ...sectionErrorById, [section.id]: '' };
  const loadGeneration = sectionLoadGeneration;
  const request = (sectionRequests.get(section.id) ?? 0) + 1;
  sectionRequests.set(section.id, request);
  sectionLoadingById = {
    ...sectionLoadingById,
    [section.id]: true,
  };

  try {
    const sectionTreeData = await section.createTreeData();

    if (
      loadGeneration !== sectionLoadGeneration ||
      sectionRequests.get(section.id) !== request
    ) {
      return;
    }

    sectionTreeDataById = {
      ...sectionTreeDataById,
      [section.id]: sectionTreeData,
    };
  } catch (error) {
    if (
      loadGeneration === sectionLoadGeneration &&
      sectionRequests.get(section.id) === request
    ) {
      if (section.id === RELEASE_CALENDAR_ID) {
        const next = { ...sectionTreeDataById };
        delete next[section.id];
        sectionTreeDataById = next;
      }
      sectionErrorById = {
        ...sectionErrorById,
        [section.id]:
          error instanceof Error ? error.message : 'Failed to load section',
      };
    }
  } finally {
    if (
      loadGeneration === sectionLoadGeneration &&
      sectionRequests.get(section.id) === request
    ) {
      sectionLoadingById = {
        ...sectionLoadingById,
        [section.id]: false,
      };
    }
  }
}

onMount(() => {
  let mounted = true;
  const initializeHistoryAccess = (enabled: boolean) => {
    if (mounted && historyEnabled === undefined) historyEnabled = enabled;
  };
  const pending = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let jobReadGeneration = 0;
  const refreshSyncJob = async () => {
    const generation = ++jobReadGeneration;
    try {
      const job = await syncJobStorage().getByKey<FanSyncJob>(FAN_SYNC_JOB_KEY);
      if (generation === jobReadGeneration) {
        fanSyncJob = job;
        fanSyncError = '';
      }
    } catch (reason) {
      if (generation === jobReadGeneration)
        fanSyncError = getErrorMessage(reason, 'Could not read sync status.');
    }
  };
  void refreshSyncJob();
  const changed = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area === 'local' && BANDCAMP_HISTORY_ENABLED_KEY in changes) {
      historyEnabled = changes[BANDCAMP_HISTORY_ENABLED_KEY]?.newValue === true;
      if (!historyEnabled) {
        sectionRequests.delete('history');
        const next = { ...sectionTreeDataById };
        delete next.history;
        sectionTreeDataById = next;
        sectionLoadingById = { ...sectionLoadingById, history: false };
      }
    }
    const musicChanged =
      area === 'session' && MUSIC_LIBRARY_REVISION_KEY in changes;
    const fanValue =
      area === 'session'
        ? changes[FAN_LIBRARY_REVISION_KEY]?.newValue
        : undefined;
    const fanChanged = isFanLibraryChange(fanValue) ? fanValue : undefined;
    if (area !== 'local' && !musicChanged && !fanChanged) return;
    if (area === 'local' && FAN_SYNC_JOB_KEY in changes) void refreshSyncJob();
    for (const section of sections) {
      const account = section.fanSync?.account ?? section.fanAccount;
      if (
        (musicChanged &&
          (section.id === RELEASE_CALENDAR_ID ||
            (section.fanSync &&
              section.fanSync.dataset !== 'following-genres'))) ||
        (fanChanged &&
          (!account || account.fanId === fanChanged.fanId) &&
          (section.fanSync
            ? fanChanged.datasets.includes(section.fanSync.dataset)
            : !!section.fanAccount))
      )
        pending.add(section.id);
    }
    if (!pending.size) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      for (const section of sections) {
        if (
          pending.has(section.id) &&
          (sectionTreeDataById[section.id] ||
            sectionLoadingById[section.id] ||
            selectedSectionId === section.id)
        ) {
          void loadSectionTreeData(section, true);
        }
      }
      pending.clear();
    }, 100);
  };
  chrome.storage.onChanged.addListener(changed);
  void History.isEnabled().then(initializeHistoryAccess, () =>
    initializeHistoryAccess(false),
  );
  return () => {
    mounted = false;
    sectionLoadGeneration++;
    jobReadGeneration++;
    clearTimeout(timer);
    chrome.storage.onChanged.removeListener(changed);
  };
});

$effect(() => {
  const section = sections.find(({ id }) => id === RELEASE_CALENDAR_ID);
  if (!section) return;

  return watchLocalCalendarDay(() => {
    if (
      selectedSectionId === RELEASE_CALENDAR_ID ||
      sectionLoadingById[RELEASE_CALENDAR_ID] ||
      sectionTreeDataById[RELEASE_CALENDAR_ID]
    ) {
      void loadSectionTreeData(section, true);
    }
  });
});

function handleSectionFilterArrowDown() {
  sectionsContainer
    ?.querySelector<HTMLElement>(
      '[data-bcx-main-section]:not([hidden]) .tree-item',
    )
    ?.focus();
}

function focusSelectedSection() {
  if (
    sectionsContainer?.contains(document.activeElement) &&
    document.activeElement?.classList.contains('tree-item')
  )
    return;
  mainNavigation?.focusSelected();
}

$effect(() => {
  if (sections === currentSections) {
    return;
  }

  const previousReleaseId = currentSections?.find(
    (section) => section.releasePreview,
  )?.id;
  const releaseSection = sections.find((section) => section.releasePreview);
  const previousCatalogSections = currentSections?.filter(
    (section) => !section.releasePreview,
  );
  const catalogSections = sections.filter((section) => !section.releasePreview);
  const catalogUnchanged =
    previousCatalogSections?.length === catalogSections.length &&
    catalogSections.every(
      (section, index) => section === previousCatalogSections?.[index],
    );
  currentSections = sections;
  closedPageSectionIds = [];
  if (catalogUnchanged) {
    if (selectedSectionId === previousReleaseId) {
      selectedSectionId = releaseSection?.id ?? defaultSectionId;
    }
    return;
  }
  if (
    selectedSectionId !== dashboardTabId &&
    !selectedSectionId.startsWith('__preview__') &&
    releaseSection &&
    releaseSection.id !== previousReleaseId
  ) {
    selectedSectionId = releaseSection.id;
  } else if (
    selectedSectionId !== dashboardTabId &&
    selectedSectionId !== infoTabId &&
    selectedSectionId !== storageTabId &&
    selectedSectionId !== activityTabId &&
    !selectedSectionId.startsWith('__preview__') &&
    !(selectedSectionId === syncTabId && hasFanSync) &&
    !sections.some((section) => section.id === selectedSectionId)
  ) {
    selectedSectionId = defaultSectionId;
  }
  sectionLoadGeneration += 1;
  sectionTreeDataById = {};
  releaseVisitedById = {};
  requestedPreviewSections = {};
  sectionLoadingById = {};
  sectionErrorById = {};
  sectionRootPathById = {};
  sectionFilterQueryById = Object.fromEntries(
    sections.map((section) => [section.id, '']),
  );
});

$effect(() => {
  const preview = openedPreviews.find(
    (preview) => preview.id === selectedSectionId,
  );
  if (preview) {
    const pageSection = findPagePreviewSection(preview.item);
    if (pageSection) selectedSectionId = pageSection.id;
    else previewVisitedById[preview.id] = true;
  }
  const section = sections.find((section) => section.id === selectedSectionId);
  if (section) {
    if (section.id === 'history' && !historyEnabled) return;
    if (section.releasePreview) releaseVisitedById[section.id] = true;
    untrack(() => void loadSectionTreeData(section));
  }
});

let activatedPageSectionId = '';
$effect(() => {
  const section = defaultToDashboard
    ? undefined
    : sections.find((section) => section.defaultOpen);
  const id = section?.id ?? '';
  if (id === activatedPageSectionId) return;
  activatedPageSectionId = id;
  if (section) selectedSectionId = section.id;
});

// Focus the selected navigation section when the panel opens.
$effect(() => {
  if (open) {
    // Use setTimeout to ensure DOM is ready
    const timeout = setTimeout(focusSelectedSection, 100);
    return () => clearTimeout(timeout);
  }
});
</script>

{#snippet closeAction()}
  <Sidebar.MenuButton class="bcx-side-panel-close-button" aria-label="Close BCX side panel" title="Close side panel" onclick={onClose}>
    <X size={16} aria-hidden="true" />
  </Sidebar.MenuButton>
{/snippet}

{#snippet sectionHeading(section: { label: string; image?: string; title?: string }, inline = false)}
  <BcxPanelHeading {...section} {inline} leadingActions={!browserPanel && !navigationExpanded ? closeAction : undefined} />
{/snippet}

<div
  id="bcx-side-panel"
  class="bcx-side-panel-shell {open ? 'open' : ''} {browserPanel ? 'browser-panel' : ''}"
>
  <div class="bcx-side-panel-content fixed inset-y-0 left-0 z-[999998] backdrop-blur-md font-medium text-white dark:text-white transition-opacity duration-400">
    <div class="flex h-full flex-col">
      <!-- Content -->
      <div class="bcx-panel-body">
        <div class="bcx-panel-body">

          <div bind:this={sectionsContainer} class="bcx-sections">
            <Sidebar.Provider class="bcx-panel-body bcx-main-layout" open={navigationExpanded} bind:overlay={navigationOverlay} onOpenChange={setNavigationExpanded}>
              <BcxMainNavigation
                bind:this={mainNavigation}
                bind:hoverExpanded
                sections={navigationSections}
                tools={navigationTools}
                bind:value={selectedSectionId}
                contentId={mainContentId}
                syncStatus={navigationSyncStatus}
                headerActions={browserPanel ? undefined : closeAction}
                onPinPreview={previewPinnedPage}
                {selectedPinId}
              />
              <div class="bcx-panel-body">
              {#if !selectedSectionHasNavigationHeader && !selectedNavigationSection?.id.startsWith('__preview__') && !selectedNavigationSection?.id.startsWith('album-') && !selectedNavigationSection?.id.startsWith('track-') && !selectedBandHasHeading && (selectedNavigationSection || (!browserPanel && !navigationExpanded))}
                {#if selectedNavigationSection}
                  {@render sectionHeading(selectedNavigationSection)}
                {:else}
                  {@render closeAction()}
                {/if}
              {/if}
              <BcxItemPreviewPanel sectionId={selectedSectionId} visible={showPreview} onOpen={openItem} onShowPreview={() => (requestedPreviewSections[selectedSectionId] = true)}>
              <div id={`${mainContentId}-${dashboardTabId}`} data-bcx-main-section role="region" aria-label="Dashboard" hidden={selectedSectionId !== dashboardTabId} class="bcx-tab-content bcx-info-scroll">
                {#if selectedSectionId === dashboardTabId}
                  <BcxDashboard
                    errorMessage={dashboardError}
                    {historyEnabled}
                    onViewReleaseCalendar={sections.some(({ id }) => id === RELEASE_CALENDAR_ID) ? () => openDashboardSection(RELEASE_CALENDAR_ID) : undefined}
                    onViewHistory={sections.some(({ id }) => id === 'history') ? () => openDashboardSection('history') : undefined}
                  />
                {/if}
              </div>
              {#each additionalPreviews as preview (preview.id)}
                <div id={`${mainContentId}-${preview.id}`} data-bcx-main-section role="region" aria-label={getItemPreviewLabel(preview.item)} hidden={selectedSectionId !== preview.id} class="bcx-tab-content">
                  {#if previewVisitedById[preview.id]}
                    {#if preview.pinnedPage}
                      <BcxPinnedPage page={preview.pinnedPage} leadingActions={!browserPanel && !navigationExpanded ? closeAction : undefined} />
                    {:else if preview.item.bandPreview}
                      <BcxBandPreview band={preview.item.bandPreview} leadingActions={!browserPanel && !navigationExpanded ? closeAction : undefined} />
                    {:else}
                      <BcxReleasePreview item={preview.item} leadingActions={!browserPanel && !navigationExpanded ? closeAction : undefined} />
                    {/if}
                  {/if}
                </div>
              {/each}
              {#each sections as section (section.id)}
                {#snippet panelHeading()}
                  {@render sectionHeading({ label: section.label, image: section.image, title: getSectionTitle(section) }, true)}
                {/snippet}
                <div id={`${mainContentId}-${section.id}`} data-bcx-main-section role="region" aria-label={section.label} hidden={selectedSectionId !== section.id} class="bcx-tab-content">
                  {#if section.fanSync && (fanSyncJob?.state === 'running' || accountSyncJob?.state === 'error')}
                    <div class="bcx-sync-indicator" role={accountSyncJob?.state === 'error' ? 'alert' : 'status'}>
                      <span>{accountSyncJob?.state === 'error' ? 'Sync needs attention.' : 'Sync in progress…'}</span>
                      <button onclick={() => (selectedSectionId = syncTabId)}>View sync</button>
                    </div>
                  {/if}
                  {#if section.fanSync}
                    {#if sectionErrorById[section.id]}<p role="alert" class="bcx-section-content">{sectionErrorById[section.id]}</p>{/if}
                  {/if}
                  {#if section.id === 'history' && !historyEnabled}
                    {#if selectedSectionId === section.id && historyEnabled === false}
                      <div class="bcx-section-content"><BcxHistoryPrivacy enabled={false} /></div>
                    {/if}
                  {:else if section.releasePreview}
                    {#if releaseVisitedById[section.id]}
                      <BcxReleasePreview item={section.releasePreview} leadingActions={!browserPanel && !navigationExpanded ? closeAction : undefined} />
                    {/if}
                  {:else if sectionTreeDataById[section.id] || selectedSectionId === section.id}
                    {#if section.rootNavigation === 'tabs' && sectionTreeDataById[section.id]}
                      {@const treeData = sectionTreeDataById[section.id]}
                      {@const dataset = section.fanSync?.dataset}
                      {@const sortBands = dataset === 'following-bands'}
                      {@const primaryLabel = primaryTabLabels[dataset ?? section.id]}
                      {@const primaryRoot = primaryLabel ? treeData.items.find((item) => item.label === primaryLabel) : undefined}
                      {@const sectionTabOverrides = primaryRoot?.path ? {
                        [primaryRoot.path]: {
                          label: section.label,
                          image: section.image,
                          count: primaryRoot.childrenCount ?? primaryRoot.children?.length ?? 0,
                          keepLabelAndCount: true,
                        },
                      } : undefined}
                      {@const catalogNavigation = {
                        heading: sectionTabOverrides || !usesToolbarNavigation(section) ? undefined : panelHeading,
                        leadingActions: sectionTabOverrides && !browserPanel && !navigationExpanded ? closeAction : undefined,
                        sectionTabOverrides,
                      }}
                      {#if sortBands || dataset === 'wishlist' || dataset === 'collection'}
                        <BcxFilteredCatalog
                          {treeData}
                          categories={sortBands ? followingBandFilterCategories : fanReleaseFilterCategories}
                          {sortBands}
                          label={`${section.label} sections`}
                          initialSelectedHref={section.initialSelectedHref}
                          {...catalogNavigation}
                          navigationInFilter
                          navigationInToolbar
                          compactWhenOverflowing
                          countBadges
                          responsiveSidebar
                        />
                      {:else if section.fanSync || section.fanAccount || section.id === RELEASE_CALENDAR_ID}
                        <BcxRootSectionTabs {treeData} label={`${section.label} sections`} initialSelectedHref={section.initialSelectedHref} {...catalogNavigation} navigationInFilter={usesFilterNavigation(section)} navigationInToolbar={usesToolbarNavigation(section)} compactWhenOverflowing={usesToolbarNavigation(section)} countBadges={usesToolbarNavigation(section)} responsiveSidebar={true} />
                      {:else}
                      {#key sectionTreeDataById[section.id]}
                        {#if section.id.startsWith('band-')}
                          <BcxBandPanel treeData={sectionTreeDataById[section.id]} initialSelectedHref={section.initialSelectedHref} navigationInFilter={true} leadingActions={!browserPanel && !navigationExpanded ? closeAction : undefined} />
                        {:else}
                          <BcxRootSectionTabs {treeData} label={`${section.label} sections`} initialSelectedHref={section.initialSelectedHref} {...catalogNavigation} navigationInFilter={usesFilterNavigation(section)} navigationInToolbar={usesToolbarNavigation(section)} compactWhenOverflowing={usesToolbarNavigation(section)} countBadges={usesToolbarNavigation(section)} responsiveSidebar={true} />
                        {/if}
                      {/key}
                      {/if}
                    {:else}
                      <BcxTreeBrowserFilter
                        bind:value={sectionFilterQueryById[section.id]}
                        suggestions={getTreeDataForSection(section).filterSuggestions}
                        visibleCount={sectionVisibleCountById[section.id]}
                        totalCount={sectionTotalCountById[section.id]}
                        onArrowDown={handleSectionFilterArrowDown}
                      />
                      <div class="bcx-section-tree-browser">
                        {#if shouldShowBreadcrumb(section)}
                          <BcxTreeBreadcrumb
                            items={getBreadcrumbItemsForSection(section)}
                            currentPath={getRootPathForSection(section)}
                            onNavigate={(path) => setRootPathForSection(section, path)}
                          />
                        {/if}
                        {#if sectionErrorById[section.id]}
                          <p role="alert" class="bcx-section-content">{sectionErrorById[section.id]}</p>
                        {:else}
                          <BcxTreeBrowser
                            treeData={getTreeDataForSection(section)}
                            isLoading={isSectionLoading(section)}
                            filterQuery={sectionFilterQueryById[section.id] ?? ''}
                            bind:visibleCount={sectionVisibleCountById[section.id]}
                            bind:totalCount={sectionTotalCountById[section.id]}
                            bind:rootPath={sectionRootPathById[section.id]}
                            showBreadcrumb={false}
                            showFilter={false}
                            initialSelectedHref={section.initialSelectedHref}
                            nativeTabNavigation={showPreview}
                          />
                        {/if}
                      </div>
                    {/if}
                  {/if}
                </div>
              {/each}

              {#if hasFanSync}
                <div id={`${mainContentId}-${syncTabId}`} data-bcx-main-section role="region" aria-label="Sync" hidden={selectedSectionId !== syncTabId} class="bcx-tab-content bcx-info-scroll">
                  <BcxFanDataSync account={syncAccount} job={fanSyncJob} jobReadError={fanSyncError} onViewLog={viewActivity} />
                </div>
              {/if}

              <div id={`${mainContentId}-${storageTabId}`} data-bcx-main-section role="region" aria-label="Storage" hidden={selectedSectionId !== storageTabId} class="bcx-tab-content">
                {#if selectedSectionId === storageTabId}<BcxStoragePanel onViewLog={viewActivity} />{/if}
              </div>

              <div id={`${mainContentId}-${activityTabId}`} data-bcx-main-section role="region" aria-label="Activity log" hidden={selectedSectionId !== activityTabId} class="bcx-tab-content">
                {#if selectedSectionId === activityTabId}<BcxActivityLog />{/if}
              </div>

              <div id={`${mainContentId}-${infoTabId}`} data-bcx-main-section role="region" aria-label="Extension Info" hidden={selectedSectionId !== infoTabId} class="bcx-tab-content bcx-info-scroll">
                <BcxExtensionInfo {historyEnabled} />
              </div>
              </BcxItemPreviewPanel>
              </div>
            </Sidebar.Provider>
          </div>
        </div>
      </div>
    </div>
  </div>

  {#if !browserPanel}
    <BcxDrawerButton sidePanelOpen={open} {onToggle} />
  {/if}
</div>

<style>
  :global(.bcx-side-panel-shell) {
    --bcx-side-panel-width: 400px;
    --bcx-preview-gutter: 1rem;
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 999999;
    width: calc(var(--bcx-side-panel-width) + 24px);
    transform: translateX(calc(var(--bcx-side-panel-width) * -1));
    transition: transform 260ms cubic-bezier(0.25, 0.8, 0.25, 1);
    pointer-events: none;
  }

  :global(.bcx-side-panel-shell.open) {
    transform: translateX(0);
  }

  :global(.bcx-side-panel-content) {
    background-color: rgb(31 41 55 / 85%);
    pointer-events: auto;
    width: var(--bcx-side-panel-width);
  }

  :global(.bcx-side-panel-shell.browser-panel) {
    height: 100vh;
    inset: 0;
    position: fixed;
    transform: none;
    width: 100vw;
  }

  :global(.bcx-side-panel-shell.browser-panel .bcx-side-panel-content) {
    backdrop-filter: none;
    background-color: rgb(31 41 55);
    inset: 0;
    width: 100vw;
  }

  :global(.bcx-side-panel-shell .bcx-panel-body),
  :global(.bcx-side-panel-shell .bcx-sections),
  :global(.bcx-side-panel-shell .bcx-tab-content:not([hidden])),
  :global(.bcx-side-panel-shell .bcx-section-tree-browser) {
    display: flex;
    flex: 1 1 0%;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  :global(.bcx-side-panel-shell .bcx-tab-content[hidden]) {
    display: none;
  }

  :global(.bcx-side-panel-shell .bcx-main-layout) {
    position: relative;
    flex-direction: row;
  }

  .bcx-side-panel-shell :global(.bcx-side-panel-close-button) {
    flex: 0 0 36px;
    justify-content: center;
    width: 36px;
    padding-inline: 0;
  }

  :global(.bcx-side-panel-shell .bcx-tab-content.bcx-info-scroll:not([hidden])) {
    overflow-y: auto;
  }

  :global(.bcx-side-panel-shell :is(.bcx-tree-view, .item-preview-panel-content, .bcx-info-scroll, .bcx-section-overflow)) {
    scrollbar-color: rgb(156 163 175 / 0.45) transparent;
    scrollbar-width: thin;
  }

  :global(.bcx-side-panel-shell :is(.bcx-tree-view, .item-preview-panel-content, .bcx-info-scroll, .bcx-section-overflow)::-webkit-scrollbar) {
    width: 6px;
    height: 6px;
  }

  :global(.bcx-side-panel-shell :is(.bcx-tree-view, .item-preview-panel-content, .bcx-info-scroll, .bcx-section-overflow)::-webkit-scrollbar-track) {
    background: transparent;
  }

  :global(.bcx-side-panel-shell :is(.bcx-tree-view, .item-preview-panel-content, .bcx-info-scroll, .bcx-section-overflow)::-webkit-scrollbar-button) {
    display: none;
    width: 0;
    height: 0;
  }

  :global(.bcx-side-panel-shell :is(.bcx-tree-view, .item-preview-panel-content, .bcx-info-scroll, .bcx-section-overflow)::-webkit-scrollbar-thumb) {
    border-radius: 9999px;
    background-color: rgb(156 163 175 / 0.35);
  }

  :global(.bcx-side-panel-shell :is(.bcx-tree-view, .item-preview-panel-content, .bcx-info-scroll, .bcx-section-overflow)::-webkit-scrollbar-thumb:hover) {
    background-color: rgb(209 213 219 / 0.55);
  }

  :global(.bcx-side-panel-shell :is(.bcx-tree-view, .item-preview-panel-content, .bcx-info-scroll, .bcx-section-overflow)::-webkit-scrollbar-corner) {
    background: transparent;
  }

  :global(.bcx-side-panel-shell .bcx-tree-breadcrumb) {
    flex-shrink: 0;
  }

  .bcx-sync-indicator {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 4px 8px;
    color: #d1d5db;
    font-size: 0.75rem;
  }

  .bcx-sync-indicator button {
    color: #fff;
    cursor: pointer;
    text-decoration: underline;
  }

  .bcx-sync-indicator button:focus-visible {
    outline: 2px solid #04b1fe;
  }

  :global(.bcx-section-tree-browser .bcx-tree-view) {
    padding: 0;
  }

  :global(.bcx-section-content) {
    color: rgb(209 213 219);
    font-size: 0.875rem;
    line-height: 1.45;
    padding: 0.5rem 0.5rem 0.75rem 1.5rem;
  }

  :global(.bcx-section-content p) {
    margin: 0 0 0.75rem;
  }

  :global(.bcx-section-content h3) {
    color: rgb(243 244 246);
    font-size: 0.875rem;
    font-weight: 700;
    margin: 0 0 0.375rem;
  }

  :global(.bcx-section-content .kbd) {
    background: #374151;
    border: 1px solid #4b5563;
    border-radius: 4px;
    color: #f9fafb;
    font-family: monospace;
    font-size: 0.75rem;
    padding: 2px 6px;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.bcx-side-panel-shell) {
      transition: none;
    }
  }
</style>
