PRODUCT SUMMARY:
Free TypeScript scenario testing starter for AI agent traces, tool calls, approvals, final answers, and failure reports.

FULL GUMROAD DESCRIPTION:
Catch agent behavior regressions before they reach users.

AI Agent Scenario Test Kit gives your TypeScript app a small local way to test AI agent traces against expected tool calls, approvals, final answers, and failure reports.

This is a downloadable source-code kit, not a hosted SaaS.

What this helps you build:

- Check whether an agent called the required tool
- Block traces that used forbidden tools
- Verify required tool arguments
- Flag risky tool calls that were not approved
- Check whether the final answer references important tool results
- Catch repeated tool-call loops
- Generate Markdown or JSON scenario reports
- Run agent scenario checks from a CLI or CI workflow

What's included:

- TypeScript scenario evaluator
- Required tool-call checks
- Forbidden tool-call checks
- Required argument checks
- Risk approval checks
- Required step-order checks
- Final answer phrase checks
- Tool-result reference checks
- Step, tool-call, repeated-call, and token-estimate limits
- Markdown report generator
- JSON report generator
- CLI runner
- Passing demo
- Intentional failure demo
- JSON report demo
- JSON scenario fixtures
- Next.js route reference
- GitHub Actions workflow reference
- Vitest test suite
- Quickstart guide
- Scenario design guide
- CI workflow guide
- Failure modes guide
- Production checklist
- Customization guide
- Buyer checklist, package contents, MIT license, and refund policy

Tech stack:

- TypeScript
- Node.js
- Vitest
- TSX
- npm

How you can use it:

- Start with the included passing and failing examples
- Copy the scenario evaluator into an existing TypeScript app
- Adapt scenario fixtures for your own agent traces
- Run the CLI before shipping prompt, routing, or tool changes
- Use the reports as a lightweight review artifact
- Extend the checks for your own tool-risk rules

Who this is for:

- Indie hackers building AI agents
- SaaS builders adding tool-using AI workflows
- Developers testing agent traces before release
- Builders using Codex, Cursor, Claude Code, or similar coding tools
- Teams that want a readable local starting point before adopting heavier eval or observability platforms

Who this is not for:

- No-code users
- Buyers expecting a hosted dashboard
- Teams needing certified AI safety, security, privacy, or compliance controls
- Users expecting complete production monitoring
- Users expecting automatic instrumentation for every agent framework
- Users expecting this kit to prove that AI answers are factually correct

Important notes:

This is source code, not a hosted service.

This is not a complete AI eval platform, production monitoring system, security product, or compliance product. It does not guarantee revenue, security, compliance, model behavior, factual correctness, agent safety, or production readiness.

You must review, test, and adapt the code before using it with real users, production data, regulated workflows, destructive tools, payments, or high-risk AI actions.

Third-party APIs, model behavior, agent framework behavior, package versions, and platform policies may change over time.

Requirements:

- Node.js 20 or newer recommended
- npm
- Basic TypeScript knowledge
- No real AI provider key is required for the demos

License:

MIT License. You may use and adapt this free kit for personal, internal, commercial, or client projects.

Do not imply ArchiNode certifies, reviews, operates, or monitors your production agent workflow.

Refund policy:

This kit is listed as a free product. No paid refund exposure is intended for this release.

Free GitHub repo:

You can review the public Lite repo before downloading:

GITHUB_URL_PLACEHOLDER

Use it as a clean starting point for local agent scenario tests, then adapt the expectations to your own product.

Created by ArchiNode.

ADDITIONAL DETAILS:
- Free TypeScript source kit
- No API key required
- Scenario evaluator and CLI
- Passing and failing demos
- Markdown and JSON reports
- Next.js route reference
- CI workflow reference

SEARCH KEYWORDS:
typescript, ai agent, agent testing, tool calls, ai evals, llm testing, scenario testing, agent traces, developer tools, codex, cursor, claude code, vitest, ai workflow, free source kit

RISKY CLAIMS REMOVED:
- Complete AI evaluation platform
- Production monitoring
- Agent safety guarantee
- Security or compliance guarantee
- Exact replay for every provider
- Replacement for LangSmith, Braintrust, or OpenTelemetry

FINAL FACT-CHECK CHECKLIST:
- Confirm the ZIP includes all files listed in the page
- Confirm tests pass
- Confirm typecheck and build pass
- Confirm npm pack and clean consumer import pass
- Confirm the GitHub URL is final
- Confirm Gumroad price is USD 0
- Confirm cover and thumbnail have no clipped text
