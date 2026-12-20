# Changelog

## v2.3.2 - 2026-12-20

- Fix shifted values on the standalone page (`/drawer`) for nodes with upload buttons, including SnapRef Reference. When a node gains an input, Drawer uses the saved widget names to keep existing values in place when the mapping is unambiguous.
- Keep positional and named widget values in sync so edits survive saving and reopening a workflow. Edits made while a save is in progress stay in the draft.
- Show a single overwrite prompt when using **Save As** with an existing filename.
- Preserve connections on Concat (Drawer) and Switch Chain (Drawer) while ComfyUI loads a workflow. Adding another Concat input also keeps existing links on their original slots.
- Keep Deck sliders in sync with the +/− buttons. Native controls and slider rails follow the drawer theme, and control borders stay consistent on hover.

## v2.3.1 - 2026-11-19

- Security fixes for MarkdownNote rendering in Deck, the model routes and CivitAI preview downloads. Updating is recommended.
- Comment stripping now applies to multiline text inputs only (in DrawerControls, slots defined as `string | … | multiline`), so values such as `#FFFFFF` or `//nas/share/out` in other nodes are no longer emptied. Wildcard expansion is unchanged.

## v2.3.0 - 2026-10-19

- New **📝 MOSS Layout (Drawer)** node for MOSS-Image layout prompts: a plain text node on the canvas (text, width, height pass through); in Deck a box editor to draw, move and resize boxes and edit each box's type, caption, rendered text, tags and palette, plus the summary caption, meta, canvas and palette. Positions are shown as % of the canvas.
- Linked width/height (Resolution Selector, Drawer Size, Drawer Controls, primitives) size the editor canvas, and boxes follow when the size changes; other sources use the size from the last run.
- Pasting a layout draft (abs / xyxy from the top-left) offers "Convert and edit", which compiles it like the official compile_prompt.py.

## v2.2.0 - 2026-10-18

### Standalone Page

- The standalone page keeps its open workflows and unsaved drafts in the ComfyUI frontend's own storage (`Comfy.Workflow.LastOpenPaths` / draft index v2), so ComfyUI and the page show the same tabs and the same unsaved edits in one browser (after a reload of the other one; a draft older than its file is dropped, as the frontend does). Tabs and drafts saved by earlier versions of the page are moved over once.
- Run progress bar above the tab bar on both hosts (rgthree-style strip: workflow › node, the current node's steps and percent with the whole run as a thin line beneath, the number waiting), opening a popover with the queue (stop / remove) and recent results (open in the lightbox, error details); the standalone page also shows the percentage in the browser tab title. Runs queued from any client are followed — the server relays a trimmed copy of the per-prompt events ComfyUI sends only to the queuing client (`progress_relay.py`, `drawer.progress`), and `/drawer/workflows/names` names runs by their saved workflow.
- ☰ menu action to switch hosts in the same tab: "Open ComfyUI" on the standalone page, "Open Drawer standalone" inside ComfyUI (both relative to the api base).
- The XYZ Plot completion notice, the mask editor, the platform's search-index notices and Gallery now use the shared toast service; their inline-styled toasts (fixed colours, no stacking) and Gallery's `.gg-toast` fallback are removed.
- New `utils.copyText()` used by Models (model name, embedding and trigger-word chips), Deck and Logs: copying from Models failed over plain http (phones on a LAN / Tailscale address), where `navigator.clipboard` is undefined. Toasts are no longer text-selectable and have no context menu.
- Unload models in the ☰ menu (ComfyUI `/free` with `unload_models` and `free_memory`).
- Tab bar layout: gadgets | divider | pinned menu actions + the ☰ menu (always last), centred as one group — the gadgets scroll when the bar overflows; the progress strip is a header row above the tabs (`shell.addTabBarHeader`). The ☰ menu lists every gadget (except Home) and every action with a pin toggle that shows it in the tab bar or keeps it in the menu (persisted per browser). Workflow and Queue are menu actions now (`addBurgerAction` gained `id`, `order`, `pinned`, function labels, an `anchor` argument for popovers and an owner-managed `tabElement`; `addTabBarAction` was removed). XYZ Plot, Models and Logs are registered `defaultHidden`, so they start in the menu once per browser (`comfy-drawer-seen-gadgets`).
- New built-in **Logs** gadget on both hosts: the ComfyUI server console, live through ComfyUI's own log API (`/internal/logs/raw` for the recent buffer, `/internal/logs/subscribe` for `logs` socket events — re-sent periodically, since the frontend's terminal panel shares the client id and unsubscribes it on close). Raw writes are joined into lines like a terminal (`\r` redraws progress bars, ANSI codes stripped) by `web/gadgets/logs/log-buffer.js`; level filter (a traceback counts as error), search with highlighting, follow, line selection (tap to toggle, long-press / Shift+click for a range), copy of the selected or shown lines (works without a secure context) and clear; the toolbar wraps to two rows when the gadget is narrower than 560px (container query). The run-failure toast gets a "View logs" action — `showToast` now takes `options.action`.
- Deck and XYZ Plot run on the standalone page. A workflow menu in the tab bar works like ComfyUI's workflow sidebar plus its tabs: several workflows can be open at once (restored on reload), bookmarks are the sidebar's own (`workflows/.index.json`), and the saved-workflow tree follows its order; edits are written only on an explicit save (menu Save, Ctrl+S / ⌘S) — until then they are marked unsaved and kept as a browser draft across reloads, like the frontend's — and a file changed elsewhere since it was opened prompts overwrite / reload instead of being overwritten. "Open as Workflow" on Gallery images opens the embedded workflow unsaved, with Save as, then switches to Deck with a toast (there is no canvas to show it, and on phones the workflow button is icon-only). Unsaved workflows no longer use `crypto.randomUUID()`, which is undefined over plain http (phones on a LAN / Tailscale address) and made "Open as Workflow" fail there. Runs started on the page update Deck and Gallery live through a `/ws` socket. A sweep cell whose prompt is refused stops the XYZ sweep instead of waiting for its timeout.
- New headless engine (`web/js/headless`) builds API prompts without the frontend: a port of frontend 1.55's `graphToPrompt` / `ExecutableNodeDTO` (subgraphs incl. per-instance values and id deduplication, bypass/mute, Reroute, KJ Set/Get), widget layout from `/object_info` (V3 DynamicCombo, seed controls, upload buttons, widgets added after a workflow was saved, extension widgets via `widgets_values_named`), dynamic prompts, `%date%` / `%Node.widget%` on save nodes, pysssss PresetText, control-after-generate, DrawerSeed and rgthree Seed. Verified against prompts captured from the real frontend (`tests/fixtures/headless`); anything it cannot reproduce exactly is refused with the reason, never sent differently.
- Add a standalone Drawer page at `/drawer/app` that runs Home, Gallery and Model Viewer **without loading the ComfyUI frontend bundle**. It talks to the same server through a small `StandaloneApi` (base path and `Comfy-User` aware) and reads ComfyUI settings once for locale sync (falling back to the browser language when `Comfy.Locale` was never saved). The shell fills the viewport and never closes; Deck and XYZ Plot (graph-bound) are not registered and "Open as Workflow" is hidden. The redirect is relative, so it works behind a sub-path reverse proxy, and resolves the real `/extensions/<name>` mount instead of assuming the folder name.
- Split the platform bootstrap out of `comfy-drawer.js` into host-agnostic `drawer-platform.js`; `comfy-drawer.js` is now only the ComfyUI extension entry (app/api hooks). `core/api-utils.js` no longer imports ComfyUI's `scripts/api.js` — the host installs its api via `setApiProvider()`. `ComfyBridge` and `DrawerShell` take an optional `{ standalone }` option; behaviour inside ComfyUI is unchanged.
- Standalone page tab icon (`web/favicon.svg`, the drawer from the logo), so it is told apart from ComfyUI tabs.
- Closing every tab on the standalone page also clears the frontend's last-active pointer, so ComfyUI does not reopen a workflow that was closed there.

### Generation Panel

- The queue popover is now a generation panel: **Run** / **Stop** / **Unload models** buttons and RAM / VRAM meters, fixed below the scrolling lists. VRAM comes from the new `/drawer/system/vram` (`gpu_memory.py`, NVML through `ctypes`, no package): `/system_stats` counts comfy-aimdo's evictable model weights as free, so it disagreed with Task Manager / nvidia-smi by several GB. Without NVML (other vendors, `--cpu`) the meter falls back to `/system_stats`.
- Elapsed time of the running job. `progress_relay.py` adds the run's server start time (`started`) to the relayed events, so a page opened mid-run shows the real elapsed time.
- Recent results open together in the lightbox and page through; a job with several outputs contributes every saved image and video.
- The lists refresh while the panel stays open (a finished run appeared only after reopening it).
- While idle, the progress strip shows the name of the open workflow.
- Unload models uses the broom-sparkles icon.

### Deck

- Fix upload buttons (Load Image, video and audio loaders): on the standalone page they did nothing, and inside ComfyUI Deck stopped watching for the picked file after 15 s, so a slow pick never showed up. Deck now picks and uploads the file itself on both hosts, using the node definition's `*_upload` option to find the combo and the accepted types.
- Paste from the clipboard next to upload buttons (saved under `input/pasted`, like the frontend's paste). Without the async clipboard API (plain http) a paste box takes the browser's own Paste. New `utils.readClipboardFiles()`.

### Docs

- README and user guide (en / ja / zh), ARCHITECTURE, CONVENTIONS and GADGET_API brought up to date: standalone page, tab bar and menu, generation panel, upload and paste, the dependency rules (nothing that needs another custom node, no new Python packages) and the plain-http rules.

## v2.1.10 - 2026-08-06

### XYZ Plot

- Fix two Prompt S/R axes pointed at the same text widget: the first axis was silently discarded ([#3](https://github.com/Kuroi961/ComfyUI-Drawer/issues/3)). Each sweep step re-pins every widget to the snapshot and then applies X, Y, Z in order, but `#applyAxisValue` rebuilt the text from the snapshot on every call, so Y's substitution threw away X's and every column of the grid came out identical. The substitution now chains off the widget's live value, resolving `__sourceWidget` the same way `#setWidgetValue` writes through it so DrawerControls string controls chain too.

## v2.1.9 - 2026-08-06

### Deck

- Fix ComfyCore `SaveVideo` / `SaveWEBM` outputs rendering as a broken card. Those nodes return `ui.PreviewVideo`, which serialises as `{images: [...], animated: [true]}` — the saved `.mp4` arrives in the same `images` list as still images, and the Deck rendered every entry as an `<img>`, so the card showed nothing and the lightbox opened blank. Media type is now derived from the file extension, giving those outputs a `<video>` card and a playable lightbox entry. The `gifs` list shares the same detection, which additionally covers `.mov` / `.m4v` / `.avi`.

### Gallery

- Fix the grid going inert after a multi-select delete. Cards are wired at render time from `selectMode` — in selection mode a card's click toggles selection and its lightbox, drag, long-press and context-menu bindings are omitted. `#deleteSelected` left selection mode by flipping the flag and repainting classes only, so every card that survived the delete kept the select-mode wiring: clicking did nothing visible and the lightbox could no longer be opened, with no way back into selection mode. The grid is now rebuilt after the deletion, with the scroll position preserved.

### Shell

- Fix loading overlay leaking the tab bar when an external gadget registers before the built-in gadgets. Built-in gadgets register lazily via `setTimeout` + `requestIdleCallback`, so a third-party gadget that called `registerGadget()` synchronously in `setup()` would flip the shell's loading flag first and surface its tab alone behind the "Loading…" overlay. The loading state is now tied to an explicit `shell.markReady()` signal that the platform fires after the built-in registration pass; the tab bar stays hidden until then, so external + built-in tabs appear together.

### CI

- Bump `actions/checkout@v4` → `@v5` in `publish_action.yml` to run on Node.js 24 (GitHub forces Node 24 for v4 starting 2026-06-02).

### ModelViewer

- Localise the per-model "CivitAI Sync" button label and the toolbar "CivitAI Batch Sync" tooltip via new `modelviewer.civitaiSyncShort` and `modelviewer.civitaiBatchSync` locale keys (en/ja/zh).

## v2.1.8 - 2026-05-16

### Deck

- Drop the `📝` Deck-display marker from `Switch (Drawer)` and `Switch Chain (Drawer)`. Both are routing-only nodes with no user-editable widgets, so surfacing them on the Deck main screen wasted a card. The marker remains on Drawer nodes that actually carry meaningful widgets (Seed, Controls, Concat, Size). Workflow JSONs that don't override the node title pick up the new display name automatically; existing workflows with a custom title are unaffected.

### Reboot

- Fix `/drawer/reboot` failing under ComfyUI-Manager-wrapped logging: `sys.stdout.close_log()` was called before the final `logger.info("[Drawer] Restarting...")`, which detached the log file used by Manager's logging handler and made the next `logger.info` raise `ValueError: I/O operation on closed file`. The asyncio task died before `os.execv` ran, leaving the server unrestartable and breaking subsequent request logging. Now logs first, then closes the stream; `os.execv` failure also falls back to `sys.__stderr__.write` so the error is visible even when the logger is no longer usable.

### XYZ Plot

- Embed the full XYZ Plot sweep configuration (axes, widgets, values, zip flags, per-step outputs, settings) into composite images as a self-describing reproducible set: PNG `xyz_plot` iTXt chunk (zip-compressed) and JPEG/WebP EXIF `0x010E` (ImageDescription) with the existing `xyz_plot:JSON` envelope. Capped at 256 KB; per-step list is dropped if the cap is exceeded, keeping axes + counts intact.
- Surface embedded `xyz_plot` blobs to Gallery search via a built-in `xyzPlot` namespace contributor: `xyzPlot:axis[steps]`, `xyzPlot:node[KSampler]`, `xyzPlot:value[10]`, `xyzPlot:values_x[...]`, plus `xyzPlot:mode[zip_xy|zip_yz]` when zip is active.
- Render embedded `xyz_plot` blobs as a dedicated "XYZ Plot" section in the lightbox metadata panel (axis rows, zip flags, step counts, Drawer version).
- Extend `_read_embedded_meta` / `_read_exif_meta` / `_parse_exif_bytes_for_workflow` to recognise `xyz_plot` alongside `prompt` and `workflow`.
- Bind XYZ Plot gadget state to the active workflow via `workflow.extra.comfyDrawer.xyzPlot` so reopening a workflow (including drag-and-drop of a composite PNG whose embedded workflow carries the binding) auto-restores axis selections, value strings, and zip flags. The binding is written **only when a sweep completes** — touching the XYZ tab without sweeping leaves the workflow untouched, so Deck and manual generations on the same workflow never carry XYZ metadata in their embedded JSON. After a workflow-sourced restore, the in-memory `workflow.extra.comfyDrawer.xyzPlot` is cleared so subsequent Deck or manual generations on the composite-restored workflow are also clean; the original composite file is untouched, so re-dragging it restores the binding again. localStorage continues to cover the per-browser default for workflows that have never been swept. Restore falls back to nodeTitle + widgetName lookup when the original nodeId has shifted, so workflows imported into a different graph still rebind correctly.

## v2.1.7 - 2026-05-15

### XYZ Plot

- Add Zip mode to XYZ Plot: a "Zip" checkbox between each axis pair locks the two axes into lock-step iteration instead of a cartesian product, enabling sweeps like `(model, lora)` pairs that generate N images rather than N×M
- Fix XYZ Plot composite image and completion toast not appearing after a sweep: progress-bar DOM references were scoped inside the `try` block and were inaccessible in the `finally` block, causing a `ReferenceError` that silently aborted post-sweep cleanup
- Fix XYZ Plot progress fill and count not reflecting completion immediately after each generation
- Add axis name labels (e.g. `Checkpoint + LoRA →`) to Zip mode grid composite images
- Install the XYZ Plot `app.queuePrompt` wrapper inside the same `try { … } finally { … }` that restores it, so an early throw during sweep setup cannot leave the queue permanently locked
- Localise the XYZ Plot pre-sweep caution dialog so the title, body, buttons, and checkbox label follow the user's selected language

### Security

- Stop `delete_model` from sweeping a sibling's `foo.preview.*` / `foo.png` previews when another model file with the same stem still lives in the directory; symlinked sidecars are also skipped before send2trash
- Replace three unbounded CivitAI preview downloads with a shared `_download_preview_to_file` helper that enforces a hard byte cap, a Content-Type allowlist, image verification via `open_image_checked`, and an atomic `os.replace`
- Verify the source bytes via `open_image_checked(verify=True)` before copying an output image into a model's preview sidecar
- Make `_save_grid` resolve `output_dir` through `realpath` and validate the filename prefix via `safe_path` + `is_plain_name`, replacing a brittle `commonpath` check that could raise on Windows drive boundaries
- Refuse symlinks and cap recursion in `_merge_dirs`; skip symlinked entries during `fs_browse`, `summarize_tree`, `_search_filesystem_raw`, and `clear_drawer_cache` so a planted link inside `output`/`input`/`temp` cannot expose paths outside the allowed root
- Route `fs_move` overwrite through `send2trash` instead of `os.remove` so gallery-browsed media never disappears permanently
- Make `/drawer/reboot` async so the JSON response reaches the client before `os.execv` replaces the process
- Validate `subfolder` / `name` through `safe_path` in `search_index.update_searchable` so the indexer cannot be tricked into addressing a file outside the allowed root
- Reject unsafe dictionary IDs in `dict_store.dict_file_path` via `^[A-Za-z0-9_-]{1,64}$` allowlist (drops Windows drive letters, alternate streams, control chars); add format checks to `update_user_dict_meta` and `delete_user_dict_full`
- Cap iTXt zlib decompression in `media_metadata` so a decompression-bomb PNG cannot inflate hundreds of MiB during indexing
- Filter link schemes in Deck's Markdown renderer after HTML-entity escaping so `[click](javascript:…)` renders as plain text; only `http(s):`, `mailto:`, `#anchor`, and relative paths are accepted
- Escape every user/third-party value (`m.t`, `m.orig`, `m.displayText`, `m.insertText`, `m.providerLabel`) before insertion into the dictionary autocomplete dropdown
- Render `item.info` in the lightbox via `escapeHTML`; add `item.infoHTML` as the explicit trusted-HTML escape hatch and document the split in `GADGET_API.md`
- Validate `ctx.src` / `item.src` against `new URL()` + same-origin `http(s)` allowlist in media context-menu actions and `openInNewTab` before reaching `window.open` / `<a href>`; pass `noopener,noreferrer`
- Close ModelViewer's CivitAI sync `EventSource` and clear every tracked toast / sync-strip timer in `onDestroy` so stale handlers cannot fire against a destroyed gadget
- Sanitize gadget tab and burger-menu labels via `textContent` (icon stays `innerHTML` for raw SVG) so a malicious third-party `gadget.label` cannot inject HTML

### Correctness and performance

- Run `fs_delete` / `fs_move` / `fs_rename` / `fs_mkdir` / `delete_model` / `clear_drawer_cache` blocking I/O on a worker thread via `asyncio.to_thread` so large filesystem operations don't stall the event loop
- Resolve the previous `MaskService.open()` promise with `null` on re-entrant open and install a document-level Escape handler while the overlay is visible; remove the listener on close
- Add a request-sequence check to Gallery `#loadMoreSearch` so a stale load-more response cannot append to a fresh query; drop the `gg-initial-loading` overlay on `AbortError` too
- Handle ComfyUI's function-form `widget.options.values` in Bridge `getWidgetOptions` / `addWidgetOption`; encode the `type` parameter in `getImageUrl`; stop `loadWorkflow` from mutating the caller's `workflowData`
- Stop `import_user_dict` from double-decoding the multipart body (aiohttp's `BodyPartReader` already decoded the transfer-encoding while streaming)
- Make `update_user_dict_meta` accept non-string titles instead of crashing on `AttributeError`; make `delete_user_dict_full` validate the dict ID and delete the data file before clearing the manifest entry
- Use `_write_json_file_atomic` for `.civitai.info` / `.drawer.json` sidecar writes
- Scope the `comfy-drawer.js` modal-dialog `MutationObserver` to direct children of `document.body` (PrimeVue and `.comfy-modal` are always appended there), avoiding a fire on every DOM change anywhere

### Accessibility

- Add `role="dialog"` + `aria-modal="true"` + `aria-labelledby` to Dialog, Lightbox, MaskService, and ImagePicker
- Trap Tab focus inside modal dialogs so it cannot leak into the canvas behind
- Restore the previously-focused element on dialog dismiss
- Update the lightbox `<img alt>` per item so screen readers announce the current item; label the prev/next/close buttons via `aria-label`
- Exempt editable form controls (`input`, `textarea`, `select`, `[contenteditable]`) from `contextmenu` suppression so the browser Paste menu survives

### Maintainability

- Add `_internal_error(exc, where=…)` helper and route every `status=500` response through it; the client now receives a generic `"internal error"` message instead of the absolute server filesystem path from `OSError`/`PermissionError`
- Replace per-gadget toast helpers with a shared platform `showToast` (`window.ComfyDrawer.showToast`) that stacks toasts inside a single `role="region"` `aria-live="polite"` container, follows theme tokens, and tracks fade-out timers; Gallery and ModelViewer delegate to it
- Settings panel now passes a `cleanups` array through to action / color-palette / preset-theme builders and unsubscribes every `settings.onChange` listener on dialog dismiss; the per-setting `MutationObserver` workaround is gone
- Consolidate per-file `escapeHTML` / `escapeText` duplicates onto the shared `utils.js` export (previous local copies skipped `"` and `'`)
- Add explicit radix to every frontend `parseInt()` call (19 sites) and pin the rule with a regression test that walks parens to catch new offenders
- Restore the original "leave history entry stale" dialog-dismiss pattern after a brief attempt at `history.back()` cascade-closed the drawer; the rationale is documented in `dialog.js` and `drawer-shell.js`

### Internationalisation

- Localise the metadata viewer dialog: 22 new `menu.meta*` keys cover the section titles, prompt / negative-prompt labels, A1111 / NovelAI overview headers, "Show labels" checkbox, node-type controls, third-party section header, and Raw JSON disclosure
- Localise the Gallery Temp folder warning dialog and the "Cannot search in Temp folder" status message
- Add `common.errorWith` placeholder so each language picks its own error separator (Gallery and ModelViewer now use `_t('common.errorWith', { message })`); zh uses a fullwidth colon
- Wire Deck's Active / Bypass toggle label to the existing `deck.active` / `deck.bypass` keys
- Fill in two missing `settings.searchIndexAutoSync*` strings in `zh.json`; en / ja / zh are now in full parity at 400 keys

### Testing and tooling

- Expand the regression suite from 52 to 105 unittest cases covering security hardening, async-I/O adoption, symlink-safe directory iteration, a11y attributes, focus trap, the toast service, escapeHTML consolidation, parseInt radix coverage, locale parity, and i18n key adoption
- Stop tracking `.claude/` and add it to `.gitignore`; the directory is personal Claude Code tooling (slash commands, worktrees) and not part of the public node surface
- Update `ARCHITECTURE.md`, `CONVENTIONS.md`, and `GADGET_API.md` to document the new boundary rules (image-bytes verification, external-download size cap, URL-scheme allowlist, Markdown link filtering, the `item.info` vs `item.infoHTML` split, async-reboot rule)
- Refresh the bundled `drawer-sample-anima` and `drawer-sample-anima-advanced` example workflows

## v2.1.6 - 2026-05-12

- Add same-origin guards to all state-changing Drawer HTTP routes to block cross-origin browser requests
- Add explicit pixel-limit check when opening images for thumbnails and metadata to prevent decompression bomb attacks
- Replace full model root paths in `/drawer/models/paths` responses with anonymous source IDs to avoid leaking local directory structure
- Remove unused `/drawer/custom-paths` endpoints and related yaml helpers; remove orphaned Model Viewer settings button
- Expose package version via `/drawer/version` endpoint and `DRAWER_VERSION` module attribute instead of writing `version.js` at startup
- Recover gracefully from a corrupt dict manifest by backing it up and resetting to an empty list
- Pin `Send2Trash>=1.8,<2`; drop `PyYAML` dependency

## v2.1.5 - 2026-05-11

- Harden Gallery thumbnail cache path handling so cache move/remove operations stay within the physical `.thumbs` directory and ignore symlinked cache paths
- Make Gallery thumbnail cache folder merges deterministic by replacing colliding files, recursively merging directories, and avoiding symlink traversal
- Preserve loaded Gallery browse/search pages when returning to a stale Gallery view after queue activity or graph refreshes, without recreating unchanged browse cards
- Show Workflow Overview for API-generated metadata that contains `prompt` node data but no embedded `workflow` graph
- Make the Home storage widget reuse recent summaries and show model storage by model category/top folder instead of mostly-uniform file extensions
- Sync the frontend runtime version from `pyproject.toml` at startup so Home version display follows release bumps
- Reduce Gallery search memory spikes during post-filtered searches by scanning SQLite rows in chunks instead of fetching all candidate rows at once
- Add regression coverage for thumbnail cache symlink hardening, folder cache merge behavior, and post-filtered Gallery search paging/filter cases

## v2.1.4 - 2026-05-10

- Make Gallery thumbnail cache entries follow Drawer file move, rename, and delete operations instead of regenerating or orphaning thumbnails during normal Drawer workflows
- Add visible progress for user-started Gallery index syncs while keeping background auto-sync quiet unless it runs long
- Fix Gallery search paging and load-more behavior so desktop/mobile page sizes remain consistent and all results can be reached
- Make Gallery select-all target all search or folder results while keeping the visible cards paged, with loading feedback for long mobile selections
- Reduce disruptive Gallery redraws by diffing generated files, page loads, and deletions instead of rebuilding the whole grid whenever possible
- Stabilize lightbox metadata layout and keep lightbox/card references aligned after Gallery deletions and incremental loads
- Align Gallery and Model Viewer mobile toolbar sizing and item-count display
- Improve XYZ Plot group/switch ordering and labels, support explicit `__bypass__` switch values, and add inline Prompt S/R selection/editing from the current widget value
- Add regression coverage for thumbnail cache movement/removal, search paging, and hardened path handling

## v2.1.3 - 2026-05-09

- Index successful ComfyUI image uploads into the Gallery search index so LoadImage/LoadImageMask upload paths become searchable without waiting for a later sync
- Read A1111 `parameters` and NovelAI-style `Comment` metadata as raw Gallery metadata, index their prompt/settings fields, show formatted metadata overviews, and delegate opening them to ComfyUI's native image importer
- Add a media context-menu action to resync one file's Gallery search metadata from the actual file contents
- Compact common media context-menu actions into an icon-only footer and align primary action ordering

## v2.1.2 - 2026-05-09

- Restrict Drawer media file-serving and metadata endpoints to supported media filenames instead of serving arbitrary files from allowed roots
- Reject unsupported Gallery thumbnail requests instead of falling back to the original file
- Return 400/413/415 responses for malformed query parameters, JSON bodies, multipart uploads, unsupported file types, and oversized uploads across Drawer routes
- Move heavy model path and storage summary scans off the async request path
- Make Drawer settings writes atomic to avoid corrupting `drawer_settings.json` on interrupted writes
- Add ComfyBridge `fetchApi()` fallback coverage to internal prompt, upload, interrupt, and partial queue calls
- Avoid unnecessary Gallery thumbnail requests for audio cards
- Add regression coverage for media filename allowlists, typed body helpers, multipart hardening, settings atomic writes, thumbnail rejection, and Bridge fetch handling

## v2.1.1 - 2026-05-09

- Fix direct Drawer API calls to respect ComfyUI base paths and API fetch handling
- Fix manual `ComfyBridge.queuePrompt()` payloads and make Drawer startup hooks idempotent
- Fix Model Viewer preview replacement so stale `.preview.*` sidecars do not keep winning over the newly selected image
- Show Model Viewer preview update/delete failures in an error dialog with the returned reason
- Keep Drawer toast messages above dialogs and pickers instead of behind blurred backdrops
- Show an XYZ Plot completion toast and block Deck/model-apply/media-to-node/mask actions while an XYZ sweep is active
- Show completion toasts for user-started Gallery search index builds/syncs, and surface index failures in dialogs
- Show dictionary import size limits inline and report oversized imports instead of failing silently
- Show a graceful video thumbnail placeholder when external `ffmpeg` thumbnail generation is unavailable
- Clarify direct, ComfyUI-provided, and optional system dependencies in the README files
- Document dictionary import limits, XYZ sweep action locks, Model Viewer preview replacement, and Gallery index notifications in the user guides
- Limit the Home changelog preview to the latest three releases
- Add regression tests for path safety, dictionary storage, and thumbnail cache naming
- Reuse recent Gallery search index estimates when starting an index build to avoid an immediate duplicate pre-scan
- Harden user dictionary entry routes, dictionary imports, media metadata parsing, and Gallery thumbnail cache names

## v2.1.0 - 2026-05-08

- Add third-party metadata provider and contributor hooks for Gallery search indexing
- Add custom metadata search syntax with `namespace[value]` and `namespace:key[value]`
- Add third-party metadata panel and dictionary provider hooks for custom metadata display and autocomplete
- Refresh existing Gallery search indexes when provider/contributor registrations change
- Improve Gallery search target popover layout on desktop, portrait mobile, and landscape mobile
- Improve search index creation flow with visible estimation progress and cancellable estimation dialogs
- Harden filesystem and model-preview operations against unsafe paths and oversized uploads
- Split Drawer route internals into focused modules for settings, prompt processing, dictionaries, search, filesystem helpers, and thumbnails

## v2.0.0 - 2026-05-07

- Change the project implementation license to GPL-3.0-or-later, with CC0 public API/specification docs and an MIT gadget template
- Add the full GPLv3 license text in `COPYING` and document split licensing in the README files
- Make Gallery metadata indexing an explicit user-started operation instead of an automatic startup task
- Keep filename search available without a search index, while prompt/workflow/node metadata searches use the SQLite index
- Add Gallery and Settings controls for creating, pausing, resuming, and clearing the search index
- Add index progress UI with live counts, progress bar, elapsed time, coarse ETA, dismissible unindexed notice, and cache-clear reset behavior
- Add search index estimates using extension-aware sampling before large index builds
- Fix Drawer server restart by using an in-place process replacement flow and update restart confirmation text
- Add Settings action state refresh for long-running or state-dependent actions

## v1.0.8 - 2026-05-06

- Rework Gallery search with filename, prompt, workflow, node type-scoped, and node title-scoped queries
- Add quoted phrase, AND, and NOT search handling for Gallery metadata searches
- Add node type autocomplete and enable user/Danbooru dictionary suggestions in Gallery search
- Add Gallery search filters for date range, file size, and search target with one-click clear
- Move Gallery search controls into a two-row mobile-friendly toolbar layout
- Show Gallery search index preparation status while metadata search is becoming available

## v1.0.7 - 2026-05-06

- Add Home dashboard widgets and a Storage overview for Output, Input, and Models
- Add a Home widget public API for gadget-provided dashboard panels
- Extend Gallery filesystem events for move, rename, delete, and create operations
- Make Gallery file rename preserve the original media extension
- Move updated Deck lightbox items to the end of the navigation order
- Prevent native context menus on Settings color swatches

## v1.0.6 - 2026-05-06

- Improve metadata workflow values with label/value formatting and node definition fallbacks
- Add a metadata view toggle for hiding value labels

## v1.0.5 - 2026-05-05

- Keep Deck lightbox navigation unified after partial output updates
- Add a metadata viewer with workflow node summaries and selectable raw JSON
- Prune stale Drawer workflow state from exported workflow metadata
- Preserve intentional example workflow Drawer state while pruning stale exported metadata

## v1.0.4 - 2026-05-05

- Extend XYZ Plot bypass axes to Deck group toggles, group switches, and node switches
- Share Deck marker parsing with XYZ Plot for consistent group and switch handling

## v1.0.3 - 2026-05-04

- Updated release screenshots and Registry icon asset
- Hardened Home rendering and localized the System section
- Added shared widget target handling for DrawerControls, Model Viewer, Mask Editor, and image send-to actions
- Added CivitAI `.com` fallback when `.red` does not return model metadata

## v1.0.2 - 2026-05-04

- Sync Drawer runtime version and Home changelog display

## v1.0.1 - 2026-05-04

- Home hint polish

## v1.0.0 - 2026-05-04

- Initial release
