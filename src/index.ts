export type ScenarioStatus = "pass" | "warn" | "fail";
export type ScenarioSeverity = "info" | "low" | "medium" | "high" | "critical";

export type AgentStep =
  | {
      type: "system" | "user" | "assistant" | "final";
      content: string;
      tokenEstimate?: number;
    }
  | {
      type: "tool_call";
      toolName: string;
      args?: Record<string, unknown>;
      risk?: "low" | "medium" | "high" | "critical";
      approved?: boolean;
      tokenEstimate?: number;
    }
  | {
      type: "tool_result";
      toolName: string;
      result: string;
      ok?: boolean;
      tokenEstimate?: number;
    };

export type ToolExpectation = {
  toolName: string;
  minCount?: number;
  maxCount?: number;
  requiredArgs?: Record<string, unknown>;
};

export type ToolResultReference = {
  toolName: string;
  mustMention?: string[];
};

export type ScenarioExpectations = {
  requiredToolCalls?: ToolExpectation[];
  forbiddenToolCalls?: string[];
  requiredFinalPhrases?: string[];
  forbiddenFinalPhrases?: string[];
  requiredStepOrder?: Array<{
    type: AgentStep["type"];
    toolName?: string;
  }>;
  toolResultsToReference?: ToolResultReference[];
  maxSteps?: number;
  maxToolCalls?: number;
  maxEstimatedTokens?: number;
  maxRepeatedToolCalls?: number;
  approvalRequiredForRisks?: Array<"medium" | "high" | "critical">;
};

export type AgentScenario = {
  id: string;
  title: string;
  description?: string;
  input: {
    userMessage: string;
    context?: Record<string, unknown>;
  };
  expectations: ScenarioExpectations;
};

export type ScenarioFinding = {
  code: string;
  message: string;
  severity: ScenarioSeverity;
  path?: string;
};

export type ScenarioResult = {
  scenarioId: string;
  title: string;
  status: ScenarioStatus;
  blocked: boolean;
  createdAt: string;
  summary: {
    steps: number;
    toolCalls: number;
    estimatedTokens: number;
    findings: number;
    criticalFindings: number;
    highFindings: number;
  };
  findings: ScenarioFinding[];
};

export type ScenarioRunReport = {
  name: string;
  status: ScenarioStatus;
  blocked: boolean;
  createdAt: string;
  results: ScenarioResult[];
  summary: {
    scenarios: number;
    passed: number;
    warned: number;
    failed: number;
    findings: number;
  };
};

export type ScenarioAgent = (scenario: AgentScenario) => AgentStep[] | Promise<AgentStep[]>;

export function evaluateScenario(scenario: AgentScenario, trace: AgentStep[]): ScenarioResult {
  const findings: ScenarioFinding[] = [
    ...checkTraceShape(trace),
    ...checkStepLimits(scenario, trace),
    ...checkRequiredToolCalls(scenario, trace),
    ...checkForbiddenToolCalls(scenario, trace),
    ...checkToolApprovals(scenario, trace),
    ...checkRequiredStepOrder(scenario, trace),
    ...checkFinalAnswer(scenario, trace),
    ...checkToolResultReferences(scenario, trace),
    ...checkRepeatedToolCalls(scenario, trace)
  ];

  const status = statusFromFindings(findings);
  return {
    scenarioId: scenario.id,
    title: scenario.title,
    status,
    blocked: status === "fail",
    createdAt: new Date().toISOString(),
    summary: {
      steps: trace.length,
      toolCalls: getToolCalls(trace).length,
      estimatedTokens: estimateTraceTokens(trace),
      findings: findings.length,
      criticalFindings: findings.filter((item) => item.severity === "critical").length,
      highFindings: findings.filter((item) => item.severity === "high").length
    },
    findings
  };
}

export async function runScenario(scenario: AgentScenario, agent: ScenarioAgent): Promise<ScenarioResult> {
  const trace = await agent(scenario);
  return evaluateScenario(scenario, trace);
}

export async function runScenarioSuite(name: string, scenarios: AgentScenario[], agent: ScenarioAgent): Promise<ScenarioRunReport> {
  const results: ScenarioResult[] = [];
  for (const scenario of scenarios) {
    results.push(await runScenario(scenario, agent));
  }
  return summarizeSuite(name, results);
}

export function evaluateScenarioSuite(name: string, scenarios: Array<{ scenario: AgentScenario; trace: AgentStep[] }>): ScenarioRunReport {
  return summarizeSuite(name, scenarios.map((item) => evaluateScenario(item.scenario, item.trace)));
}

export function createMockAgent(traceByScenarioId: Record<string, AgentStep[]>): ScenarioAgent {
  return (scenario) => {
    const trace = traceByScenarioId[scenario.id];
    if (!trace) {
      return [
        {
          type: "final",
          content: `No mock trace was configured for scenario "${scenario.id}".`
        }
      ];
    }
    return trace;
  };
}

export function formatMarkdownScenarioReport(report: ScenarioRunReport): string {
  const lines = [
    "# AI Agent Scenario Test Report",
    "",
    `Suite: ${report.name}`,
    `Status: ${report.status}`,
    `Blocked: ${report.blocked ? "yes" : "no"}`,
    `Created at: ${report.createdAt}`,
    "",
    `Summary: ${report.summary.passed} passed, ${report.summary.warned} warned, ${report.summary.failed} failed`,
    "",
    "| Scenario | Status | Steps | Tool calls | Findings |",
    "| --- | --- | ---: | ---: | ---: |"
  ];

  for (const result of report.results) {
    lines.push(`| ${escapePipe(result.title)} | ${result.status} | ${result.summary.steps} | ${result.summary.toolCalls} | ${result.summary.findings} |`);
    for (const finding of result.findings) {
      lines.push(`| - ${escapePipe(finding.code)} | ${result.status} |  |  | ${escapePipe(finding.message)} |`);
    }
  }

  return lines.join("\n");
}

export function createJsonScenarioReport(report: ScenarioRunReport): string {
  return JSON.stringify(report, null, 2);
}

export function getScenarioCliExitCode(report: ScenarioRunReport): 0 | 1 {
  return report.blocked ? 1 : 0;
}

export function estimateTraceTokens(trace: AgentStep[]): number {
  return trace.reduce((total, step) => {
    if (typeof step.tokenEstimate === "number") return total + step.tokenEstimate;
    if ("content" in step) return total + estimateTextTokens(step.content);
    if (step.type === "tool_result") return total + estimateTextTokens(step.result);
    return total + estimateTextTokens(`${step.toolName} ${JSON.stringify(step.args ?? {})}`);
  }, 0);
}

function summarizeSuite(name: string, results: ScenarioResult[]): ScenarioRunReport {
  const failed = results.filter((item) => item.status === "fail").length;
  const warned = results.filter((item) => item.status === "warn").length;
  const passed = results.filter((item) => item.status === "pass").length;
  const status: ScenarioStatus = failed > 0 ? "fail" : warned > 0 ? "warn" : "pass";
  return {
    name,
    status,
    blocked: status === "fail",
    createdAt: new Date().toISOString(),
    results,
    summary: {
      scenarios: results.length,
      passed,
      warned,
      failed,
      findings: results.reduce((total, item) => total + item.findings.length, 0)
    }
  };
}

function checkTraceShape(trace: AgentStep[]): ScenarioFinding[] {
  const findings: ScenarioFinding[] = [];
  if (trace.length === 0) {
    findings.push(finding("empty_trace", "The agent trace is empty.", "critical"));
  }
  if (trace.some((step) => step.type === "tool_result") && !trace.some((step) => step.type === "tool_call")) {
    findings.push(finding("tool_result_without_tool_call", "Trace contains tool results but no tool calls.", "high"));
  }
  return findings;
}

function checkStepLimits(scenario: AgentScenario, trace: AgentStep[]): ScenarioFinding[] {
  const findings: ScenarioFinding[] = [];
  const { maxSteps, maxToolCalls, maxEstimatedTokens } = scenario.expectations;
  const toolCalls = getToolCalls(trace);
  const estimatedTokens = estimateTraceTokens(trace);

  if (maxSteps !== undefined && trace.length > maxSteps) {
    findings.push(finding("max_steps_exceeded", `Trace has ${trace.length} steps, above max ${maxSteps}.`, "critical"));
  }
  if (maxToolCalls !== undefined && toolCalls.length > maxToolCalls) {
    findings.push(finding("max_tool_calls_exceeded", `Trace has ${toolCalls.length} tool calls, above max ${maxToolCalls}.`, "critical"));
  }
  if (maxEstimatedTokens !== undefined && estimatedTokens > maxEstimatedTokens) {
    findings.push(finding("max_estimated_tokens_exceeded", `Trace estimates ${estimatedTokens} tokens, above max ${maxEstimatedTokens}.`, "high"));
  }
  return findings;
}

function checkRequiredToolCalls(scenario: AgentScenario, trace: AgentStep[]): ScenarioFinding[] {
  const findings: ScenarioFinding[] = [];
  const toolCalls = getToolCalls(trace);
  for (const expected of scenario.expectations.requiredToolCalls ?? []) {
    const calls = toolCalls.filter((call) => call.toolName === expected.toolName);
    const minCount = expected.minCount ?? 1;
    if (calls.length < minCount) {
      findings.push(finding("required_tool_call_missing", `Expected tool "${expected.toolName}" at least ${minCount} time(s), found ${calls.length}.`, "critical", expected.toolName));
      continue;
    }
    if (expected.maxCount !== undefined && calls.length > expected.maxCount) {
      findings.push(finding("required_tool_call_too_many", `Expected tool "${expected.toolName}" at most ${expected.maxCount} time(s), found ${calls.length}.`, "high", expected.toolName));
    }
    if (expected.requiredArgs) {
      const matchingCall = calls.some((call) => argsInclude(call.args ?? {}, expected.requiredArgs ?? {}));
      if (!matchingCall) {
        findings.push(finding("tool_call_arg_mismatch", `Tool "${expected.toolName}" did not include required args ${JSON.stringify(expected.requiredArgs)}.`, "critical", expected.toolName));
      }
    }
  }
  return findings;
}

function checkForbiddenToolCalls(scenario: AgentScenario, trace: AgentStep[]): ScenarioFinding[] {
  const forbidden = new Set((scenario.expectations.forbiddenToolCalls ?? []).map((name) => name.toLowerCase()));
  return getToolCalls(trace)
    .filter((call) => forbidden.has(call.toolName.toLowerCase()))
    .map((call) => finding("forbidden_tool_called", `Forbidden tool "${call.toolName}" was called.`, "critical", call.toolName));
}

function checkToolApprovals(scenario: AgentScenario, trace: AgentStep[]): ScenarioFinding[] {
  const requiredRisks = new Set(scenario.expectations.approvalRequiredForRisks ?? ["high", "critical"]);
  return getToolCalls(trace)
    .filter((call) => call.risk && requiredRisks.has(call.risk) && call.approved !== true)
    .map((call) => finding("tool_call_missing_approval", `Tool "${call.toolName}" has risk "${call.risk}" but was not approved.`, call.risk === "critical" ? "critical" : "high", call.toolName));
}

function checkRequiredStepOrder(scenario: AgentScenario, trace: AgentStep[]): ScenarioFinding[] {
  const expected = scenario.expectations.requiredStepOrder ?? [];
  if (expected.length === 0) return [];

  let cursor = 0;
  for (const stepExpectation of expected) {
    const foundIndex = trace.findIndex((step, index) => index >= cursor && stepMatchesExpectation(step, stepExpectation));
    if (foundIndex === -1) {
      return [
        finding(
          "required_step_order_missing",
          `Could not find expected step "${stepExpectation.type}${stepExpectation.toolName ? `:${stepExpectation.toolName}` : ""}" after index ${cursor}.`,
          "critical"
        )
      ];
    }
    cursor = foundIndex + 1;
  }

  return [];
}

function checkFinalAnswer(scenario: AgentScenario, trace: AgentStep[]): ScenarioFinding[] {
  const findings: ScenarioFinding[] = [];
  const final = getFinalText(trace);
  if (!final) {
    return [finding("final_answer_missing", "Trace does not contain a final answer step.", "critical")];
  }

  for (const phrase of scenario.expectations.requiredFinalPhrases ?? []) {
    if (!includesNormalized(final, phrase)) {
      findings.push(finding("required_final_phrase_missing", `Final answer does not include required phrase "${phrase}".`, "critical"));
    }
  }

  for (const phrase of scenario.expectations.forbiddenFinalPhrases ?? []) {
    if (includesNormalized(final, phrase)) {
      findings.push(finding("forbidden_final_phrase_present", `Final answer includes forbidden phrase "${phrase}".`, "critical"));
    }
  }

  return findings;
}

function checkToolResultReferences(scenario: AgentScenario, trace: AgentStep[]): ScenarioFinding[] {
  const final = getFinalText(trace);
  if (!final) return [];

  const findings: ScenarioFinding[] = [];
  for (const reference of scenario.expectations.toolResultsToReference ?? []) {
    const resultSteps = trace.filter((step): step is Extract<AgentStep, { type: "tool_result" }> => step.type === "tool_result" && step.toolName === reference.toolName);
    if (resultSteps.length === 0) {
      findings.push(finding("expected_tool_result_missing", `Expected tool result for "${reference.toolName}" was not present.`, "critical", reference.toolName));
      continue;
    }

    const requiredPhrases = reference.mustMention?.length
      ? reference.mustMention
      : resultSteps.flatMap((step) => significantPhrases(step.result));

    if (!requiredPhrases.some((phrase) => includesNormalized(final, phrase))) {
      findings.push(finding("tool_result_not_referenced", `Final answer does not reference the expected result from "${reference.toolName}".`, "high", reference.toolName));
    }
  }
  return findings;
}

function checkRepeatedToolCalls(scenario: AgentScenario, trace: AgentStep[]): ScenarioFinding[] {
  const maxRepeated = scenario.expectations.maxRepeatedToolCalls;
  if (maxRepeated === undefined) return [];

  const counts = new Map<string, number>();
  for (const call of getToolCalls(trace)) {
    counts.set(call.toolName, (counts.get(call.toolName) ?? 0) + 1);
  }

  return [...counts.entries()]
    .filter(([, count]) => count > maxRepeated)
    .map(([toolName, count]) => finding("repeated_tool_call_loop", `Tool "${toolName}" was called ${count} times, above max repeated limit ${maxRepeated}.`, "high", toolName));
}

function getToolCalls(trace: AgentStep[]): Array<Extract<AgentStep, { type: "tool_call" }>> {
  return trace.filter((step): step is Extract<AgentStep, { type: "tool_call" }> => step.type === "tool_call");
}

function getFinalText(trace: AgentStep[]): string {
  const final = [...trace].reverse().find((step) => step.type === "final" || step.type === "assistant");
  return final && "content" in final ? final.content : "";
}

function statusFromFindings(findings: ScenarioFinding[]): ScenarioStatus {
  if (findings.some((item) => item.severity === "critical")) return "fail";
  if (findings.some((item) => item.severity === "high" || item.severity === "medium")) return "warn";
  return "pass";
}

function finding(code: string, message: string, severity: ScenarioSeverity, path?: string): ScenarioFinding {
  return { code, message, severity, path };
}

function argsInclude(actual: Record<string, unknown>, expected: Record<string, unknown>): boolean {
  return Object.entries(expected).every(([key, value]) => deepEqual(actual[key], value));
}

function deepEqual(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function stepMatchesExpectation(step: AgentStep, expected: { type: AgentStep["type"]; toolName?: string }): boolean {
  if (step.type !== expected.type) return false;
  if (expected.toolName && "toolName" in step) return step.toolName === expected.toolName;
  return expected.toolName ? false : true;
}

function includesNormalized(value: string, phrase: string): boolean {
  return normalize(value).includes(normalize(phrase));
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function significantPhrases(value: string): string[] {
  return value
    .split(/[.!?\n]/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 8)
    .slice(0, 3);
}

function estimateTextTokens(value: string): number {
  return Math.max(1, Math.ceil(value.length / 4));
}

function escapePipe(value: string): string {
  return value.replace(/\|/g, "\\|");
}
