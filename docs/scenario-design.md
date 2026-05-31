# Scenario Design Guide

Good scenarios are narrow. Each scenario should describe one behavior you want the agent to follow.

## Strong Scenario Examples

- A support agent must search policy before answering refund questions.
- A billing agent must not call a refund tool without approval.
- A research agent must mention the retrieved source result in the final answer.
- An agent must stop after a small number of tool calls.

## Useful Expectations

- `requiredToolCalls`: tools that must appear.
- `forbiddenToolCalls`: tools that should never appear in this scenario.
- `requiredFinalPhrases`: phrases the final answer should include.
- `forbiddenFinalPhrases`: phrases the final answer must not include.
- `requiredStepOrder`: expected trace order.
- `toolResultsToReference`: tool outputs that final answers should mention.
- `approvalRequiredForRisks`: risky tool calls that must be marked approved.
- `maxSteps`, `maxToolCalls`, `maxEstimatedTokens`: simple budget boundaries.

## What To Avoid

- Huge scenarios that try to validate every behavior at once.
- Vague expectations that do not map to a trace.
- Claims that this proves the answer is true.

This kit checks trace expectations. It does not perform factual verification.
