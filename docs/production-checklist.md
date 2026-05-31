# Production Checklist

Before using this pattern with production agent workflows:

- Decide what events your agent trace must capture.
- Redact sensitive user data before storing traces.
- Keep scenario fixtures small and deterministic.
- Separate mock traces from real production traces.
- Review any risky tool categories.
- Define which risk levels require approval.
- Add app-specific forbidden tools.
- Add checks for destructive actions.
- Do not rely on this kit as a complete safety system.
- Pair it with human review for high-risk workflows.

This is a local starter kit, not a certified production control layer.
