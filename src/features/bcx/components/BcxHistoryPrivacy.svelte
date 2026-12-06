<script lang="ts">
import { History } from 'src/core/history';

let { enabled }: { enabled: boolean } = $props();
let saving = $state(false);
let failed = $state(false);

async function updateHistoryAccess() {
  saving = true;
  failed = false;
  try {
    await History.setEnabled(!enabled);
  } catch {
    failed = true;
  } finally {
    saving = false;
  }
}
</script>

<div class="flex flex-col items-start gap-2 text-sm text-gray-300">
  <p>BCX reads your browser history on this device to show Bandcamp pages in History and Recently visited.</p>
  <button type="button" class="rounded border border-gray-600 px-2 py-1 text-gray-100 hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-sky-400" disabled={saving} onclick={updateHistoryAccess}>
    {enabled ? 'Turn off Bandcamp history' : 'Allow Bandcamp history'}
  </button>
  {#if failed}<p role="alert">Could not save your history preference. Try again.</p>{/if}
</div>
