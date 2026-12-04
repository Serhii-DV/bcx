# Extension architecture

BCX enhances Bandcamp pages and presents saved music in Chrome's side panel. The Manifest V3 service worker coordinates browser operations and owns the extension's IndexedDB connection.

| Context | Responsibility |
| --- | --- |
| Bandcamp content scripts | Read page data, enhance music pages, mount injected panels, and handle page-specific requests. |
| Side panel | Follow the active tab, present library and history views, and send page requests through the worker. |
| Background worker | Coordinate tabs, history, sync jobs, library transactions, pin updates, and activity logging. |
| Extension storage | IndexedDB holds music and fan lists. Chrome local storage holds preferences, pins, job progress, and bounded logs. Session storage holds disposable subtree snapshots and revision notifications. |

See the [library and sync guide](music-data-storage.md) for durable data and the [subtree cache guide](main-tree-data-cache.md) for derived views.

## Navigation and previews

- Bandcamp tabs open the contextual view for the active page. Other tabs open Dashboard and retain the last known account for library browsing.
- Dashboard shows the ten most recent unique band or release destinations from Chrome history. Band home, music, and artists URLs share one destination. The calendar widget uses saved release dates.
- Open actions select a main-panel destination under **Open items** or reuse a matching pin. Preview actions and catalog selection show details in the resizable bottom panel. Switching main sections retains mounted views.
- Navigation starts collapsed below 700px and expanded in wider panels. Hover temporarily expands a collapsed rail. The toggle supports keyboard and touch, and reduced-motion preferences disable the transition.

## Persistent pins

The worker serializes pin, unpin, and reorder requests against the latest ordered list at `/ui/pinned-navigation` in local storage. Panels subscribe to confirmed changes. Canonical URLs and known entity IDs resolve aliases while preserving the original shortcut's position. Invalid records or unsupported versions block writes.

Pins support drag-and-drop and Alt + Up/Down. Removing a pin keeps an already opened view available. Missing saved details offer Retry and a Bandcamp link. [Pin model](../../src/features/bcx/pinnedNavigation.ts)

## Activity log

The worker serializes writes to `/activity-log/operations`. The newest-first view shows Sync, availability, and storage operations. Automatic captures are hidden by default, while warnings and failures remain visible. Copy uses the visible lines. Clear removes retained entries while running operations continue.

Retention is capped at seven days, 200 operations, and 256 KB, with up to 40 events per operation and 500 characters per message. Worker recovery marks interrupted operations. Storage monitoring ignores both the log and its own history key to prevent repeated measurements. [Activity log model](../../src/features/bcx/activityLog.ts)
