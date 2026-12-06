# Store privacy disclosures

Use the [BCX privacy policy](../PRIVACY.md) for both listings. The public URL is `https://github.com/Serhii-DV/bcx/blob/HEAD/PRIVACY.md` after the file reaches the default branch. Check that the URL opens while signed out before submitting.

## Chrome Web Store

### Single purpose

BCX helps you browse and organize music on Bandcamp by filtering releases, viewing your saved Bandcamp lists, and revisiting Bandcamp pages from your browser history.

### Listing copy

Filter and preview Bandcamp releases, browse your synced collection and wishlist, and see upcoming music in the Release Calendar. Allow Bandcamp history to see Recently visited in the dashboard and searchable Bandcamp visits in History. BCX processes browser history on your device. Library sync uses your signed-in Bandcamp session to fetch your saved lists and keeps a local copy in BCX.

### Permission justifications

| Permission | Justification |
| --- | --- |
| `history` | History and Recently visited show Bandcamp visits from the browser. BCX reads history after the user enables Bandcamp history. |
| `storage` | Saves local preferences, pins, sync progress, and storage diagnostics. |
| `alarms` | Schedules measurements for the local Storage history view. |
| `tabs` | Identifies the active Bandcamp page for the sidebar, follows tab changes, and manages the temporary Bandcamp sync tab. |
| `sidePanel` | Opens and displays the BCX sidebar. |
| `https://*.bandcamp.com/*` | Runs the Bandcamp page features and lets BCX obtain Bandcamp page and library data for the extension’s catalogs. |

Use the uploaded manifest to reconcile the permission fields. The current manifest also declares `scripting` and `activeTab`. The release permission review should resolve those declarations before certification.

### Data categories and certification

Disclose Web history for the History features and tab URLs, Website content for Bandcamp page and list data, and Personally identifiable information for the Bandcamp fan ID and username. The sync flow uses the signed-in Bandcamp session, so disclose Authentication information. Collection records can include purchase status and dates, so disclose Financial and payment information and explain that BCX handles purchase metadata and does not request payment credentials. Local activity logs record sync, availability, and storage operations. Disclose User activity for those logs.

The BCX bundles supply the extension’s executable code. Bandcamp requests retrieve data and images. Confirm the remote-code answer and Limited Use certifications against the final uploaded build. [Chrome Privacy practices](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)

## Firefox Add-ons

Use the same listing disclosure and provide the policy text in the AMO privacy field. The Firefox manifest’s data declaration belongs to the Firefox build. Browser history is processed locally. Classify data sent outside the extension separately, including the fan account identity and signed-in requests for sync, saved page requests for availability checks, and requests for artwork. Match Firefox’s consent behavior and final manifest to the Firefox build’s network behavior. [Mozilla’s data consent guidance](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/)
