# DSH Performance Statistics

The activity button subscribes to session totals. Opening the dialog subscribes to timing details, title and token usage for the selected session. Web hosts with on-demand projections fetch those details for that session and keep them up to date while the dialog is open.

Session totals include every completed turn. Individual operations, auxiliary calls and the turn selector retain recent records, with a notice when the detail limit is reached. Oversized turns retain their full elapsed time in a separate unclassified slice. Version 10 timing projections rebuild from the original session log, which retains the original events and tool results.

## Startup details

Readiness accepts `outcome=committed|not-visible`; older measurements without outcome remain committed. `not-visible` requires a reason: `sidebar-collapsed` means list data is ready but the sidebar was not expanded, while `initial-main-panel` means DSH main-session content is inapplicable to another initial panel, without measuring that panel’s content loading. Either finite outcome resolves the corresponding gate; the first result wins, excluding later user dwell and switching. Non-visible timestamps retain their reasons but are excluded from content-duration attribution. Such loads are labelled as current-screen readiness, with visibility explanations in the HUD and history.

Once the interface mounts, a non-blocking bottom-right card shows actual initialization, initial list, current content and paint milestones. Navigation-relative elapsed time uses the same collector as history; only successful completion starts the three-second dismissal countdown. Remaining startup time is not estimated. The card is click-through outside its Hide action, respects reduced motion, and hiding it does not cancel measurement. Live updates stay in memory and do not repeatedly persist history.

The complete endpoint waits for page load, successful initial session-list and current-session content commits, then two paint frames. It excludes historical pagination and ongoing background updates. Matching Core emits completed `dsh:startup` measures with `detail.version=1`, `kind=phase`, and `stage=session-list|session-content`, including explicit empty-list or no-selected-session readiness. Missing signals keep the current load pending. New records carry `criterion=session-first-screen`; older shell-only records retain their values and are labelled with their original endpoint.

In Settings → Startup performance, select a load and click a phase slice or legend to inspect boot phases, plugin states and resource type/file pies. Early Core timings must be captured before this plugin activates; missing instrumentation and old records remain explicitly unavailable. Resource Timing provides path labels, relative timestamps and byte counts without storing origins, query parameters or content. Browser restrictions and resource buffer limits may reduce available detail.

Internal boot phases partition the selected interval, with shorter overlapping measurements taking precedence. Plugin-state and resource pies separately sum concurrent intervals and can exceed elapsed startup time; they are not CPU samples or proof of blocking. Resource details include request-to-first-byte time, download time, transferred and decoded sizes. Longer requests appear first; collapsed resources retain their combined slice.

Individual hook cards keep titles, status and descriptions inside a padded container. Expanded readings use separate cells with wrapping labels and a single column on narrow screens, keeping each duration beside its owning step.

[简体中文](README.md) · MIT

An independent performance statistics plugin for DeepSeek Harness. Click the statistics pill below the composer for a timing pie, exact stage readings, individual auxiliary model calls, first-output latency, output speed and token usage. Durations above one second use seconds with up to three decimal places; shorter durations use milliseconds.

The statistics dialog shows the session name and ID, with a two-column legend on wide screens and a responsive layout on narrow screens.

## Install and migrate

Targets the public DSH 0.2.1 plugin APIs; verified with 0.2.1-rc.3. Install this repository through the DSH plugin manager or supported CLI:

```sh
dsh plugin --profile web add github:vb2250158/dsh-performance-statistics#v0.1.7
```

Enable **Performance statistics**, reload the page, send a message, and open the statistics pill after the turn ends. Expand auxiliary call cards or select a pie slice or legend to filter stages.

When migrating, upgrade `dsh-chat-enhancement` to **0.3.81 or newer** at the same time. Older versions that contain statistics compete for the same projection and composer entry and must not run alongside this plugin. Chat enhancement is otherwise optional. Jev purpose and rule labels require `dsh-jev-context-gate >=0.1.37`.

No historical log conversion is needed. The plugin reads legacy `plugin:dsh-chat-enhancement/timing` records, retains the `chatSessionTiming` projection and optional `chatStageTiming` service, and writes new `plugin:dsh-performance-statistics/timing` records. Disabling it releases observers, service and UI without deleting existing records.

## Measurements

Rabi hook charts drill down through plugin, lifecycle event, connection/request and server steps. Selecting the hook stage immediately lists individual durations, HTTP statuses and successful, failed, blocked, continued or uncertain outcomes. `dsh-rabiroute-agent >=0.13.42` captures endpoint hints, Host status queries, pre/post-request identity checks and API requests. A timing-capable Rabi Manager also reports plan follow-up, reply history, change reminders, plan completion and delivery.

Older logs retain their recorded event and total duration, with an explicit notice when internal readings were not captured. Relative server timings occupy their enclosing request interval; remaining request time stays unattributed. Every child chart partitions its parent's exclusive time. Projection revision 8 replays existing records without rewriting historical Sessions.

The stage breakdown covers input and prompt preparation, model selection, preprocessing, request preparation, context checks and finalization, auxiliary requests, first-token wait, reasoning/answer/tool-argument output, stream and message commit, tool dispatch/checks/execution/postprocessing, result commit, step transitions, turn stopping, compaction, Rabi hooks and retries.

Each auxiliary call shows its plugin, purpose, configured rule names and IDs, route, start time, total duration, first-token wait, time after the first token, and failure or cancellation state. Tool and hook names appear in child pies.

Each millisecond belongs to one pie stage. Nested measurements take priority and parallel tool intervals contribute their union. Child pies partition the same exclusive elapsed time; children and unrecorded time sum to their parent. Whole-log totals cover completed turns; active turns appear when they finish. First-output wait starts at turn start, includes preparation and reasoning fragments, and excludes time before enqueueing and browser painting.

Selecting a slice or legend appends its child pie below; selecting a plugin shows its operations. Parent pies remain visible, changing an ancestor clears its previous descendants, and tables are removed. Durations and percentages share one position; measurement descriptions appear below names.

Projection version 4 replays recorded operation labels. Historical enclosing-only intervals remain unidentified. Finer cooperative preprocessing labels use the optional public `agentPreStepTiming` service and the [host instrumentation patch](host-patches/pre-step-timing.patch). Jev-owned operations require Jev 0.1.41 or later. Native probability API requests are measured separately as auxiliary calls, including model, purpose and rules; non-streaming replies have no fabricated first-token timestamp. The patch instruments instructions, skills, session references, time context and optional tmux queries without changing waterfall decisions or the Agent loop.

Pre-step listeners registered after activation retain their own preparation and completion time, excluding downstream `next()` work and the union of separately measured cooperative intervals. Partial cooperative timings do not discard the listener's remaining work.

## Privacy

Local informational records contain only timestamps, model routes, plugin/tool/hook names, configured rule names and IDs, and outcome states. Statistics do not retain prompts, tool arguments, replies or credentials, buffer model streams, or upload telemetry. DSH separately owns its normal conversation logging. Review custom labels before sharing logs.

## Development

`src/` contains sources and `lib/` contains reproducible Git-shipped artifacts. Building requires no additional bundler. Run integration checks against a built DSH checkout:

```sh
node scripts/build.mjs
DSH_SOURCE_ROOT=/path/to/deepseek-harness node --test tests/*.test.mjs
DSH_SOURCE_ROOT=/path/to/deepseek-harness node tests/session-timing.host-smoke.mjs
```

In PowerShell set `$env:DSH_SOURCE_ROOT='C:/path/to/deepseek-harness'`. The DOM test uses the checkout's React, JSDOM and public primitives. The Host smoke runs the production Agent loop with a synthetic model, requiring no paid API. Checks cover concurrent sessions, cancellation and failures, legacy records, replay, exclusive attribution, interaction and disposal.

Plugins can optionally label calls through the existing service:

```js
const timing = ctx.get('chatStageTiming')
const options = { provider, model, messages, signal }
const stream = timing
  ? timing.stream({ plugin: 'my-plugin', operation: 'before', rules: [{ id: 'rule-id', title: 'Rule label' }] }, () => ctx.llm.stream(options))
  : ctx.llm.stream(options)
for await (const chunk of stream) { /* consume normally */ }
```

Inside an active Agent stage, non-model tasks can use `timing.run({ plugin: 'my-plugin', operation: 'catalog-snapshot' }, () => loadCatalog())`. Run the original task directly when the service is absent or no stage is active. This async API preserves results and errors without recording task arguments or returned contents. Check `timing?.run` when supporting older statistics providers.

Labels travel through async context independently of provider options. Iteration preserves chunks, cancellation and errors. Public global events observe Agent-local model calls without requiring a root model service. Records use the actual Session instance's public `append` compatibility entry to avoid private-member mismatches across installed Session classes.

Extracted from [dsh-chat-enhancement](https://github.com/vb2250158/dsh-chat-enhancement) under its MIT license.

Pre-step providers can record their own work after delegation, including listeners outside the enclosing async context:

```js
const decision = await next()
const work = () => prepareInput(decision)
return ctx.get('agentPreStepTiming')?.run(
  { agent, turn, step }, { plugin: 'my-plugin', operation: 'input-loading' }, work,
) ?? work()
```

The original task runs when the optional service is absent. Only operation names, timestamps and outcomes are recorded.

Non-streaming auxiliary requests can use `timing.request({ plugin, operation, provider, model, transport: 'native-decisions' }, task)`. It uses the active session position, records the entire request duration and retains neither request nor response contents or an inferred first-token timestamp.

Older hosts also use the public `internal/listener` registration interception for Agents created after this plugin starts. Meters exclude downstream `next()` waits, suppress duplicate cooperative readings, and delegate directly after disposal. Existing listener registries are neither inspected nor rewritten; already registered callbacks cannot be retroactively measured. After a hot install, refresh preset declarations before collecting timings in new sessions. The optional host patch supplies finer operation labels.

After a hot install, existing preset revisions retain their registered listeners. An authenticated Connection POST to `/api/dsh-performance-statistics/refresh-presets` refreshes preset declarations through the public Fiber lifecycle. Configuration remains unchanged; existing Agents retain their revisions, and later sessions use the new revision. A failed refresh returns 503; inspect preset activation diagnostics before creating another session. Historical measurements cannot be recovered.

The plugin times retry decisions through `agent/request-finish` only for failed or aborted requests. Retry waiting ends when the next request starts. Subsequent model waiting and output have separate timings. The upgraded projection replays the original log without changing stored session records.

The second dialog row shows the current session title on the left and the scope, turn count and step count on the right. Renames update immediately and long titles wrap.

Expanded candidate-selection calls show identities, relevance scores, ranks, actual selection outcomes and the rule parameters used for that invocation. Candidate lists expand in batches. Older logs explicitly report missing diagnostics; batch requests do not provide individual timings or written reasons.

Open the statistics dialog to see running Rabi hooks, their current stage, elapsed waiting and recorded timeout limit. Stage completion and failure follow recorded progress; completed hooks leave the running section. Progress events do not add pie-chart time. Failed calls expand their stage timeline automatically. Missing HTTP responses are labelled explicitly; structured records distinguish timeout, cancellation and other failures and expose the request ID when available. Older records show only captured failure stages, without inferred reasons or invented server timings.

Choose the whole session or a completed turn from the dropdown. Total, model and tool cards, pies and call details share the selection. Model and tool cards use exclusive chart time. Projection v9 reconstructs turns from existing logs without rewriting them; unrecorded per-turn speed and token usage remain unavailable.

Settings → Startup performance records each navigation or refresh independently, from Navigation Timing zero until document load and two animation frames after the shell.overlay seat mounts. The pie partitions navigation, DNS, connection, document TTFB/transfer, parsing, client mount and paint. This measures the application shell, not completion of session bodies, lazy panels or background requests. History stays in this browser, defaults to 50 entries, and supports 20/50/100 entries. Storage failures keep the current record in memory with a visible notice. No cumulative view is provided.

Startup charts follow the settings content width: narrow panels stack the pie above one legend column; wide panels align both columns at the top.

When Core records the first React application commit, startup details use that native interval. Older Core versions with only a renderer mount measurement retain the shell-probe approximation; the approximation is not added over a native React commit.
