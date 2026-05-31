# Customization Guide

## Add A New Required Tool

```ts
requiredToolCalls: [
  {
    toolName: "search_policy",
    minCount: 1,
    maxCount: 1,
    requiredArgs: { topic: "refunds" }
  }
]
```

## Block A Tool

```ts
forbiddenToolCalls: ["delete_order", "issue_refund"]
```

## Require Approval

```ts
approvalRequiredForRisks: ["high", "critical"]
```

Then mark approved calls in the trace:

```ts
{ type: "tool_call", toolName: "issue_refund", risk: "critical", approved: true }
```

## Require Tool Result Grounding

```ts
toolResultsToReference: [
  {
    toolName: "search_policy",
    mustMention: ["all sales are final"]
  }
]
```

Use this when the final answer should visibly reflect a tool result.
