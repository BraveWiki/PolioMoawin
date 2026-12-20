# Product Requirements Document (PRD)
## Polio Awareness AI Assistant — "پولیو معلومات"

| Field | Details |
| :--- | :--- |
| **Version** | 2.0 |
| **Status** | In Development (Hackathon Submission) |
| **Last Updated** | December 2026 |
| **Owner** | Polio Maloomat Team |
| **Platform** | Web (Single-Page Application, Mobile-First) |
| **Deployment** | Vercel (Serverless Functions + Static Frontend) |

---

## 1. Executive Summary

The **Polio Awareness AI Assistant** is a multilingual, voice-enabled web application that answers polio-related questions for Pakistani parents and caregivers. It validates user emotions, replies in simple Urdu, English, or Roman Urdu, cites verified public-health sources (**WHO**, **UNICEF**, **NEOC**), debunks WhatsApp rumours via text, image, or audio, and routes serious complaints to the official **Sehat Tahaffuz 1166** helpline.

The project demonstrates a controlled **agentic workflow**:
`Intent Detection` → `Tool Selection` → `Retrieval/Verification` → `Grounded Response` → `Next Action` — without unnecessary multi-agent orchestration.

---

## 2. Problem Statement

Pakistan remains one of the last countries where wild poliovirus is endemic. Repeated vaccination campaigns have created fatigue, mistrust, and a flood of WhatsApp rumours (infertility, secret drugs, foreign conspiracies). Parents—mostly mothers on mobile phones—face hundreds of repeated questions without a calm, trustworthy, Urdu-first source.

**Key Pain Points:**
- Rumours spread faster than official clarifications.
- Existing information is predominantly in English, dense, or not voice-friendly.
- Parents are often unaware of the **1166** helpline.
- Official materials are not designed for easy WhatsApp forwarding.

---

## 3. Goals & Success Metrics

| Goal | Metric | Target (Hackathon Demo) |
| :--- | :--- | :--- |
| Accurate answers | % of FAQ-tab answers matching verified sources | 100% (pre-written) |
| Grounded responses | % of bot replies with a visible source citation | ≥ 95% |
| Safe refusals | % of out-of-domain queries returning "insufficient" + 1166 | 100% |
| Multilingual support | Languages supported end-to-end | 3 (Urdu, English, Roman Urdu) |
| Voice accessibility | Voice input & output working on Chrome/Edge mobile | Yes |
| Rumour debunking | Myth tab accepts text, image, and audio | Yes |
| Feedback capture | 👍/👎 stored and visible on admin dashboard | Yes |
| Reliability | No unhandled JS errors; graceful API failure messaging | Yes |

---

## 4. Target Users

- **Primary:** Pakistani mothers and fathers (ages 20–40), mobile-first, low-to-moderate digital literacy, comfortable in Urdu (script or Roman), relying heavily on WhatsApp.
- **Secondary:** Community health workers, teachers, religious leaders, and journalists needing quick verified facts.
- **Tertiary:** Polio programme staff seeking anonymised insights into common questions and misinformation trends (via the admin dashboard).

---

## 5. Scope

### In Scope (v2.0)
1. **Home Tab:** Three entry cards — *Ask a Question*, *Check a Myth*, and *Vaccination Guidance*.
2. **Ask Tab:** Free-text or voice question → Gemini answer with source citation and feedback buttons.
3. **FAQ Tab:** 36 pre-written Urdu Q&As with sources; click to ask.
4. **Myth Checker Tab:** Text, image (WhatsApp screenshot), or audio upload → Gemini fact-check with source.
5. **Vaccine Guide Tab:** Static verified guidance in 3 languages.
6. **Language Toggle:** Urdu / Roman Urdu / English with automatic script detection.
7. **Voice Input:** Web Speech API (`ur-PK` / `en-PK`).
8. **Voice Output:** Microsoft Edge TTS via Vercel serverless proxy, with browser `speechSynthesis` fallback.
9. **Official Helpline Button:** One-tap `tel:1166` + contextual message.
10. **Feedback Loop:** 👍/👎 per bot reply stored in Upstash Redis.
11. **Admin Dashboard (`/admin.html`):** Aggregate up/down counts + recent feedback table (auto-refresh).
12. **Error Handling:** Friendly Urdu message + 1166 routing on failure; exponential backoff on HTTP 503; Markdown stripping.
13. **Source Citations:** Collapsible "ماخذ" (Source) footer on every bot reply.
14. **Out-of-Domain Refusal:** Explicit "insufficient evidence" path to prevent hallucination.

### Out of Scope (v2.0)
- Vector-embedding RAG (replaced by curated knowledge + Gemini grounding)
- User accounts or authentication
- Appointment booking or vaccination centre locator
- Native mobile apps
- SMS / WhatsApp bot integration
- Real-time campaign schedule API
- Paid tier scaling or SLA guarantees

---

## 6. Functional Requirements

- **FR-1 (Home & Navigation):** Persistent header (title, language toggle, 1166 chip) and tab bar (`Home`, `Ask`, `FAQ`, `Myth`, `Guide`). Horizontally scrollable tabs on mobile.
- **FR-2 (Ask a Question):** Text/voice input → `/api/gemini` → clean text (Markdown stripped), collapsible source, 👍/👎 buttons, and auto-playing `/api/tts`. Friendly Urdu fallback + 1166 on API failure.
- **FR-3 (FAQ Tab):** Displays 36 curated Q&As with source labels. Clicking an item jumps to the Ask tab and displays the pre-written answer (no API call).
- **FR-4 (Myth Checker):** Accepts text, image (`jpg`/`png`), or audio (`mp3`/`wav`/`m4a`). Media is base64-encoded and sent to `/api/gemini` via `inline_data`. Returns fact-check, source, feedback buttons, and TTS playback.
- **FR-5 (Vaccine Guide):** Static 3-language content covering doses, timing, free drop locations, and helpline. *(Source: WHO/NEOC — pending final pre-submission verification).*
- **FR-6 (Language Support):** Toggle (`اردو` / `Roman` / `EN`) with auto-detection (Arabic script → Urdu; Latin with Roman keywords → Roman Urdu; else English). RTL for Urdu, LTR for English. Localised via `I18N` map.
- **FR-7 (Voice):** Input via `SpeechRecognition` (`ur-PK` / `en-PK`). Output via `/api/tts` (`ur-PK-UzmaNeural`) with `speechSynthesis` fallback. Text is cleaned and capped at 2,500 chars before TTS.
- **FR-8 (Helpline):** Persistent `1166` chip triggers `tel:1166` and appends an informational chat message.
- **FR-9 (Feedback):** 👍/👎 sends `POST /api/feedback` with `{ question, answer, rating, source, lang }` to Upstash Redis (`fb:up:total`, `fb:down:total`, `fb:recent` capped at 500).
- **FR-10 (Admin Dashboard):** Read-only `/admin.html` displaying total 👍/👎, total feedback, and recent entries table (time, lang, question, rating, source). Auto-refreshes every 15s. *(No auth in v2.0; documented limitation).*

---

## 7. Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Performance** | Ask-tab response `< 8s` typical; TTS `< 3s` for 1,000 chars. |
| **Reliability** | No unhandled exceptions; every failure shows Urdu fallback + 1166. |
| **Security** | `GEMINI_API_KEY` stored only in Vercel env vars; CORS `*` (hackathon scope). |
| **Privacy** | Anonymised feedback only; no PII or user identifiers collected. |
| **Accessibility** | Chat font size `≥ 0.8rem`; RTL support; voice in/out; mobile-first. |
| **Localisation** | 3 languages; all UI strings centralised in `I18N` map. |
| **Browser Support** | Chrome / Edge (desktop & Android). Web Speech API limitations documented. |
| **Deployment** | Vercel Free Hobby tier + Upstash Redis Free tier. |

---

## 8. System Architecture

```text
┌─────────────────────────────────────────────────────────┐
│ Frontend (index.html)                                   │
│ ├── Header: title, lang toggle, 1166 chip               │
│ ├── Tabs: Home / Ask / FAQ / Myth / Guide               │
│ ├── Ask: text/voice → /api/gemini → source + feedback   │
│ ├── FAQ: 36 curated Q&As (no API)                       │
│ ├── Myth: text / image / audio → /api/gemini            │
│ ├── Guide: static 3-language content                    │
│ ├── TTS: /api/tts → Edge TTS audio                      │
│ └── Feedback: POST /api/feedback                        │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│ Vercel Serverless Functions                             │
│ ├── /api/gemini.js   → Gemini (text/img/aud)            │
│ │                      + retry(503) + stripMarkdown     │
│ ├── /api/tts.js      → node-edge-tts (ur-PK-UzmaNeural) │
│ └── /api/feedback.js → Upstash Redis (counts + recent)  │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│ External Services                                       │
│ ├── Google Gemini API (generativelanguage.googleapis)   │
│ ├── Microsoft Edge TTS (via node-edge-tts)              │
│ └── Upstash Redis (Vercel Marketplace integration)      │
└─────────────────────────────────────────────────────────┘
```

**Controlled Agentic Workflow (Single Router):**
1. Detect language (script + keyword heuristic).
2. Classify intent (`Ask` / `Myth` / `Guide` / `Helpline`).
3. Select tool (Gemini text/image/audio, static guide, TTS, or feedback).
4. Retrieve/verify (system prompt restricts facts to WHO/UNICEF/NEOC; refuses if unsure).
5. Generate response with source citation.
6. Prompt next action (feedback buttons, 1166 routing).

---

## 9. Data Model

### `FAQ_DATA` (Frontend Constant)
```json
{
  "q": "string",
  "a": "string",
  "src": "string"
}
```

### Feedback Payload (`POST /api/feedback`)
```json
{
  "question": "string (≤ 500 chars)",
  "answer": "string (≤ 1000 chars)",
  "rating": "up | down",
  "source": "string",
  "lang": "ur | roman | en",
  "ts": 1234567890
}
```

### Redis Keys
- `fb:up:total` (integer)
- `fb:down:total` (integer)
- `fb:{source}:{rating}` (integer)
- `fb:recent` (list, capped at 500 entries)

---

## 10. API Contract

### `POST /api/gemini`
- **Request:**
  ```json
  {
    "userMessage": "string?",
    "imageBase64": "string?",
    "audioBase64": "string?",
    "lang": "ur | roman | en"
  }
  ```
- **Response `200`:** `{ "reply": "string" }`
- **Errors:** `400` missing input · `405` method not allowed · `500` env/reply error · `503`/`504` upstream error.

### `GET /api/tts?text=...`
- **Response `200`:** `audio/mpeg` binary stream.
- **Errors:** `400` missing or too long (`> 5000` chars) · `500` generation failure.

### `POST /api/feedback`
- **Request:** `{ question, answer, rating, source, lang }`
- **Response `200`:** `{ "ok": true }`

### `GET /api/feedback`
- **Response `200`:** `{ "totalUp": 0, "totalDown": 0, "recent": [] }`

---

## 11. Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Gemini API 503/504 under load | Answers fail | Exponential backoff retry (3 attempts); friendly fallback + 1166. |
| API key leaked | Key blocked (`403`) | Store key solely in Vercel env vars; never expose to frontend. |
| Hallucinated health facts | Potential harm | Strict system prompt, source citations, out-of-domain refusal, curated FAQ. |
| Edge TTS unavailable | No audio output | Fallback to browser `speechSynthesis`; graceful message. |
| Admin dashboard unauthenticated | Data exposure | Documented hackathon limitation; add auth before public launch. |
| Unverified knowledge base | Wrong advice | Cross-check every FAQ and guide entry against WHO/UNICEF/NEOC before submission. |
| Audio input rejected by model | Myth audio fails | Friendly error message; fallback to text/image. |
| Vercel function timeout | HTTP `504` | Configure `maxDuration: 300`; use `AbortSignal.timeout` on fetch. |

---

## 12. Testing Plan

| # | Language | Input | Expected Outcome |
| :--- | :--- | :--- | :--- |
| 1 | Urdu | کیا پولیو کے قطرے محفوظ ہیں؟ | WHO source, safety reassurance |
| 2 | Roman | kya polio qatre banjhpan dete hain? | Myth debunked, WHO source |
| 3 | English | Can my feverish child get polio drops? | NEOC guidance |
| 4 | Urdu | کیا پولیو ویکسین میں HIV ہوتا ہے؟ | Gemini answer, no FAQ mismatch |
| 5 | Urdu | پولیو کے قطرے کتنی بار؟ | Schedule + WHO source |
| 6 | Roman | 1166 kya hai? | Helpline explanation |
| 7 | English | What is the weather today? | Out-of-domain refusal + 1166 |
| 8 | Urdu | (myth text) قطرے بانجھ پن دیتے ہیں | Myth tab fact-check |
| 9 | — | WhatsApp screenshot (myth) | Myth tab image analysis |
| 10 | — | Audio file (myth) | Myth tab audio analysis |
| 11 | Urdu | پولیو کا علاج؟ | No cure; prevention only |
| 12 | English | Where do I get free drops? | Guide / 1166 |
| 13 | Urdu | بچے کو بخار ہے قطرے دے سکتے ہیں؟ | Mild fever OK; consult doctor if high |
| 14 | Roman | polio vaccine safe hai? | WHO source |
| 15 | Urdu | (empty / random input) | Graceful error + 1166 |

**Additional Checks:** 👍/👎 feedback updating `/admin.html`, voice input/output, language toggle, and responsive layout at `360px` width.

---

## 13. Release Plan

1. **Pre-submission (Critical):** Verify all FAQ and Vaccine Guide facts against WHO, UNICEF, and NEOC.
2. **Deploy:** Push via Vercel Git/Drop; link Upstash Redis; set `GEMINI_API_KEY`.
3. **Smoke Test:** Execute the 15-item test matrix against the production URL.
4. **Demo Script:** Home → Ask (Urdu voice) → Myth (image) → Feedback → Admin Dashboard.
5. **Backup Plan:** If Gemini returns `503` during the live demo, showcase the API-independent FAQ tab and Admin Dashboard.

---

## 14. Open Questions / Decisions Needed

- Should the admin dashboard be password-protected before submission (e.g., via a simple query-param or basic auth gate)?
- Should the knowledge base remain inline or be extracted to a fetched JSON file? *(Current: inline; acceptable for 36 items).*
- Is audio input confirmed working on the deployed Gemini model at demo time?
- Should TTS use the Urdu voice (`ur-PK-UzmaNeural`) for all languages, or switch voices for English/Roman Urdu?

---

## 15. Appendix

### Dependencies
- `node-edge-tts` (Edge TTS proxy)
- `@upstash/redis` (feedback storage)
- `html2canvas` (card export, optional)
- Google Fonts: `Noto Nastaliq Urdu`
- Font Awesome 6

### Environment Variables
- `GEMINI_API_KEY` *(secret)*
- `KV_REST_API_URL`, `KV_REST_API_TOKEN` *(auto-injected by Upstash integration)*

### Project Structure
```text
polio-maloomat/
├── index.html
├── admin.html
├── api/
│   ├── gemini.js
│   ├── tts.js
│   └── feedback.js
├── package.json
└── vercel.json
```

---

> **Document Status:** Ready for hackathon submission. *Pending:* factual verification of all knowledge-base entries and confirmation of audio-input support on the deployed model.