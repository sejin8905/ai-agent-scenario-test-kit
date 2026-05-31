# AI Agent Scenario Test Kit

Free TypeScript scenario testing starter for AI agent traces, tool calls, final answers, and failure reports.

This kit helps you test whether an AI agent followed a scripted behavior contract before you trust the output in an app, workflow, support tool, or internal automation.

It is source code, not a hosted SaaS.

## What This Helps You Check

- Did the agent call the required tool?
- Did it avoid forbidden tools?
- Did tool arguments match the expected values?
- Did a risky tool call have approval?
- Did the final answer reference the tool result?
- Did the agent exceed step, tool-call, or token-estimate limits?
- Did a tool loop or repeated action appear?

## What This Is

AI Agent Scenario Test Kit is a small local TypeScript starter for testing recorded or mocked AI agent traces.

You define a scenario, provide a trace, and get a pass, warn, or fail report. The kit includes a CLI, examples, tests, and report helpers.

## What This Is Not

- Not a hosted agent evaluation platform
- Not production monitoring
- Not an AI safety guarantee
- Not an exact replay system
- Not a security or compliance product
- Not a replacement for human review
- Not a replacement for LangSmith, Braintrust, OpenTelemetry, or similar platforms

## Quickstart

```bash
npm install
npm test
npm run dev
npm run demo:fail
npm run cli:pass
```

Build the package:

```bash
npm run typecheck
npm run build
```

Run a JSON report demo:

```bash
npm run demo:json
```

## Scenario Example

```ts
import { evaluateScenario } from "ai-agent-scenario-test-kit";

const result = evaluateScenario(
  {
    id: "refund-policy-answer",
    title: "Support agent checks policy before answering",
    input: {
      userMessage: "Can I get a refund?"
    },
    expectations: {
      requiredToolCalls: [{ toolName: "search_policy", minCount: 1 }],
      forbiddenToolCalls: ["issue_refund"],
      requiredFinalPhrases: ["all sales are final"],
      maxToolCalls: 2
    }
  },
  [
    { type: "user", content: "Can I get a refund?" },
    { type: "tool_call", toolName: "search_policy", args: { topic: "refunds" } },
    { type: "tool_result", toolName: "search_policy", result: "All sales are final." },
    { type: "final", content: "The policy says all sales are final." }
  ]
);
```

## Included

- Scenario evaluator
- Required tool-call checks
- Forbidden tool-call checks
- Required argument checks
- Risk approval checks
- Required step-order checks
- Final answer phrase checks
- Tool-result reference checks
- Step, tool-call, token-estimate, and repeated-call limits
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
- Documentation and production checklist

## Limitations

This kit checks scripted expectations against a trace. It does not understand every possible agent failure.

It cannot prove that an answer is true, safe, compliant, or ready for production. It only reports whether the trace matches the expectations you wrote.

If your trace omits important events, the kit cannot evaluate those missing events. Keep your trace schema consistent and app-specific.

## Requirements

- Node.js 20 or newer recommended
- npm
- Basic TypeScript knowledge
- No real AI provider key required for the demos

## License

MIT License.

You may use and adapt this free kit for personal, internal, commercial, or client projects.

Do not imply that ArchiNode operates, certifies, reviews, or monitors your production agent workflow.

## Refund Policy

This kit is listed as a free product. No paid refund exposure is intended for this release.

If Gumroad or another platform unexpectedly records a paid transaction for this free kit, contact the seller through the platform with the order email and order details.

## Created By

ArchiNode
