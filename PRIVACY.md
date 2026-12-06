# BCX privacy policy

BCX is an independent browser extension for browsing and organizing music on Bandcamp. This policy describes how the extension handles data.

## Browser history

History and Recently visited use your browser’s history after you choose **Allow Bandcamp history** in BCX. BCX uses page URLs, titles, and visit times to show Bandcamp pages you have visited. It processes this feature on your device and does not send browser history to the developer. You can turn it off in **Extension Info**. Use your browser’s history controls to remove visits from the browser itself.

BCX also checks tab URLs locally to identify the active Bandcamp page and update the sidebar when you switch tabs.

## Bandcamp pages and library sync

When you visit supported Bandcamp pages, BCX reads page content such as artist and release details, tracks, tags, prices, and artwork references. It saves music metadata locally for filtering, previews, and the Release Calendar. BCX reads your Bandcamp fan username and account ID from the page when available to identify the right saved library.

When you start sync, BCX uses your existing signed-in Bandcamp session to request your collection, wishlist, followed artists and labels, or followed genres. Requests to Bandcamp can include your fan ID, list pagination values, and session cookies sent by the browser. Returned list data can include release prices and purchase status or dates. BCX does not ask for your password or payment card details.

When you start an availability check, BCX requests the saved pages from Bandcamp. Displaying artwork can make requests to Bandcamp’s image servers. If you choose a Bandcamp search action, the search text goes to Bandcamp. Opening an external link takes you to the linked site. Bandcamp’s handling of requests is covered by its own policy. [Bandcamp privacy policy](https://bandcamp.com/privacy)

## Local storage and deletion

BCX stores saved music metadata, synced lists, pins, preferences, and diagnostics in your browser profile. Sync can keep entries that are no longer in your Bandcamp lists. Saved data stays in the profile until removed. The local Activity log retains recent operations for up to seven days, and the Storage panel shows up to 365 days of daily usage measurements. Bandcamp sync can also log local diagnostic details, including API requests and responses, to the browser’s extension console.

You can clear the Activity log in BCX. Uninstall BCX to remove its local extension data from that browser profile. Uninstalling does not delete your browser history or change your Bandcamp account.

## Data sharing and Limited Use

BCX has no developer-operated collection server, advertising, or analytics. The extension does not sell personal data. Its use of information received from Chrome APIs adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements. [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies#protecting_user_privacy)

## Contact

For privacy questions, contact the BCX maintainer through the project’s issue tracker. Leave account details and private logs out of public issues. [BCX issue tracker](https://github.com/Serhii-DV/bcx/issues)
