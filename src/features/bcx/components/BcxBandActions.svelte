<script lang="ts">
import type { TreeItem } from 'src/features/treeview/TreeItem';
import BcxPreviewItemActions from './BcxPreviewItemActions.svelte';
import { createItemUrl } from './itemUrl';

let {
  item,
  bandUrl,
  toolbar = false,
  menuLabel,
  openAsPrimary = false,
  onPreview,
}: {
  item: TreeItem;
  bandUrl?: string;
  toolbar?: boolean;
  menuLabel?: string;
  openAsPrimary?: boolean;
  onPreview?: (item: TreeItem, trigger: HTMLElement) => void;
} = $props();
const profile = $derived(item.bandPreview ?? item.aboutProfile);
const bandName = $derived(profile?.name ?? item.label ?? 'Band');
const pageUrl = $derived(createItemUrl(bandUrl ?? profile?.url));
const previewItem = $derived.by(() => {
  if (item.bandPreview) return item;
  if (!pageUrl) return undefined;
  const url = pageUrl.toString();
  return {
    label: bandName,
    href: url,
    image: profile?.image,
    bandPreview: {
      id: profile?.id,
      name: bandName,
      url,
      image: profile?.image,
      cached: false,
    },
  };
});
</script>

<BcxPreviewItemActions url={pageUrl} image={profile?.image ?? item.image} name={bandName} kind="band" copyValue={bandName} {previewItem} {toolbar} {menuLabel} {openAsPrimary} {onPreview} iconOnly={!menuLabel} copyLabelHashtag />
