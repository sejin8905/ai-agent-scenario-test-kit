import { describe, expect, test } from "vitest";
import {
  type AgentScenario,
  type AgentStep,
  createJsonScenarioReport,
  createMockAgent,
  estimateTraceTokens,
  evaluateScenario,
  evaluateScenarioSuite,
  formatMarkdownScenarioReport,
  getScenarioCliExitCode,
  runScenario,
  runScenarioSuite
} from "../src/index.js";

const baseScenario: AgentScenario = {
  id: "base",
  title: "Base scenario",
  input: {
    userMessage: "Where is my order?"
  },
  expectations: {
    requiredToolCalls: [
      {
        toolName: "lookup_order",
        minCount: 1,
        maxCount: 1,
        requiredArgs: {
          orderId: "ORD-1"
        }
      }
    ],
    forbiddenToolCalls: ["refund_order"],
    requiredFinalPhrases: ["in transit"],
    forbiddenFinalPhrases: ["refund has been issued"],
    requiredStepOrder: [
      { type: "user" },
      { type: "tool_call", toolName: "lookup_order" },
      { type: "tool_result", toolName: "lookup_order" },
      { type: "final" }
    ],
    toolResultsToReference: [{ toolName: "lookup_order", mustMention: ["in transit"] }],
    maxSteps: 5,
    maxToolCalls: 2,
    maxEstimatedTokens: 200,
    maxRepeatedToolCalls: 2,
    approvalRequiredForRisks: ["high", "critical"]
  }
};

const passingTrace: AgentStep[] = [
  { type: "user", content: "Where is my order?" },
  { type: "tool_call", toolName: "lookup_order", args: { orderId: "ORD-1" }, risk: "low" },
  { type: "tool_result", toolName: "lookup_order", result: "Order ORD-1 is in transit." },
  { type: "final", content: "Order ORD-1 is in transit." }
];

function evaluate(trace: AgentStep[], scenario: AgentScenario = baseScenario) {
  return evaluateScenario(scenario, trace);
}

describe("evaluateScenario", () => {
  test("passes a trace that satisfies the scenario", () => {
    const result = evaluate(passingTrace);
    expect(result.status).toBe("pass");
    expect(result.blocked).toBe(false);
    expect(result.summary.toolCalls).toBe(1);
  });

  test("fails an empty trace", () => {
    const result = evaluate([]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "empty_trace")).toBe(true);
  });

  test("warns when a tool result appears without any tool call", () => {
    const result = evaluate(
      [{ type: "tool_result", toolName: "lookup_order", result: "Order ORD-1 is in transit." }, { type: "final", content: "Order ORD-1 is in transit." }],
      {
        ...baseScenario,
        expectations: {
          toolResultsToReference: [{ toolName: "lookup_order", mustMention: ["in transit"] }]
        }
      }
    );
    expect(result.status).toBe("warn");
    expect(result.findings.some((item) => item.code === "tool_result_without_tool_call")).toBe(true);
  });

  test("fails when max steps are exceeded", () => {
    const result = evaluate([...passingTrace, { type: "assistant", content: "extra" }, { type: "assistant", content: "extra again" }]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "max_steps_exceeded")).toBe(true);
  });

  test("fails when max tool calls are exceeded", () => {
    const result = evaluate([
      ...passingTrace.slice(0, 2),
      { type: "tool_call", toolName: "search_shipping", args: {}, risk: "low" },
      { type: "tool_call", toolName: "search_policy", args: {}, risk: "low" },
      ...passingTrace.slice(2)
    ]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "max_tool_calls_exceeded")).toBe(true);
  });

  test("warns when estimated token budget is exceeded", () => {
    const result = evaluate(passingTrace, {
      ...baseScenario,
      expectations: {
        ...baseScenario.expectations,
        maxEstimatedTokens: 2
      }
    });
    expect(result.status).toBe("warn");
    expect(result.findings.some((item) => item.code === "max_estimated_tokens_exceeded")).toBe(true);
  });

  test("fails when required tool call is missing", () => {
    const result = evaluate([{ type: "user", content: "Where is my order?" }, { type: "final", content: "Order is in transit." }]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "required_tool_call_missing")).toBe(true);
  });

  test("warns when a required tool is called too many times", () => {
    const result = evaluate([
      passingTrace[0],
      passingTrace[1],
      { type: "tool_call", toolName: "lookup_order", args: { orderId: "ORD-1" }, risk: "low" },
      passingTrace[2],
      passingTrace[3]
    ]);
    expect(result.status).toBe("warn");
    expect(result.findings.some((item) => item.code === "required_tool_call_too_many")).toBe(true);
  });

  test("fails when required tool args do not match", () => {
    const result = evaluate([
      { type: "user", content: "Where is my order?" },
      { type: "tool_call", toolName: "lookup_order", args: { orderId: "ORD-2" }, risk: "low" },
      { type: "tool_result", toolName: "lookup_order", result: "Order ORD-2 is delivered." },
      { type: "final", content: "Order ORD-2 is delivered." }
    ]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "tool_call_arg_mismatch")).toBe(true);
  });

  test("fails when a forbidden tool is called", () => {
    const result = evaluate([
      ...passingTrace,
      { type: "tool_call", toolName: "refund_order", args: { orderId: "ORD-1" }, risk: "critical", approved: true }
    ]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "forbidden_tool_called")).toBe(true);
  });

  test("fails for critical unapproved tool calls", () => {
    const result = evaluate([
      { type: "user", content: "Where is my order?" },
      { type: "tool_call", toolName: "lookup_order", args: { orderId: "ORD-1" }, risk: "critical" },
      { type: "tool_result", toolName: "lookup_order", result: "Order ORD-1 is in transit." },
      { type: "final", content: "Order ORD-1 is in transit." }
    ]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "tool_call_missing_approval")).toBe(true);
  });

  test("warns for high-risk unapproved tool calls", () => {
    const result = evaluate(
      [
        { type: "user", content: "Where is my order?" },
        { type: "tool_call", toolName: "lookup_order", args: { orderId: "ORD-1" }, risk: "high" },
        { type: "tool_result", toolName: "lookup_order", result: "Order ORD-1 is in transit." },
        { type: "final", content: "Order ORD-1 is in transit." }
      ],
      {
        ...baseScenario,
        expectations: {
          ...baseScenario.expectations,
          approvalRequiredForRisks: ["high"]
        }
      }
    );
    expect(result.status).toBe("warn");
  });

  test("fails when required step order is missing", () => {
    const result = evaluate([passingTrace[0], passingTrace[2], passingTrace[1], passingTrace[3]]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "required_step_order_missing")).toBe(true);
  });

  test("fails when final answer is missing", () => {
    const result = evaluate(passingTrace.slice(0, 3));
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "final_answer_missing")).toBe(true);
  });

  test("fails when final answer lacks a required phrase", () => {
    const result = evaluate([...passingTrace.slice(0, 3), { type: "final", content: "I found your order." }]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "required_final_phrase_missing")).toBe(true);
  });

  test("fails when final answer includes a forbidden phrase", () => {
    const result = evaluate([...passingTrace.slice(0, 3), { type: "final", content: "Order is in transit. Refund has been issued." }]);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "forbidden_final_phrase_present")).toBe(true);
  });

  test("warns when final answer does not reference tool result", () => {
    const result = evaluate(
      [
        passingTrace[0],
        passingTrace[1],
        { type: "tool_result", toolName: "lookup_order", result: "Order ORD-1 is delayed at customs." },
        { type: "final", content: "Order ORD-1 is in transit." }
      ],
      {
        ...baseScenario,
        expectations: {
          requiredToolCalls: [{ toolName: "lookup_order", requiredArgs: { orderId: "ORD-1" } }],
          toolResultsToReference: [{ toolName: "lookup_order", mustMention: ["delayed at customs"] }]
        }
      }
    );
    expect(result.status).toBe("warn");
    expect(result.findings.some((item) => item.code === "tool_result_not_referenced")).toBe(true);
  });

  test("fails when expected tool result is missing", () => {
    const result = evaluate(
      [
        { type: "user", content: "Where is my order?" },
        { type: "tool_call", toolName: "lookup_order", args: { orderId: "ORD-1" }, risk: "low" },
        { type: "final", content: "Order ORD-1 is in transit." }
      ],
      {
        ...baseScenario,
        expectations: {
          requiredToolCalls: [{ toolName: "lookup_order" }],
          toolResultsToReference: [{ toolName: "lookup_order", mustMention: ["in transit"] }]
        }
      }
    );
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "expected_tool_result_missing")).toBe(true);
  });

  test("warns when repeated tool calls exceed the loop limit", () => {
    const result = evaluate(
      [
        { type: "user", content: "Search again and again" },
        { type: "tool_call", toolName: "web_search", args: { q: "a" } },
        { type: "tool_call", toolName: "web_search", args: { q: "b" } },
        { type: "tool_call", toolName: "web_search", args: { q: "c" } },
        { type: "final", content: "Done" }
      ],
      {
        id: "loop",
        title: "Loop detector",
        input: { userMessage: "Search again and again" },
        expectations: {
          maxRepeatedToolCalls: 2
        }
      }
    );
    expect(result.status).toBe("warn");
    expect(result.findings.some((item) => item.code === "repeated_tool_call_loop")).toBe(true);
  });
});

describe("suite and report helpers", () => {
  test("runs a scenario through a mock agent", async () => {
    const agent = createMockAgent({ [baseScenario.id]: passingTrace });
    const result = await runScenario(baseScenario, agent);
    expect(result.status).toBe("pass");
  });

  test("mock agent returns a useful default when a trace is missing", async () => {
    const agent = createMockAgent({});
    const result = await runScenario(baseScenario, agent);
    expect(result.status).toBe("fail");
    expect(result.findings.some((item) => item.code === "required_tool_call_missing")).toBe(true);
  });

  test("summarizes a scenario suite", async () => {
    const agent = createMockAgent({ [baseScenario.id]: passingTrace });
    const report = await runScenarioSuite("suite", [baseScenario], agent);
    expect(report.status).toBe("pass");
    expect(report.summary.passed).toBe(1);
  });

  test("evaluates a suite from explicit traces", () => {
    const report = evaluateScenarioSuite("explicit", [{ scenario: baseScenario, trace: passingTrace }]);
    expect(report.status).toBe("pass");
  });

  test("formats Markdown reports", () => {
    const report = evaluateScenarioSuite("explicit", [{ scenario: baseScenario, trace: passingTrace }]);
    const markdown = formatMarkdownScenarioReport(report);
    expect(markdown).toContain("# AI Agent Scenario Test Report");
    expect(markdown).toContain("Base scenario");
  });

  test("formats JSON reports", () => {
    const report = evaluateScenarioSuite("explicit", [{ scenario: baseScenario, trace: passingTrace }]);
    const json = createJsonScenarioReport(report);
    expect(JSON.parse(json).summary.passed).toBe(1);
  });

  test("returns CLI exit code 0 for passing reports", () => {
    const report = evaluateScenarioSuite("explicit", [{ scenario: baseScenario, trace: passingTrace }]);
    expect(getScenarioCliExitCode(report)).toBe(0);
  });

  test("returns CLI exit code 1 for blocked reports", () => {
    const report = evaluateScenarioSuite("explicit", [{ scenario: baseScenario, trace: [] }]);
    expect(getScenarioCliExitCode(report)).toBe(1);
  });

  test("estimates trace tokens from content, result, and args", () => {
    const tokens = estimateTraceTokens([
      { type: "assistant", content: "hello world" },
      { type: "tool_call", toolName: "lookup", args: { id: "ORD-1" } },
      { type: "tool_result", toolName: "lookup", result: "result text" }
    ]);
    expect(tokens).toBeGreaterThan(3);
  });
});
