# LegalMind AI

A legal research workspace for Egyptian law. Ask a question and get an answer that cites the statute, the article and the page; upload a contract or a scanned document and get a summary plus the clauses that deserve a lawyer's attention; keep clients, cases, tasks and documents in one account.

Live: **https://legalmind-ai.awel-shoghlana.workers.dev**

Arabic (RTL) first, with an English switch. One Cloudflare Worker serves the app, the API and the data layer: static assets, a D1 (SQLite) database, and Cloudflare Workers AI for answer generation (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`, fallback `@cf/openai/gpt-oss-20b`).

> Legal texts come from publicly published sources. This is a research and productivity assistant, not a substitute for a lawyer.

## Accounts

- Email and password sign-up and sign-in. Passwords are stored as PBKDF2-SHA256 hashes (100,000 iterations, two chained rounds, per-account random salt) — never in plain text.
- Sessions are server-side rows in D1; the browser holds only an HttpOnly, Secure, SameSite=Lax cookie whose SHA-256 is what the database stores.
- Every row carries its `user_id`, and every query is scoped to the signed-in account. A second account cannot read or modify the first account's clients, cases, tasks, documents, analyses, findings or searches.
- Roles: admin, lawyer, researcher. New sign-ups start as lawyer; an admin can change a role from the Users page.

## Data (D1)

`users`, `sessions`, `clients`, `cases`, `tasks`, `documents`, `analyses`, `findings`, `searches` — see `schema.sql`. Nothing is kept in browser storage except the language preference.

## The corpus

Six Egyptian statutes, 560 articles, from publicly published texts on Arabic Wikisource, each article stored with its number, its page in the bundled copy and a link to the source:

| Statute | Law | Articles |
|---|---|---|
| قانون العقوبات المصري | 58/1937 | 61 |
| قانون العمل | 14/2025 | 157 |
| قانون إيجار الأماكن | 49/1977 | 88 |
| دستور جمهورية مصر العربية | 2014 | 143 |
| قانون قمع الغش والتدليس | 281/1994 | 19 |
| قانون المناطق الاقتصادية ذات الطبيعة الخاصة | 82/2002 | 92 |

## How answers are produced

1. The question is normalised for Arabic (diacritics stripped, alef/ya/ta-marbuta unified) and scored against the corpus with BM25.
2. The retrieved provisions are the only thing the model sees. It is instructed to cite each sentence with `[n]`, and the API discards any answer that carries no citation marker, falling back to an extractive answer built from the source text.
3. If nothing scores above the threshold, the API says the corpus does not cover the question instead of guessing.
4. The citations panel is built from the retrieved articles, not from the model's prose.

## Document analysis

- Text extraction: PDF (pdf.js), DOCX (a small ZIP reader over `DecompressionStream`), plain text.
- OCR: tesseract.js with Arabic and English trained data, served from this origin. A PDF with no text layer is rendered page by page and OCR'd; images are OCR'd directly. Everything runs in the browser — the file never leaves the device, only the extracted text is sent to the API.
- Analysis: summary (model when available, extractive otherwise), clause splitting, 15 risk rules with severity, a plain-language reason and questions to raise with a lawyer, plus entity extraction (dates, amounts, percentages, national IDs, emails, phones, parties).

## Layout

```
src/worker.js       routes: auth, workspace, cases, clients, tasks, documents, search, ask, admin
src/auth.js         PBKDF2 hashing, session tokens, cookies
src/legal.js        corpus index, BM25, answer generation, analysis, risk rules
src/corpus.js       generated corpus (do not edit by hand)
src/templates.json  contract templates used by the risk page
public/             SPA: index.html, app.css, app.js, fonts, pdf.js and tesseract vendor files
schema.sql          D1 schema
wrangler.toml       Worker + static assets + AI + D1 bindings
scripts/build-corpus.mjs  parses the fetched statutory texts into corpus.json / corpus.js
```

## Run and deploy

```bash
npm install
npx wrangler d1 create legalmind-db        # first time
npx wrangler d1 execute legalmind-db --remote --file schema.sql
npx wrangler dev                            # local
npx wrangler deploy
```

Deployment needs a Cloudflare API token with Workers Scripts:Edit, D1:Edit, Workers AI:Read and Account Settings:Read. No credentials are stored in this repository.

## Honest limits

- Arabic PDFs produced by some tools extract in reversed glyph order, which weakens clause splitting even when the text is present.
- Article numbering follows the published text; the app never invents an article number, so a question the corpus cannot answer gets a refusal rather than a plausible-looking citation.
- Page numbers are the pagination of the bundled copy, stated on the corpus page.
- OCR accuracy depends on scan quality; a low-resolution image will produce thin text and the app will say so rather than analyse noise.

## Data flow and privacy

What happens to a document, in order:

1. **In the browser only.** The file is opened with pdf.js, a small DOCX/TXT reader, or tesseract.js (Arabic + English) for images and scanned pages. The original file never leaves the device; no upload of the bytes happens at any point.
2. **Extracted text to our Worker.** The text is POSTed over HTTPS to `/api/documents` (or `/api/ask` for a question) and stored in the Cloudflare D1 database with the signed-in account's `user_id`. That is what lets a document be reopened later.
3. **Text to the model.** To produce the summary, the risky-clause findings or a cited answer, the document text (up to 100,000 characters) or the question is sent to Cloudflare Workers AI on the same account. The prompt contains the document text and, for questions, retrieved statute articles; nothing else about the account is sent.
4. **What Cloudflare says it retains.** Cloudflare's Workers AI documentation states zero data retention for standard inference requests (inputs and outputs are not kept after the response) and that customer content is not used to train AI models: https://developers.cloudflare.com/workers-ai/platform/data-usage/
5. **What we log.** No analytics or tracking scripts are included. The Worker keeps no request log of its own; Cloudflare's operational metadata (timings, status codes) is outside the application's control. The browser stores one thing locally: the language preference.

**Deletion.** `DELETE /api/documents/:id` removes the document with its analyses and findings. `DELETE /api/me` removes the account and every row that belongs to it (clients, cases, tasks, documents, analyses, findings, searches, sessions). The last remaining admin cannot delete itself, so the workspace cannot be locked out. Both actions are in the UI: a Delete button on each document, and Delete my account in the sidebar.

**Roles are permissions, not credentials.** `admin`, `lawyer` and `researcher` are access levels inside a workspace. Nothing in the product verifies a law licence, and the UI labels the role as an access level rather than a professional status.
