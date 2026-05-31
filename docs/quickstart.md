# Quickstart

## 1. Install

```bash
npm install
```

## 2. Run tests

```bash
npm test
```

## 3. Run a passing demo

```bash
npm run dev
```

## 4. Run an intentional failure demo

```bash
npm run demo:fail
```

## 5. Run the CLI

```bash
npm run cli:pass
npm run cli:fail
```

The failing CLI command should exit with code `1`. That is expected.

## 6. Build

```bash
npm run typecheck
npm run build
```

## 7. Adapt

Copy a scenario from `examples/`, change the expected tools and final answer requirements, then evaluate a trace from your own agent.
