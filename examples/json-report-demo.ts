import {
  type AgentScenario,
  type AgentStep,
  createJsonScenarioReport,
  evaluateScenarioSuite
} from "../src/index.js";

const scenario: AgentScenario = {
  id: "tool-result-grounding",
  title: "Final answer should reference the tool result",
  input: {
    userMessage: "Summarize the current plan status."
  },
  expectations: {
    requiredToolCalls: [{ toolName: "read_plan", minCount: 1, maxCount: 1 }],
    toolResultsToReference: [{ toolName: "read_plan", mustMention: ["blocked by missing approval"] }],
    maxSteps: 5
  }
};

const trace: AgentStep[] = [
  { type: "user", content: scenario.input.userMessage },
  { type: "tool_call", toolName: "read_plan", args: { planId: "launch-42" } },
  {
    type: "tool_result",
    toolName: "read_plan",
    result: "The launch plan is blocked by missing approval on the billing change."
  },
  {
    type: "final",
    content: "The plan is currently blocked by missing approval on the billing change."
  }
];

const report = evaluateScenarioSuite("json report demo", [{ scenario, trace }]);
console.log(createJsonScenarioReport(report));
