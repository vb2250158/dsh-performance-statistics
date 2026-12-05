import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire, registerHooks } from 'node:module'
import { resolve } from 'node:path'
import vm from 'node:vm'
import test from 'node:test'

test('built statistics modal renders an exclusive pie, selectable stages and exact operation readings', { skip: !process.env.DSH_SOURCE_ROOT }, async (testContext) => {
  const sourceRoot = process.env.DSH_SOURCE_ROOT
  const require = createRequire(resolve(sourceRoot, 'packages/client/ui-primitives/package.json'))
  const React = require('react'), { JSDOM } = require('jsdom')
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { url: 'http://localhost/' })
  dom.window.HTMLElement.prototype.scrollIntoView = function () {}
  dom.window.requestAnimationFrame = callback => setTimeout(callback, 16)
  dom.window.cancelAnimationFrame = clearTimeout
  const globals = { window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    requestAnimationFrame: callback => setTimeout(callback, 16), cancelAnimationFrame: clearTimeout,
    Element: dom.window.Element, HTMLElement: dom.window.HTMLElement, HTMLButtonElement: dom.window.HTMLButtonElement,
    Node: dom.window.Node, MutationObserver: dom.window.MutationObserver, getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true }
  const previous = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  const hooks = registerHooks({
    resolve(specifier, context, next) { return specifier.endsWith('.css') ? { url: new URL(specifier, context.parentURL).href, shortCircuit: true } : next(specifier, context) },
    load(url, context, next) { return url.endsWith('.css') ? { format: 'module', source: 'export default new Proxy({}, { get: (_, key) => String(key) })', shortCircuit: true } : next(url, context) },
  })
  const root = require('react-dom/client').createRoot(document.getElementById('app'))
  const disposers = []
  try {

    const primitiveDefinitions = new Map(), primitiveModules = new Map()
    window.__ModuleLoader__ = { load(definition) { primitiveDefinitions.set(definition.chunk ?? '.', definition) } }
    vm.runInThisContext(await readFile(require.resolve('@deepseek-ai/dsh-client-ui-primitives/client'), 'utf8'))
    const requirePrimitiveModule = name => {
      const key = name.startsWith('./') ? name.slice(2) : name
      if (!primitiveDefinitions.has(key)) return require(name)
      if (!primitiveModules.has(key)) primitiveModules.set(key, primitiveDefinitions.get(key).factory(requirePrimitiveModule))
      return primitiveModules.get(key)
    }
    const primitives = requirePrimitiveModule('.')

    let entry
    vm.runInNewContext(await readFile(new URL('../lib/client.js', import.meta.url), 'utf8'), {
      document, Intl, setTimeout, clearTimeout, setInterval: (...args) => setInterval(...args), clearInterval: (...args) => clearInterval(...args), window: Object.assign(dom.window, { __ModuleLoader__: { load(value) { entry = value } } }),
    })
    const plugin = entry.factory(name => name === 'react' ? React : name === 'react-dom' ? require('react-dom') : name === '@deepseek-ai/dsh-client-ui-goal' ? {} : primitives)

    const rows = [], dictionaries = new Map()
    let startupLanguage = 'zh'
    await plugin.apply({ effect(fn) { disposers.push(fn()) }, locale: { bind: id => (key, args = {}) => (id === 'startup-statistics' ? dictionaries.get(id)?.[startupLanguage]?.[key] ?? key : key === 'numberLocale' ? 'zh-CN' : key === 'milliseconds' ? '{value} 毫秒' : key === 'seconds' ? '{value} 秒' : key).replace('{value}', args.value ?? ''), register(id, value) { dictionaries.set(id, value); return () => {} } },
      remote: { async $mount() { return () => {} } }, get: () => ({}), configForms: { get: () => ({}) }, reflect: { provide: () => () => {}, get: () => ({ read() {} }) },
      slots: { inject(_key, fn) { fn() }, register(options, component) { rows.push({ options, component }); return () => {} } } })

    const activity = rows.find(row => row.options.name === 'conversation.composer.dock' && row.options.id === 'activity')
    assert.ok(activity)
    assert.ok(activity.options.priority < 0)
    const theme = await readFile(resolve(sourceRoot, 'packages/client/ui-theme/src/styles/design-platform.css'), 'utf8')
    const css = [...document.querySelectorAll('style')].find(style => style.textContent.includes('.dsh-session-statistics-summary')).textContent
    const tokens = [...new Set(css.match(/--dsw-alias-[a-z0-9-]+/g))]
    assert.deepEqual(tokens.filter(token => !theme.includes(`${token}:`)), [], 'All chart and dialog colors exist in the host theme')
    assert.equal(rows.filter(row => row.options.name === 'conversation.composer.dock' && row.options.id === 'usage').length, 0)
    const translate = language => (key, args = {}) => Object.entries(args).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), dictionaries.get(activity.options.locale)[language][key] ?? key)
    let stats = { turns: 1, steps: 1, turnMs: 17800, llmMs: 3300, toolMs: 1000, compactionMs: 999, otherMs: 14500,
      ttftMs: 3200, ttftSteps: 1, decodeMs: 1001, decodeTokens: 24 }
    const usage = { uncachedInputTokens: 31900, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 24 }
    let stages = { closedMs: 17800, turns: 1, firstOutputMs: 17700, firstOutputTurns: 1, measuredSpans: 2, incompleteSpans: 0,
      phases: { turnPrepare: 100, preStep: 2400, auxiliaryModel: 12000, modelWait: 3200, modelOutput: 100 },
      details: [{ kind: 'auxiliaryModel', name: 'fixture/judge', milliseconds: 12000, calls: 2, failed: 0 }],
      calls: [{ id: 'first', role: 'auxiliary', kind: 'auxiliaryModel', phase: 'end', turn: 0, step: 1,
        startTime: 100, endTime: 7100, firstTokenTime: 6100, provider: 'fixture', model: 'judge', plugin: 'dsh-jev-context-gate',
        operation: 'skill-catalog', parentKind: 'preStep', rules: [{ id: 'skill-rule', title: '技能选择规则' }], failed: false },
      { id: 'second', role: 'auxiliary', kind: 'auxiliaryModel', phase: 'end', turn: 0, step: 1,
        startTime: 7100, endTime: 12100, firstTokenTime: 11100, provider: 'fixture', model: 'judge', plugin: 'dsh-jev-context-gate',
        operation: 'before', parentKind: 'preStep', rules: [{ id: 'input-rule', title: '输入判断规则' }], failed: false }] }
    stages.work = [
      {kind:'preStep',plugin:'fixture-preprocessor',operation:'catalog-snapshot',operationId:'catalog',milliseconds:1600},
      {kind:'preStep',plugin:'fixture-context',operation:'context-ready',operationId:'context',milliseconds:800},
      {kind:'auxiliaryModel',plugin:'dsh-jev-context-gate',operation:'skill-catalog',operationId:'first',milliseconds:7000},
      {kind:'auxiliaryModel',plugin:'dsh-jev-context-gate',operation:'before',operationId:'second',milliseconds:5000},
    ]
    let t = translate('zh')
    let sessionTitle = '问候'
    const reads = []
    const render = () => root.render(React.createElement(activity.component, { sessionId: 'session-fixture-123', useProjection: name => {
      reads.push(name)
      return name === 'title' ? sessionTitle : name === 'sessionStats' ? stats : name === 'chatSessionTiming' ? stages : name === 'tokenUsage' ? usage : undefined
    }, t }))
    await React.act(async () => render())
    assert.deepEqual([...new Set(reads)], ['sessionStats'])

    const trigger = document.querySelector('[data-composer-stat="activity"]')
    assert.equal(document.querySelector('[role="dialog"]'), null)
    assert.match(trigger.textContent, /17.8 秒/)
    trigger.focus()
    await React.act(async () => trigger.click())
    assert.ok(reads.includes('chatSessionTiming'))

    stages.rounds = [{ turn: 0, closedMs: 17800, steps: 1, firstOutputMs: 17700, firstOutputTurns: 1, phases: stages.phases }]
    await React.act(async () => render())
    await React.act(async () => document.querySelector('[aria-label="统计范围: 全会话"]').click())
    await React.act(async () => [...document.querySelectorAll('[role="menuitem"]')].find(row => row.textContent.includes('第 1 轮')).click())
    assert.match(document.querySelector('.dsh-session-statistics-session-counts').textContent, /第 1 轮/)
    assert.equal(document.querySelector('.dsh-session-statistics-token-grid'), null)
    await React.act(async () => document.querySelector('[aria-label="统计范围: 第 1 轮"]').click())
    await React.act(async () => [...document.querySelectorAll('[role="menuitem"]')].find(row => row.textContent === '全会话').click())

    const dialog = document.querySelector('[role="dialog"]')
    assert.equal(dialog.querySelector('.dsh-session-statistics-session-title').textContent, '问候')
    assert.equal(dialog.querySelector('.dsh-session-statistics-session-id').textContent, '会话 ID: session-fixture-123')
    assert.equal(dialog.querySelector('.dsh-session-statistics-session-counts').textContent, '全会话 · 1 轮 · 1 步')
    assert.match(dialog.querySelector('.dsh-session-statistics-summary').textContent, /总.*模型耗时.*工具耗时/s)
    sessionTitle = '更新后的会话标题'.repeat(20)
    await React.act(async () => render())
    assert.equal(dialog.querySelector('.dsh-session-statistics-session-title').textContent, sessionTitle)
    sessionTitle = null
    await React.act(async () => render())
    assert.equal(dialog.querySelector('.dsh-session-statistics-session-title').textContent, '未命名会话')
    assert.equal(dialog.getAttribute('aria-modal'), 'true')
    assert.match(dialog.textContent, /12 秒/)
    assert.match(dialog.textContent, /3.2 秒/)
    assert.equal(dialog.querySelectorAll('table').length, 0, 'Pies replace the old detail tables')
    assert.match(dialog.textContent, /31,900/)
    assert.doesNotMatch(dialog.textContent, /其他处理与等待/)
    assert.match(dialog.textContent, /同一毫秒只计入一个环节/)
    assert.match(dialog.textContent, /17.7 秒/)
    assert.equal(dialog.querySelectorAll('svg[role="img"]').length, 1)
    const fractions = () => [...dialog.querySelectorAll('[data-pie-level="0"] circle[data-stage]')].map(circle => Number(circle.getAttribute('stroke-dasharray').split(' ')[0]) / (2 * Math.PI * 82))
    assert.ok(Math.abs(fractions().reduce((sum, value) => sum + value, 0) - 1) < 0.000001)
    const rootLegend = key => dialog.querySelector('[data-pie-level="0"] [data-stage-legend="' + key + '"]')
    const waitLegend = rootLegend('modelWait')
    assert.match(waitLegend.querySelector('.dsh-session-statistics-legend-value').textContent, /3.2 秒.*18%/)
    assert.match(waitLegend.querySelector('.dsh-session-statistics-legend-scope').textContent, /已记录请求派发/)
    await React.act(async () => rootLegend('preStep').click())
    assert.equal(dialog.querySelectorAll('svg[role="img"]').length, 2, 'Selection appends a child pie while keeping the parent')
    assert.match(dialog.querySelector('[data-breakdown="preStep"]').textContent, /输入预处理.*处理明细/)
    assert.match(dialog.querySelector('[data-breakdown="preStep"]').textContent, /fixture-preprocessor.*1.6 秒.*66.7%/s)
    assert.equal(dialog.querySelectorAll('table').length, 0)
    await React.act(async () => dialog.querySelector('[data-pie-level="1"] [data-stage-legend="fixture-preprocessor"]').click())
    assert.equal(dialog.querySelectorAll('svg[role="img"]').length, 3)
    assert.match(dialog.querySelector('[data-pie-level="2"]').textContent, /catalog-snapshot/)
    await React.act(async () => rootLegend('auxiliaryModel').click())
    assert.equal(dialog.querySelectorAll('svg[role="img"]').length, 2, 'Changing an ancestor discards the previous descendant pies')
    await React.act(async () => dialog.querySelector('[data-pie-level="1"] [data-stage-legend="dsh-jev-context-gate"]').click())
    await React.act(async () => dialog.querySelector('[data-pie-level="2"] [data-stage-legend="skill-catalog"]').click())
    assert.equal(dialog.querySelectorAll('[data-auxiliary-call]').length, 1)
    const callButton = dialog.querySelector('[data-auxiliary-call="first"] button')
    assert.match(callButton.textContent, /技能候选筛选.*技能选择规则/s)
    await React.act(async () => callButton.click())
    assert.equal(callButton.getAttribute('aria-expanded'), 'true')
    const callDetails = dialog.querySelector('[data-auxiliary-call="first"]').textContent
    assert.match(callDetails, /本次调用未采集逐项评分/)
    stages.calls[0].selectionId = 'skills-one'
    stages.selections = [{ id: 'skills-one', ruleId: 'skill-rule', ruleTitle: '技能选择规则', mode: 'top', value: 2, threshold: 0.5, action: 'prune',
      candidates: Array.from({ length: 51 }, (_, i) => ({ name: `candidate-${i}`, score: (51 - i) / 51, rank: i + 1, selected: i < 2 })) },
    { id: 'different-invocation', ruleId: 'another', ruleTitle: '另一次筛选', mode: 'top', value: 1, threshold: 0.5,
      candidates: [{ name: 'unrelated-candidate', score: 1, rank: 1, selected: true }] }]
    stages.selections[0].candidates[0].label = 'A long description that must not replace the candidate name'
    await React.act(async () => render())
    const selection = dialog.querySelector('[data-candidate-selection="skills-one"]')
    assert.match(selection.textContent, /候选 51 项 · 保留 2 项 · 剔除 49 项/)
    assert.match(selection.textContent, /最低相关性分数: 50%/)
    assert.match(selection.textContent, /#1 candidate-0.*100% · 保留/)
    assert.doesNotMatch(selection.textContent, /A long description/)
    assert.doesNotMatch(selection.textContent, /unrelated-candidate/)
    assert.equal(selection.querySelectorAll('li').length, 50)
    await React.act(async () => selection.querySelector('button').click())
    assert.equal(selection.querySelectorAll('li').length, 51)
    assert.match(selection.textContent, /没有逐项文字理由/)
    stages.selections[0].action = 'inject-extra'
    await React.act(async () => render())
    assert.match(selection.textContent, /候选 51 项 · 选中 2 项 · 未选中 49 项/)
    assert.doesNotMatch(selection.textContent, /剔除/)
    assert.match(callDetails, /dsh-jev-context-gate/)
    assert.match(callDetails, /6 秒/)
    assert.match(callDetails, /1,000 毫秒/)
    assert.match(callDetails, /7 秒/)
    await React.act(async () => rootLegend('auxiliaryModel').click())
    assert.equal(dialog.querySelectorAll('svg[role="img"]').length, 1)
    assert.equal(dialog.querySelectorAll('[data-auxiliary-call]').length, 0)

    stages = { ...stages, phases: { rabiHook: 1000 }, closedMs: 1000, operations: [
      { id: 'old-hook', kind: 'rabiHook', hookId: 'old', operation: 'SessionStart', operationPath: ['SessionStart'],
        startTime: 0, endTime: 200, turn: 1, step: 1, statusCode: 200, outcome: 'passed' },
      { id: 'stop-hook', kind: 'rabiHook', hookId: 'stop', operation: 'Stop', operationPath: ['Stop'],
        startTime: 200, endTime: 1000, turn: 1, step: 1, statusCode: 503, outcome: 'failed', failed: true, uncertain: true },
      { id: 'stop-host', kind: 'rabiHook', hookId: 'stop', operationPath: ['Stop', 'host-discovery'], startTime: 200, endTime: 300 },
      { id: 'stop-server', kind: 'rabiHook', hookId: 'stop', operationPath: ['Stop', 'manager-request', 'plan-completion'], startTime: 300, endTime: 1000 },
    ], work: [
      { kind: 'rabiHook', plugin: 'dsh-rabiroute-agent', operationId: 'old-hook', operationPath: ['SessionStart'], milliseconds: 200 },
      { kind: 'rabiHook', plugin: 'dsh-rabiroute-agent', operationId: 'stop-host', operationPath: ['Stop', 'host-discovery'], milliseconds: 100 },
      { kind: 'rabiHook', plugin: 'dsh-rabiroute-agent', operationId: 'stop-server', operationPath: ['Stop', 'manager-request', 'plan-completion'], milliseconds: 700 },
    ] }
    await React.act(async () => render())
    await React.act(async () => rootLegend('rabiHook').click())
    assert.equal(dialog.querySelectorAll('[data-hook-call]').length, 2)
    for (const card of dialog.querySelectorAll('[data-hook-call]')) {
      assert.equal(card.querySelectorAll(':scope > p').length, 0, 'Hook descriptions share the padded card body')
      assert.equal(card.querySelectorAll(':scope > .dsh-session-statistics-call-body > p').length, 3)
      assert.ok(card.querySelector('.dsh-session-statistics-call-duration'))
    }
    assert.match(dialog.querySelector('[data-hook-call="old"]').textContent, /会话开始.*200 毫秒.*处理成功.*HTTP 状态: 200.*内部连接和后台步骤未采集/s)
    assert.match(dialog.querySelector('[data-hook-call="stop"]').textContent, /回复结束.*800 毫秒.*处理结果待核对.*HTTP 状态: 503/s)
    assert.equal(dialog.querySelector('[data-hook-call="stop"] button').getAttribute('aria-expanded'), 'true', 'Failures expose their readings immediately')
    await React.act(async () => dialog.querySelector('[data-hook-call="stop"] button').click())
    await React.act(async () => dialog.querySelector('[data-hook-call="stop"] button').click())
    assert.ok(dialog.querySelector('[data-hook-call="stop"] .dsh-session-statistics-call-body .dsh-session-statistics-hook-details'))
    assert.equal(dialog.querySelector('[data-hook-call="stop"] button').getAttribute('aria-expanded'), 'true')
    assert.match(dialog.querySelector('[data-hook-call="stop"]').textContent, /查询 Host 状态.*100 毫秒.*Rabi 接口请求 \/ 计划完成检查与回传.*700 毫秒/s)
    assert.match(dialog.querySelector('[data-hook-call="stop"]').textContent, /父子步骤可能嵌套/)
    await React.act(async () => dialog.querySelector('[data-pie-level="1"] [data-stage-legend="dsh-rabiroute-agent"]').click())
    await React.act(async () => dialog.querySelector('[data-pie-level="2"] [data-stage-legend="Stop"]').click())
    assert.match(dialog.querySelector('[data-pie-level="3"]').textContent, /查询 Host 状态.*100 毫秒/s)
    await React.act(async () => dialog.querySelector('[data-pie-level="3"] [data-stage-legend="manager-request"]').click())
    assert.match(dialog.querySelector('[data-pie-level="4"]').textContent, /计划完成检查与回传.*700 毫秒/s)
    assert.equal(dialog.querySelectorAll('[data-hook-call]').length, 1)
    t = translate('en')
    await React.act(async () => render())
    assert.match(dialog.textContent, /Individual Rabi hooks/)
    assert.match(dialog.querySelector('[data-pie-level="4"]').textContent, /Plan completion checks and delivery/)
    t = translate('zh')
    stats = { ...stats, toolMs: 35600 }
    await React.act(async () => render())
    assert.ok(Math.abs(fractions().reduce((sum, value) => sum + value, 0) - 1) < 0.000001, 'Parallel work totals cannot inflate pie shares')
    await React.act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    assert.equal(document.querySelector('[role="dialog"]'), null)
    assert.ok(document.activeElement === trigger, 'Escape restores focus to the statistics trigger')
    reads.length = 0
    await React.act(async () => render())
    assert.deepEqual([...new Set(reads)], ['sessionStats'])
    stages = { ...stages, phases: {}, work: [], closedMs: 60397, calls: [], operations: [
      { id: 'legacy-failure', kind: 'rabiHook', hookId: 'failure', operation: 'Stop', operationPath: ['Stop'], startTime: 0, endTime: 60397, turn: 1, step: 0, statusCode: 0, failed: true, outcome: 'failed', uncertain: true },
      { id: 'endpoint-failure', kind: 'rabiHook', hookId: 'failure', operationPath: ['Stop', 'endpoint-hint'], startTime: 0, endTime: 11885 },
      { id: 'request-failure', kind: 'rabiHook', hookId: 'failure', operationPath: ['Stop', 'manager-request'], startTime: 11885, endTime: 60395, failed: true },
    ], liveHooks: [{ handlerId: 'running', turn: 2, point: 'Stop', startedAt: Date.now() - 2000, timeoutMs: 60000,
      progress: { path: ['manager-request', 'response-headers'], phase: 'started', elapsedMs: 2000 } }] }
    await React.act(async () => render())
    await React.act(async () => document.querySelector('[data-composer-stat="activity"]').click())
    let currentDialog = document.querySelector('[role="dialog"]')
    assert.match(currentDialog.textContent, /正在执行的 Rabi 钩子.*上限.*60 秒.*正在等待.*响应头/s)
    const previousElapsed = currentDialog.querySelector('[data-live-elapsed]').textContent
    await React.act(async () => new Promise(resolve => setTimeout(resolve, 300)))
    assert.notEqual(currentDialog.querySelector('[data-live-elapsed]').textContent, previousElapsed)
    const failure = currentDialog.querySelector('[data-hook-call="failure"]')
    assert.match(failure.textContent, /未收到完整 HTTP 响应/)
    assert.doesNotMatch(failure.textContent, /HTTP 状态: 0|处理成功|请求超时/)
    assert.match(failure.textContent, /失败阶段: Rabi 接口请求.*旧记录未采集结束原因/s)
    assert.match(failure.textContent, /未采集到服务端细分步骤/)
    assert.match(failure.querySelector('[data-hook-step="endpoint-hint"]').textContent, /11\.885 秒/)
    assert.match(failure.querySelector('[data-hook-step="manager-request"]').textContent, /48\.51 秒/)
    stages.liveHooks[0].progress.phase = 'completed'
    await React.act(async () => render())
    assert.match(currentDialog.querySelector('[data-live-hook]').textContent, /阶段已完成/)
    stages.operations[0].diagnostic = { timeoutMs: 60000, reason: 'timeout', stage: ['manager-request', 'response-headers'], requestId: 'fixture-visible-id' }
    stages.liveHooks = []
    t = translate('en')
    await React.act(async () => render())
    assert.equal(currentDialog.querySelector('[data-live-hook]'), null)
    assert.match(failure.textContent, /No complete HTTP response received.*Failed stage: Rabi API request \/ Wait for HTTP response headers.*Request timed out.*fixture-visible-id/s)
    stages.operations[0].diagnostic.reason = 'aborted'
    await React.act(async () => render())
    assert.match(failure.textContent, /Request cancelled/)
    assert.doesNotMatch(failure.textContent, /Request timed out/)
    stages = { ...stages, turns: 266, detailsLimited: true, unattributedTurns: 1, openAttributionLimited: true,
      phases: { timingUnattributed: 60397 }, rounds: [{ turn: 265, closedMs: 60397, steps: 1,
        firstOutputMs: 0, firstOutputTurns: 0, phases: { timingUnattributed: 60397 }, unattributedTurns: 1 }] }
    await React.act(async () => render())
    assert.match(currentDialog.textContent, /Individual readings and selectable turns cover recent records/)
    assert.match(currentDialog.textContent, /Elapsed time above the detail limit/)
    assert.match(currentDialog.textContent, /The current turn exceeded the timing detail limit/)
    await React.act(async () => document.querySelector('[aria-label="Statistics range: Whole session"]').click())
    assert.ok([...document.querySelectorAll('[role="menuitem"]')].some(row => row.textContent === 'Turn 266'))
    await React.act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    await React.act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    stats = { ...stats, turnMs: undefined, otherMs: undefined, compactionMs: undefined, ttftSteps: 0, decodeMs: 0 }
    stages = undefined
    t = translate('en')
    await React.act(async () => render())
    await React.act(async () => document.querySelector('[data-composer-stat="activity"]').click())
    assert.match(document.querySelector('[role="dialog"]').textContent, /Unavailable/)
    assert.match(document.querySelector('[role="dialog"]').textContent, /Stage projection is not available yet/)
    assert.equal(document.querySelector('svg[role="img"]'), null)
    await React.act(async () => document.querySelector('[aria-label="Close session statistics"]').click())
    stats = undefined
    await React.act(async () => render())
    await React.act(async () => document.querySelector('[data-composer-stat="activity"]').click())
    assert.match(document.querySelector('[role="dialog"]').textContent, /Whole-log statistics are not available yet/)
    const startup = rows.find(row => row.options.id === 'startup-performance')
    assert.ok(startup, 'Startup page contributes to the public settings section')
    assert.ok(rows.some(row => row.options.id === 'startup-performance-probe'))
    const history = startup.options.inject().history
    history.record({ id: 'load-1', at: 1, total: 100, phases: [{ key: 'client', milliseconds: 100, ratio: 1 }],
      resources: [{ key: 'bundle', label: 'dsh-fixture/client.js', type: 'script', start: 10, end: 80, request: 20, download: 50, bytes: 120, decodedBytes: 250 }],
      measures: [{ key: 'phase', kind: 'phase', stage: 'plugins', start: 10, end: 90 },
        { key: 'mount', kind: 'phase', stage: 'mount', start: 88, end: 92 },
        { key: 'react', kind: 'phase', stage: 'react-mount', start: 90, end: 99 },
        { key: 'plugin', kind: 'plugin', stage: 'plugins', plugin: 'dsh-fixture', state: 'pending', start: 20, end: 80 }] })
    history.record({ id: 'load-2', at: 2, total: 200, phases: [{ key: 'paint', milliseconds: 200, ratio: 1 }] })
    await React.act(async () => root.render(React.createElement(startup.component, { history })))
    assert.match(document.querySelector('[data-startup-settings]').textContent, /200/)
    await React.act(async () => document.querySelector('[aria-label="刷新记录"]').click())
    const loadOne = [...document.querySelectorAll('[role="menuitem"]')].find(row => row.textContent.includes('100'))
    assert.ok(loadOne)
    await React.act(async () => loadOne.click())
    assert.match(document.querySelector('[data-startup-settings] svg').textContent, /100/)
    assert.match(document.querySelector('[data-startup-settings]').textContent, /旧记录仅统计到应用外壳/)
    assert.match(document.querySelector('[data-startup-settings] svg').textContent, /旧口径/)
    await React.act(async () => document.querySelector('[data-startup-settings] [data-stage-legend="client"]').click())
    assert.match(document.querySelector('[data-startup-measured] [data-stage-legend="react-mount"]').textContent, /React 应用首次提交/)
    startupLanguage = 'en'
    await React.act(async () => root.render(React.createElement(startup.component, { history })))
    assert.match(document.querySelector('[data-startup-measured] [data-stage-legend="react-mount"]').textContent, /First React application commit/)
    startupLanguage = 'zh'
    await React.act(async () => root.render(React.createElement(startup.component, { history })))
    await React.act(async () => document.querySelector('[data-startup-measured] [data-stage-legend="plugins"]').click())
    await React.act(async () => document.querySelector('[data-startup-measured] [data-stage-legend="dsh-fixture"]').click())
    assert.ok(document.querySelector('[data-startup-measured] [data-stage-legend="pending"]'))
    assert.ok(document.querySelector('[data-startup-resources]'))
    await React.act(async () => document.querySelector('[data-startup-resources] [data-stage-legend="script"]').click())
    await React.act(async () => document.querySelector('[data-startup-resources] [data-stage-legend="bundle"]').click())
    assert.match(document.querySelector('[data-startup-resource]').textContent, /dsh-fixture\/client.js.*20.*50.*120.*250/)
    history.record({ id: 'load-na', at: 3, total: 300, criterion: 'session-first-screen', phases: [{ key: 'sessionLoad', milliseconds: 300, ratio: 1 }],
      measures: [{ key: 'list-na', kind: 'phase', stage: 'session-list', outcome: 'not-visible', reason: 'sidebar-collapsed', start: 0, end: 200 },
        { key: 'content-na', kind: 'phase', stage: 'session-content', outcome: 'not-visible', reason: 'initial-main-panel', start: 0, end: 250 }] })
    await React.act(async () => root.render(React.createElement(startup.component, { key: 'na-screen', history })))
    assert.match(document.querySelector('[data-startup-settings]').textContent, /列表数据已就绪.*未展开.*主会话内容不适用.*不表示该面板内容已加载/)
    assert.match(document.querySelector('[data-startup-settings] svg').textContent, /当前首屏就绪耗时/)
    await React.act(async () => document.querySelector('[data-startup-settings] [data-stage-legend="sessionLoad"]').click())
    assert.equal(document.querySelector('[data-startup-measured] [data-stage-legend="session-content"]'), null, 'N/A timestamp is not a content loading duration')
    assert.equal(document.querySelector('[data-startup-measured] [data-stage-legend="session-list"]'), null)
    const feedback = rows.find(row => row.options.id === 'startup-performance-feedback')
    assert.ok(feedback)
    let status = { phase: 'list', steps: 1 }, clock = 1200, listener
    const collector = { getSnapshot: () => status, subscribe: fn => { listener = fn; return () => { listener = undefined } } }
    const now = () => clock
    testContext.mock.timers.enable({ apis: ['setInterval'] })
    await React.act(async () => root.render(React.createElement(feedback.component, { collector, now })))
    assert.match(document.querySelector('[data-startup-feedback]').textContent, /首屏会话列表.*1 \/ 4/)
    assert.match(document.querySelector('[data-startup-feedback]').textContent, /1.2 秒/)
    status = { phase: 'content', steps: 2 }; await React.act(async () => listener())
    assert.match(document.querySelector('[data-startup-feedback] [role="status"]').textContent, /当前会话内容/)
    clock = 2200; status = { phase: 'complete', steps: 4, completedAt: 2200 }
    await React.act(async () => listener())
    assert.match(document.querySelector('[data-startup-feedback]').textContent, /统计已结束.*3 秒后收起/)
    clock = 4200; await React.act(async () => testContext.mock.timers.tick(250))
    assert.match(document.querySelector('[data-startup-feedback]').textContent, /1 秒后收起/)
    clock = 5300; await React.act(async () => testContext.mock.timers.tick(250))
    assert.equal(document.querySelector('[data-startup-feedback]'), null)
    clock = 6000
    status = { phase: 'content', steps: 2, visibility: [{ stage: 'session-list', reason: 'sidebar-collapsed' }] }
    await React.act(async () => root.render(React.createElement(feedback.component, { key: 'na-feedback', collector, now })))
    assert.match(document.querySelector('[data-startup-feedback]').textContent, /列表数据已就绪.*侧栏折叠.*未展开/)
    assert.doesNotMatch(document.querySelector('[data-startup-feedback]').textContent, /列表已显示/)
    status = { phase: 'complete', steps: 4, completedAt: 6000, visibility: [...status.visibility, { stage: 'session-content', reason: 'initial-main-panel' }] }
    await React.act(async () => listener())
    assert.match(document.querySelector('[data-startup-feedback]').textContent, /当前首屏已就绪.*当前可见首屏已就绪.*主会话内容不适用.*不表示该面板内容已加载.*3 秒后收起/)
    assert.doesNotMatch(document.querySelector('[data-startup-feedback]').textContent, /首屏会话加载完成/)
    testContext.mock.timers.reset()
  } finally {

    await React.act(async () => root.unmount())
    for (const dispose of disposers.reverse()) if (typeof dispose === 'function') dispose()
    assert.equal(document.querySelectorAll('.dsh-session-statistics').length, 0)
    assert.ok(![...document.querySelectorAll('style')].some(style => style.textContent.includes('.dsh-session-statistics-summary')))
    assert.ok(![...document.querySelectorAll('style')].some(style => style.textContent.includes('.dsh-startup-feedback')))
    hooks.deregister(); dom.window.close()
    for (const [key, descriptor] of Object.entries(previous)) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key] }
  }
})
