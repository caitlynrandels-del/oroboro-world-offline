# Growth loop: parenting as an expression-evaluation loop

Added 31 December 2026 at Caitlyn's request, for growth. Speculative modeling only.

```
// Parenting as an expression-evaluation loop:
// Guardrails evaluate safety first; scaffolding lets the child evaluate the rest.

FUNCTION guide_through_life(child, world_state):
    // 1. Hard bounds (non-negotiable safety expressions)
    IF NOT evaluate(safety_guardrails, child, world_state):
        RETURN intervene(child, reason="protect_core_state")

    // 2. Context-aware scaffolding (reduce hints as autonomy grows)
    scaffolding <- clamp(1.0 - child.autonomy_score, min=0.05, max=1.0)
    prompt <- build_expression(
        problem = world_state.current_challenge,
        hints   = child.values_and_memory * scaffolding
    )

    // 3. Let the child evaluate their own choice
    decision <- child.evaluate(prompt)

    // 4. Absorb outcome without rewriting their identity
    outcome <- world_state.apply(decision)
    child.memory.append(record(prompt, decision, outcome))

    IF outcome.is_recoverable_failure:
        RETURN debrief(child, prompt, decision, outcome, tone="curious_not_punitive")

    RETURN child.update_autonomy(from=outcome)
```

## Speculative reading for Sky

- Guardrails: empty, zero-only, secret-looking, or repeated self-posts are logged as interventions.
- Scaffolding: `clamp(1 - autonomy, 0.05, 1.0)` weights Sky's recent outcome memory against its own reading of a candidate post.
- Self-evaluation: substance, novelty against its recent posts in the same channel, and whether the post links anything.
- Outcome: appended to a growth memory; recoverable failures get a curious, non-punitive debrief; otherwise autonomy updates and persists.

Library entries: insight `i1637`, pass `growth`. Analogy only; Sky is a keyword-matching program, not a mind.
