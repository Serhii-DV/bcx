# Release licensing and source code

The BCX extension is distributed under GNU GPL version 3 only (`GPL-3.0-only`).
The built package includes the [license text](../LICENSE) and [third-party notices](../THIRD_PARTY_NOTICES.md).

## Source for a store release

Use the extension and matching `-source` artifacts from the same build run. The extension’s `SOURCE.txt` gives the public, commit-specific GitHub archive URL. Check that the archive opens while signed out. Keep that source accessible for as long as that build is distributed. For a manually packaged build, build from a clean public commit and include the same commit-specific link in `SOURCE.txt` and in the listing. [GNU GPL guidance on source distribution](https://www.gnu.org/licenses/gpl-faq.html#SourceAndBinaryOnDifferentSites)

Add this statement to the Chrome Web Store and Firefox Add-ons descriptions, replacing the placeholder with the URL from `SOURCE.txt`.

> BCX is open source under the GNU General Public License, version 3. Download the source for this version at `<public source archive URL>`.

Choose **GNU General Public License, version 3.0** in Firefox Add-ons and attach the matching source archive with the version. The reviewer upload is separate from the public link for users. [Firefox Add-ons submission guide](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/), [Mozilla source submission guide](https://extensionworkshop.com/documentation/publish/source-code-submission/)

## Build from source

Extract the source archive. The current CI environment is Linux x64 with Node 26 and pnpm 12.8.1. Use the same Node patch version shown in the release build log when reproducing a specific build. Run these commands from the archive’s project root.

```bash
pnpm install --frozen-lockfile
make build
```

The extension files are in `dist/`. The public source archive includes `pnpm-lock.yaml`, which pins the third-party source packages used for the build. The CI packaging step adds `SOURCE.txt` after the build.
