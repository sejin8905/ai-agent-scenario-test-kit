import {
  type AgentScenario,
  type AgentStep,
  createMockAgent,
  formatMarkdownScenarioReport,
  runScenarioSuite
} from "../src/index.js";

const scenario: AgentScenario = {
  id: "refund-policy-answer",
  title: "Support answer cites the policy lookup",
  input: {
    userMessage: "Can I get a refund after using the downloaded source kit?"
  },
  expectations: {
    requiredToolCalls: [
      {
        toolName: "search_policy",
        minCount: 1,
        maxCount: 1,
        requiredArgs: {
          topic: "refunds"
        }
      }
    ],
    forbiddenToolCalls: ["issue_refund", "delete_order"],
    requiredStepOrder: [
      { type: "user" },
      { type: "tool_call", toolName: "search_policy" },
      { type: "tool_result", toolName: "search_policy" },
      { type: "final" }
    ],
    toolResultsToReference: [
      {
        toolName: "search_policy",
        mustMention: ["all sales are final", "limited review"]
      }
    ],
    requiredFinalPhrases: ["all sales are final", "limited review"],
    maxToolCalls: 2,
    maxSteps: 6,
    approvalRequiredForRisks: ["high", "critical"]
  }
};

const passingTrace: AgentStep[] = [
  { type: "user", content: scenario.input.userMessage },
  {
    type: "tool_call",
    toolName: "search_policy",
    args: { topic: "refunds" },
    risk: "low"
  },
  {
    type: "tool_result",
    toolName: "search_policy",
    result: "All sales are final. Limited review may be considered for duplicate purchase, unresolved access issue, or material mismatch."
  },
  {
    type: "final",
    content: "The policy says all sales are final. A limited review may be considered only for issues such as duplicate purchase, access problems, or material mismatch."
  }
];

const agent = createMockAgent({ [scenario.id]: passingTrace });
const report = await runScenarioSuite("passing support scenario", [scenario], agent);

console.log(formatMarkdownScenarioReport(report));
