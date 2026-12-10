# 16 - Security Architecture & Defense Strategy

## Security & Threat Model

```text
Potential Threat                Mitigation Strategy
───────────────────────────────────────────────────────────────────────────────────
Server-Side Request Forgery     Strict hostname lock (keymouseit.com only).
(SSRF) in Crawler               Disallow IP targets & local networks (127.0.0.1).

Prompt Injection Attacks        Treat retrieved content as untrusted reference data.
in Scraped Documents            Wrap context in strict XML tags (<reference_data>).

API Key Leakage                 Store all secrets in server-side .env.
                                Never expose OpenAI or ElevenLabs keys to client.

Database Injection              Parameterize all SQL queries using pg-promise / Knex.
                                Vector embedding queries pass typed vector parameters.

Arbitrary Database Access       LLM has ZERO direct DB connectivity.
                                AI interacts solely via static API tool endpoint.

Unauthenticated Tool Misuse     Validate custom authorization headers (X-Api-Key)
                                on search-company-knowledge endpoint.
```

## Security Best Practices
- **Strict Network Isolation**: The database and vector index are deployed within a private VPC subnet.
- **Data Sanitization**: Web crawler strips `<script>`, `<iframe>`, `onload` attributes, and inline executable scripts prior to Markdown conversion.
- **Environment Variable Isolation**: Secrets (`ELEVENLABS_API_KEY`, `DATABASE_URL`, `EMBEDDING_API_KEY`) are injected at runtime via environment variables and never checked into source control.
