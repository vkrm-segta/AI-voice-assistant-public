# 20 - AI Evaluation & Golden Dataset Strategy

## Evaluation Metrics

AI quality is evaluated across four core dimensions:
1. **Retrieval Precision / Relevance**: Does top-K retrieval return chunks containing the exact ground-truth facts?
2. **Factual Groundedness**: Are response claims strictly derived from retrieved context?
3. **Zero-Hallucination Rate**: Does the AI refrain from inventing unmentioned projects, services, prices, or team members?
4. **Knowledge Gap Refusal**: Does the AI state it lacks sufficient information when answering unknown or out-of-domain questions?

## Golden Dataset & Evaluation Suite (`docs/evaluation-dataset.md`)
- Initial dataset containing 30 representative company questions across Company Overview, Services, Tech Stacks, Case Studies, Projects, and Adversarial categories.
- Evaluated automatically via `pnpm eval:ai`.
