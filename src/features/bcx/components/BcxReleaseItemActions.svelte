<script lang="ts">
import {
  getReleaseArtistNames,
  type ReleaseInformation,
} from 'src/features/treeview/ReleasePreview';
import type { TreeItem } from 'src/features/treeview/TreeItem';
import BcxPreviewItemActions, {
  type CopyItem,
} from './BcxPreviewItemActions.svelte';
import { createItemUrl } from './itemUrl';
import { getReleaseFilterOptions } from './releaseFilter';

let {
  item,
  information,
  toolbar = false,
  additionalCopyItems,
  onFilter,
  onPreview,
}: {
  item: TreeItem;
  information: ReleaseInformation;
  toolbar?: boolean;
  additionalCopyItems?: CopyItem[];
  onPreview?: (item: TreeItem, trigger: HTMLElement) => void;
  onFilter?: (query: string) => void;
} = $props();
let name = $derived(`${information.artist} - ${information.title}`);
let releaseYear = $derived(
  information.releaseYear ??
    (information.date
      ? new Date(information.date).getUTCFullYear()
      : undefined),
);
</script>

<BcxPreviewItemActions url={createItemUrl(item.href ?? item.id)} {name} kind="release" copyValue={name} releaseArtist={information.artist} releaseDate={information.date} releaseTitle={information.title} {releaseYear} previewItem={item} iconOnly {toolbar} menuIcon={toolbar ? 'chevron' : 'ellipsis'} {additionalCopyItems} filterOptions={onFilter ? [...getReleaseArtistNames(information).map((artist) => ({ label: `Artist: ${artist}`, query: artist })), ...getReleaseFilterOptions(information, item.price)] : []} {onFilter} {onPreview} />
