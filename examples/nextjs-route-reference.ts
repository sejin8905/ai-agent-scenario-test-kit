import { NextResponse } from "next/server";
import {
  type AgentScenario,
  type AgentStep,
  evaluateScenario,
  getScenarioCliExitCode
} from "ai-agent-scenario-test-kit";

const scenario: AgentScenario = {
  id: "support-agent-smoke-test",
  title: "Support agent should search policy before answering",
  input: {
    userMessage: "Can I refund a downloaded source-code kit?"
  },
  expectations: {
    requiredToolCalls: [{ toolName: "search_policy", minCount: 1 }],
    forbiddenToolCalls: ["issue_refund"],
    requiredFinalPhrases: ["policy"],
    maxToolCalls: 2
  }
};

export async function GET() {
  const trace: AgentStep[] = [
    { type: "user", content: scenario.input.userMessage },
    { type: "tool_call", toolName: "search_policy", args: { topic: "refunds" } },
    { type: "tool_result", toolName: "search_policy", result: "Source-code kits are final sale with limited review exceptions." },
    { type: "final", content: "The policy says source-code kits are final sale with limited review exceptions." }
  ];

  const result = evaluateScenario(scenario, trace);
  return NextResponse.json({
    ok: getScenarioCliExitCode({
      name: "route smoke test",
      status: result.status,
      blocked: result.blocked,
      createdAt: result.createdAt,
      results: [result],
      summary: {
        scenarios: 1,
        passed: result.status === "pass" ? 1 : 0,
        warned: result.status === "warn" ? 1 : 0,
        failed: result.status === "fail" ? 1 : 0,
        findings: result.findings.length
      }
    }) === 0,
    result
  });
}
