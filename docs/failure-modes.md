# Failure Modes

This kit can catch several common agent trace problems:

- Empty traces
- Tool results without tool calls
- Missing required tools
- Forbidden tool calls
- Wrong required arguments
- Risky tool calls without approval
- Missing final answers
- Final answers that ignore important tool results
- Repeated tool-call loops
- Basic step and token-estimate limit violations

## What It Does Not Catch

- Hidden provider behavior
- Facts not present in the trace
- Semantic mistakes not encoded in expectations
- Prompt injection by itself
- Security, compliance, or privacy violations by itself
- Full production observability issues

Write app-specific scenarios for the behaviors that matter most.
