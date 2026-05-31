#!/usr/bin/env node
import { readFileSync } from "node:fs";
import {
  type AgentScenario,
  type AgentStep,
  createJsonScenarioReport,
  evaluateScenario,
  evaluateScenarioSuite,
  formatMarkdownScenarioReport,
  getScenarioCliExitCode
} from "./index.js";

type ScenarioFile =
  | {
      name?: string;
      scenario: AgentScenario;
      trace: AgentStep[];
      format?: "markdown" | "json";
    }
  | {
      name?: string;
      scenarios: Array<{
        scenario: AgentScenario;
        trace: AgentStep[];
      }>;
      format?: "markdown" | "json";
    };

function printUsage(): void {
  console.log(`AI Agent Scenario Test Kit

Usage:
  ai-agent-scenario-test examples/scenario.pass.json
  ai-agent-scenario-test examples/scenario.fail.json --json

Input format:
  { "scenario": { ... }, "trace": [ ... ] }
  { "scenarios": [{ "scenario": { ... }, "trace": [ ... ] }] }
`);
}

function readScenarioFile(filePath: string): ScenarioFile {
  const raw = readFileSync(filePath, "utf8");
  return JSON.parse(raw) as ScenarioFile;
}

function main(argv: string[]): void {
  const [filePath] = argv;
  if (!filePath || argv.includes("--help") || argv.includes("-h")) {
    printUsage();
    process.exitCode = filePath ? 0 : 1;
    return;
  }

  const parsed = readScenarioFile(filePath);
  const format = argv.includes("--json") || parsed.format === "json" ? "json" : "markdown";
  const report = "scenarios" in parsed ? evaluateScenarioSuite(parsed.name ?? "scenario-file", parsed.scenarios) : createSingleScenarioReport(parsed);

  console.log(format === "json" ? createJsonScenarioReport(report) : formatMarkdownScenarioReport(report));
  process.exitCode = getScenarioCliExitCode(report);
}

main(process.argv.slice(2));

function createSingleScenarioReport(parsed: Extract<ScenarioFile, { scenario: AgentScenario; trace: AgentStep[] }>) {
  const result = evaluateScenario(parsed.scenario, parsed.trace);
  return {
    name: parsed.name ?? parsed.scenario.title,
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
  };
}
