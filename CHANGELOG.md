# Changelog

## 0.1.31 (2026-12-29)

- 扩展兼容范围，新增 Cordis 4.3.1-alpha.1、DSH 0.4.1-alpha.1。
- Add Cordis 4.3.1-alpha.1, DSH 0.4.1-alpha.1 to the supported version ranges.

## 0.1.30 (2026-12-26)

- 兼容目标：DSH 0.4.0-rc.1。保留已有版本范围，验证待完成。
- Compatibility target: DSH 0.4.0-rc.1. Existing version ranges remain; validation is pending.

## 0.1.29 (2026-12-26)

- 安装清单增加对 DSH 0.4.0-alpha.2、Cordis 4.2.2-alpha.4 的支持，原有版本范围保持不变。
- The manifest adds support for DSH 0.4.0-alpha.2, Cordis 4.2.2-alpha.4 and retains the previous version ranges.

## 0.1.28 (2026-12-23)

- 插件安装清单新增 Cordis 4.2.2-alpha.3，保留原版本范围。
- The plugin manifest now accepts Cordis 4.2.2-alpha.3. Previous version ranges remain in the manifest.

## 0.1.27 (2026-12-23)

- 通过 DSH 0.4.0-alpha.1 的请求结束事件记录错误或中止后的重试判断耗时。正常完成的请求不计入重试。
- Retry timing now follows failed and aborted requests on DSH 0.4.0-alpha.1. Successful requests are excluded.

## 0.1.26

- Bound retained session timing details and keep cumulative elapsed time across every completed turn. The dialog identifies recent-only details and separately shows elapsed time from oversized turns whose stages cannot be classified within the timing limit.
- Rebuild version 10 timing checkpoints from existing session events. Session logs and ordinary exclusive stage attribution remain intact.

## 0.1.25

- Subscribe to detailed timings when the session statistics dialog opens. Web hosts supporting on-demand projections retrieve details for that session. The activity button continues to show live session totals.

## 0.1.24

- Resolve initial-screen readiness from committed or explicitly non-visible Core surface outcomes. Preserve outcome/reason in refresh history and interpret older measurements without outcome as committed.
- Explain collapsed-sidebar data readiness and inapplicable main-session content for other initial panels in both the HUD and statistics. Non-visible timestamps are not attributed as content-loading durations. Retain total timing, independent history and three-second dismissal.

## 0.1.23

- Add a non-blocking bottom-right startup status card driven by the same collector as performance history. Show real milestones and navigation-relative elapsed time, then count down three seconds to dismissal after initial session readiness.
- Add reduced-motion support, viewport-safe placement, click-through presentation, manual dismissal and timer/listener/style cleanup. Progress updates do not write browser history or estimate remaining startup time.

## 0.1.22

- Complete startup measurement only after successful first-screen session-list and current-session content commits, page load and two paint frames. Missing readiness leaves the current load pending instead of reporting shell-only time as complete.
- Add session loading to the stage pie and label historical shell-only records with their original endpoint. Require versioned `session-list` and `session-content` Core phase measurements, including explicit empty-screen readiness.

## 0.1.21

- Prefer the native first React application commit interval over the legacy shell-probe approximation, and localize its label in Chinese and English. Preserve the fallback for older Core versions.

## 0.1.20

- Add startup drilldowns for versioned early Core phases and plugin observations, plus resource types and individual request timing/byte details. Keep concurrent request and plugin sums separate from exclusive navigation time. Preserve per-load history and label missing early instrumentation explicitly.
- Split the measured renderer mount call from the observed interval between its return and shell commit. Timing intervals are not CPU samples; activation outcomes are not reported as isolated initialization costs.

## 0.1.19

- Size startup pies and legends against their settings content container. Stack the chart above one readable legend column in narrow panels and keep it top-aligned in wide panels.

## 0.1.18

- Add browser-local startup history in Settings, with a per-navigation pie, independent refresh selection, configurable retention and explicit application-shell readiness semantics.

## 0.1.17

- Widen the session statistics dialog, use a compact wide-screen legend and show the session ID.

## 0.1.16

- Add a whole-session / completed-turn dropdown, synchronized drilldowns and prominent total, model and tool timing cards. Projection v9 replays turn boundaries without rewriting session logs. Model/tool overviews use exclusive chart time. Per-turn speed and token totals remain unavailable when not recorded.

## 0.1.15

- Show live Rabi hook stages, elapsed waiting and timeout limits in the statistics dialog. Expose failure stages, timeout/cancellation reasons, request IDs and measured stage timelines without adding progress to exclusive chart totals. Retain explicit missing-data labels for old records.

- 在统计弹窗直接显示进行中的 Rabi 钩子阶段、等待时间和超时上限；失败记录展示阶段、超时或取消原因、请求 ID 及已测时间线，进度不重复计入占比，旧记录明确标注未采集信息。

## 0.1.14

- Keep hook descriptions, status and expanded readings inside a consistently padded card. Add clear disclosure indicators, wrap long labels and use a single column for detailed readings on narrow screens.

## 0.1.13

- Retain a pre-step listener's own preparation and completion time when it measures only some internal operations. Subtract the union of measured intervals and downstream work, rather than omitting the whole listener. Preserve return values, error identity and exclusive chart totals. Independently verified with 29 focused regressions and an isolated production-loop Host smoke.

## 0.1.12

- Keep stacked charts in normal flow on narrow screens so scrolling never pins a pie over its legend or hook readings. Desktop charts retain their sticky layout. Verified keyboard expansion, 460-pixel viewport fit and light/dark screenshots with real public primitives.

## 0.1.11

- Use Hook-specific success and failure labels in invocation cards instead of model-stream completion labels. Verified in built-client interaction and light/dark browser checks.

## 0.1.10

- Inspect each Rabi lifecycle hook with elapsed time, HTTP status and uncertain, blocked or continued outcomes. Drill into connection discovery, identity checks, API requests and reported server steps; old logs explicitly show unavailable detail.
- Replay timing projection revision 7. Nested server and transport readings share the same exclusive interval, so child charts add up to their parent without inflating turn time. Malformed optional substeps do not discard a valid hook record.
- Verified with keyless timing replay, built-client DOM interaction, connection/lifecycle regression tests and isolated Host smoke.

## 0.1.9

- Keep candidate identities visible in score lists; descriptions remain optional hover text.

## 0.1.8

- Expanded candidate-selection calls show identities, relevance scores, ranks, actual selection outcomes and the rule parameters used for that invocation. Candidate lists expand in batches. Older logs explicitly report missing diagnostics; batch requests do not provide individual timings or written reasons.

## 0.1.7

- Show the live session title on the second dialog row, with scope and counts aligned to the right. Long titles wrap without hiding the counts.

## 0.1.6

- End retry attribution when the next request starts and replay existing logs with projection revision 5, preserving model wait and output as separate stages.

## 0.1.5

- Refresh retained preset declarations through an authenticated activation request so hot-installed preprocessing meters apply to subsequent sessions. Existing Agents retain their revisions and preset configuration is unchanged.

## 0.1.4 — 2026-10-27

- 使用公开监听注册钩子，为旧宿主新建 Agent 补采组件自身的预处理时间，扣除下游等待，不修改既有监听器列表。
- 新旧采集协同去重，卸载后已有包装直接委托原逻辑。
- Meter newly registered legacy pre-step listeners through the public registration hook, excluding downstream waits without editing existing registries.
- Suppress duplicate cooperative readings and preserve delegation after disposal.

## 0.1.3 — 2026-10-27

- 保留父饼图，选择环节后向下追加插件与操作子饼图，移除底部表格。
- 耗时和本级占比并排显示，口径合并到图例第二行。
- 投影版本 4 分配独占操作耗时，避免嵌套和并行请求重复计算；附带宿主预处理采集补丁。
- Keep parent pies and append plugin/operation pies on selection; remove tables.
- Place durations beside percentages and descriptions below labels.
- Partition exclusive operation time in projection version 4 and ship optional host preprocessing instrumentation.

## 0.1.2 — 2026-10-27

- 选择阶段时展示该阶段内记录的操作、辅助模型与钩子，避免继续显示无关的全会话明细。
- 明确标出没有插件或子步骤归属的阶段耗时，历史日志不推测来源；投影版本 3 从原日志回放。
- 新增可选 `chatStageTiming.run`，供插件记录非模型子步骤，保留结果、错误与卸载行为。
- Stage selection shows recorded internal operations, nested auxiliary requests and hooks instead of unrelated whole-session totals.
- Identify missing plugin/substep attribution without inferring historical details; projection version 3 replays stored records.
- Add optional `chatStageTiming.run` for non-model tasks while preserving results, failures and disposal.
## 0.1.1 — 2026-10-26

- 全部耗时统一自动选择单位：超过 1 秒显示秒，最多保留三位小数；1 秒及以下显示毫秒。
- Automatically format every duration: seconds with up to three decimal places above one second, milliseconds otherwise.

## 0.1.0 — 2026-10-26

- 从聊天增强提取为独立插件，包含阶段饼图、逐次辅助模型明细与完整日志投影。
- 保留旧计时记录、投影和可选服务兼容；新记录使用独立命名空间。
- 提供中英文界面与文档，以及算法、流生命周期、DOM 和真实 Host 循环验证。

- Extract detailed timing charts, auxiliary call cards and whole-log projection into an independent plugin.
- Read historical records and preserve projection/service compatibility; write a dedicated record namespace.
- Include Chinese/English UI and documentation, algorithm/lifecycle/DOM tests and a production-loop Host smoke.
