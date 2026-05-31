# CI Workflow Guide

You can run scenario checks in CI when your app can export deterministic mock traces or recorded traces.

Example command:

```bash
npm run cli:pass
```

Intentional failure example:

```bash
npm run cli:fail
```

## Suggested CI Use

- Keep small JSON scenario fixtures in your repo.
- Run them before merging prompt, tool, or routing changes.
- Treat a failed scenario as a review blocker.
- Keep production traces redacted before committing them.

## Limitations

CI checks only the traces you provide. If your app does not record a tool call, this kit cannot evaluate that missing call.
