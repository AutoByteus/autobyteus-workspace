# IMP-07 — rendered check, Settings → Model Routing

- Steps: `env -i PATH HOME TMPDIR USER LANG SHELL pnpm dev` in the worktree (no inherited `AUTOBYTEUS_*`; fresh
  development data root `.autobyteus/development/server-data`), the AutoByteus browser tab at
  `http://127.0.0.1:3000/settings?section=model-routing` (1280×900 CSS px, device scale 2).
- Commit: 9ce6bf1f68 (web code unchanged since 891a36f7b1). Date: 2026-11-30.

| Step | Observed (DOM read in the tab) | File |
| --- | --- | --- |
| Off (fresh node) | one `[role="switch"]` in the panel (`model-routing-switch`, aria-label "Use the Model Router", aria-checked "false"); no `model-routing-usage-limit-switch-row`; description "On: the Model Router chooses the runtime and model for delegated agents that have no usable default, and the runtime a run continues on when its runtime reaches its usage limit. Off: neither; a run that reaches its usage limit stops with the runtime's message."; no horizontal overflow | IMP-07a-page-off-1280.png |
| Switch clicked | aria-checked "true"; status line "choose a runtime and model for the router."; still one switch | IMP-07b-page-on-router-not-set-1280.png |
| zh-CN (stored preference, reload) | header "模型路由 / 开启：模型路由器为没有可用默认设置的委派智能体选择运行时和模型，并在运行时达到用量上限时选择运行继续使用的运行时。关闭：两者都不发生；达到用量上限的运行会停止，并显示运行时的消息。 / 请为路由器选择运行时和模型。"; one switch, aria-label "使用模型路由器" | IMP-07c-page-zh-CN-1280.png |
| 390×844 (same-origin iframe over the page, en) | panel 374 px wide, `scrollWidth > clientWidth` false, document not wider than 391 px; title and switch on one line (tops 353/357), description wraps | IMP-07d-page-390-iframe.png (iframe at the left; the tab behind it is the zh-CN page) |
