# Product Requirements Document (PRD)
## Polio Awareness AI Assistant — "پولیو معلومات"

**Version:** 2.0  
**Status:** In Development (Hackathon Submission)  
**Last Updated:** December 2026  
**Owner:** Polio Maloomat Team  
**Platform:** Web (single-page application, mobile-first)  
**Deployment:** Vercel (Serverless Functions + static frontend)

---

## 1. Executive Summary

The Polio Awareness AI Assistant is a multilingual, voice-enabled web application that answers polio-related questions from Pakistani parents and caregivers. It validates user emotions, replies in simple Urdu/English/Roman Urdu, cites verified public-health sources (WHO, UNICEF, NEOC), debunks WhatsApp rumours via text, image, or audio, and routes serious complaints to the official **Sehat Tahaffuz 1166** helpline.

The project demonstrates a controlled **agentic workflow** — intent detection → tool selection → retrieval/verification → grounded response → next action — without unnecessary multi-agent orchestration.

---

## 2. Problem Statement

Pakistan remains one of the last countries where wild poliovirus is endemic. Repeated vaccination campaigns have created fatigue, mistrust, and a flood of WhatsApp rumours (infertility, secret drugs, foreign conspiracy). Parents — mostly mothers on mobile phones — have hundreds of repeated questions and no calm, trustworthy, Urdu-first source to answer them.

**Pain points:**
- Rumours spread faster than official clarifications.
- Existing information is in English, dense, or not voice-friendly.
- Parents do not know about the 1166 helpline.
- Official materials are not designed for WhatsApp forwarding.

---

## 3. Goals & Success Metrics

| Goal | Metric | Target (hackathon demo) |
|---|---|---|
| Answer common polio questions accurately | % of FAQ-tab answers matching verified source | 100% (pre-written) |
| Ground every answer in a source | % of bot replies with visible source citation | ≥ 95% |
| Refuse when uncertain | % of out-of-domain questions that return "insufficient" + 1166 | 100% |
| Multilingual support | Languages supported end-to-end | 3 (Urdu, English, Roman Urdu) |
| Voice accessibility | Voice input + voice output working on Chrome/Edge mobile | Yes |
| Rumour debunking | Myth tab accepts text + image + audio | Yes |
| Feedback capture | 👍/👎 stored and visible on admin dashboard | Yes |
| Reliability | No unhandled JS errors; graceful API failure messaging | Yes |

---

## 4. Target Users

**Primary:** Pakistani mothers and fathers aged 20–40, mobile-first, low-to-moderate digital literacy, comfortable in Urdu (script or Roman), often using WhatsApp as primary information channel.

**Secondary:** Community health workers, teachers, religious leaders, and journalists who need quick verified facts.

**Tertiary:** Polio programme staff who want anonymised insight into common questions and misinformation trends (via admin dashboard).

---

## 5. Scope

### In Scope (v2.0)

1. **Home tab** with three entry cards: Ask a Question, Check a Myth, Vaccination Guidance.
2. **Ask tab** — free-text or voice question → Gemini answer with source citation and feedback buttons.
3. **FAQ tab** — 36 pre-written Urdu Q&As with sources; click to ask.
4. **Myth Checker tab** — text input, image upload (WhatsApp screenshot), or audio upload → Gemini fact-check with source.
5. **Vaccine Guide tab** — static verified guidance in 3 languages.
6. **Language toggle** — Urdu / Roman Urdu / English, with script detection.
7. **Voice input** — Web Speech API (Urdu/English).
8. **Voice output** — Microsoft Edge TTS via Vercel serverless proxy, with browser `speechSynthesis` fallback.
9. **Official helpline button** — one-tap `tel:1166` + message.
10. **Feedback** — 👍/👎 per bot reply stored in Upstash Redis.
11. **Admin dashboard** (`/admin.html`) — aggregate up/down counts + recent feedback table, auto-refresh.
12. **Error handling** — friendly Urdu message + 1166 routing on any failure; exponential backoff on 503; Markdown stripping.
13. **Source citations** — collapsible "ماخذ" footer on every bot reply.
14. **Out-of-domain refusal** — explicit "insufficient evidence" path, never hallucinate.

### Out of Scope (v2.0)

- True vector-embedding RAG (replaced by curated knowledge + Gemini grounding).
- User accounts / authentication.
- Appointment booking or fake vaccination centre locator.
- Native mobile apps.
- SMS/WhatsApp bot integration.
- Real-time campaign schedule API.
- Paid tier scaling / SLA guarantees.

---

## 6. Functional Requirements

### FR-1: Home & Navigation
- Home tab shows 3 cards: **Ask**, **Myth Check**, **Vaccine Guide**.
- Persistent header with app title, language toggle, and 1166 chip.
- Tab bar: Home, Ask, FAQ, Myth, Guide.
- Mobile: tabs scroll horizontally; panels stack vertically.

### FR-2: Ask a Question
- Input: text or voice (Web Speech API, `ur-PK` / `en-PK`).
- On submit: user message → loading indicator → Gemini call via `/api/gemini`.
- Response: clean text (Markdown stripped), collapsible source, 👍/👎 buttons.
- Voice output auto-plays via `/api/tts`.
- On API failure: friendly Urdu message + 1166 source, no crash.

### FR-3: FAQ Tab
- Displays 36 curated Q&As, each with a source label.
- Clicking an FAQ jumps to Ask tab and submits the question.
- All FAQ answers are pre-written and require no API call.

### FR-4: Myth Checker
- Accepts three inputs: text, image (jpg/png), audio (mp3/wav/m4a).
- Image/audio are base64-encoded and sent to `/api/gemini` with `inline_data`.
- Response: Gemini fact-check + source + feedback buttons.
- Voice output plays the reply.

### FR-5: Vaccine Guide
- Static content in 3 languages: doses, timing, where to get free drops, helpline.
- Source: WHO / NEOC (to be verified before submission).

### FR-6: Language Support
- Toggle: اردو / Roman / EN.
- Auto-detect script: Arabic-script → Urdu; Latin with roman keywords → Roman Urdu; else English.
- RTL for Urdu, LTR for English.
- All UI labels localised via `I18N` map.

### FR-7: Voice
- **Input:** `SpeechRecognition` with `ur-PK` or `en-PK`. On error, friendly message.
- **Output:** `/api/tts` (Edge TTS, `ur-PK-UzmaNeural`). Falls back to `speechSynthesis`.
- Text cleaned (Markdown removed, capped at 2500 chars) before TTS.

### FR-8: Helpline
- Persistent 1166 chip in header.
- Clicking opens `tel:1166` and adds a chat message explaining the helpline.

### FR-9: Feedback
- 👍/👎 per bot reply.
- POST to `/api/feedback` with `{question, answer, rating, source, lang}`.
- Stored in Upstash Redis (`fb:up:total`, `fb:down:total`, `fb:recent` list capped at 500).

### FR-10: Admin Dashboard
- `/admin.html` — read-only view.
- Shows: total 👍, total 👎, total feedback, recent table (time, lang, question, rating, source).
- Auto-refresh every 15 seconds.
- No authentication in v2.0 (documented limitation; see §11).

---

## 7. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Performance** | Ask-tab response < 8s typical; TTS < 3s for 1000 chars. |
| **Reliability** | No unhandled exceptions; every failure shows Urdu fallback + 1166. |
| **Security** | Gemini API key stored only in Vercel env vars; never in frontend. CORS `*` on API routes (hackathon scope). |
| **Privacy** | Feedback stores question text anonymised (no PII collected). No user identifiers. |
| **Accessibility** | Font size ≥ 0.8rem in chat; RTL support; voice in/out; mobile-first. |
| **Localisation** | 3 languages; all UI strings in `I18N` map. |
| **Browser support** | Chrome / Edge (desktop + Android). Web Speech API limitations documented. |
| **Deployment** | Vercel Drop or Git; free Hobby tier; Upstash Redis free tier. |

---

## 8. System Architecture
┌─────────────────────────────────────────────────────────┐
│ Frontend (index.html) │
│ ├── Header: title, lang toggle, 1166 chip │
│ ├── Tabs: Home / Ask / FAQ / Myth / Guide │
│ ├── Ask: text/voice → /api/gemini → source + feedback │
│ ├── FAQ: 36 curated Q&As (no API) │
│ ├── Myth: text / image / audio → /api/gemini │
│ ├── Guide: static 3-language content │
│ ├── TTS: /api/tts → Edge TTS audio │
│ └── Feedback: POST /api/feedback │
└─────────────────────────────────────────────────────────┘
│
▼
┌─────────────────────────────────────────────────────────┐
│ Vercel Serverless Functions │
│ ├── /api/gemini.js → Gemini 3.8-flash (text/img/aud) │
│ │ + retry(503) + stripMarkdown │
│ ├── /api/tts.js → node-edge-tts (ur-PK-UzmaNeural)│
│ └── /api/feedback.js → Upstash Redis (counts + recent) │
└─────────────────────────────────────────────────────────┘
│
▼
┌─────────────────────────────────────────────────────────┐
│ External │
│ ├── Google Gemini API (generativelanguage.googleapis) │
│ ├── Microsoft Edge TTS (via node-edge-tts) │
│ └── Upstash Redis (Vercel Marketplace integration) │
└─────────────────────────────────────────────────────────┘


**Agentic workflow (controlled, single router):**
1. Detect language (script + keyword heuristic).
2. Classify intent (Ask / Myth / Guide / Helpline).
3. Select tool (Gemini text / Gemini image / Gemini audio / static guide / TTS / feedback).
4. Retrieve/verify (system prompt restricts facts to WHO/UNICEF/NEOC; refuses if unsure).
5. Generate response with source citation.
6. Next action (feedback buttons, 1166 routing).

---

## 9. Data Model

### FAQ_DATA (frontend constant)
json
{ "q": "string", "a": "string", "src": "string" }
{
  "question": "string (≤500)",
  "answer": "string (≤1000)",
  "rating": "up | down",
  "source": "string",
  "lang": "ur | roman | en",
  "ts": 1234567890
}
Redis keys
fb:up:total (int)

fb:down:total (int)

fb:{source}:{rating} (int)

fb:recent (list, capped 500)
10. API Contract
POST /api/gemini
Request:

json
{ "userMessage": "string?", "imageBase64": "string?", "audioBase64": "string?", "lang": "ur|roman|en" }
Response 200: { "reply": "string" }
Errors: 400 missing input; 405 method; 500 env/reply; 503/504 upstream.

GET /api/tts?text=...
Response 200: audio/mpeg binary.
Errors: 400 missing/too long (>5000); 500 generation failure.

POST /api/feedback
Request: { question, answer, rating, source, lang }
Response 200: { ok: true }

GET /api/feedback
Response 200: { totalUp, totalDown, recent: [...] }

11. Risks & Mitigations
Risk	Impact	Mitigation
Gemini API 503/504 under load	Answers fail	Exponential backoff retry (3 attempts); friendly fallback + 1166.
Gemini API key leaked	Key blocked (403)	Key only in Vercel env vars; never in frontend.
Hallucinated health facts	Harm to users	Strict system prompt; source citation; out-of-domain refusal; curated FAQ.
Edge TTS unavailable	No voice	Fallback to speechSynthesis; graceful message.
Admin dashboard unauthenticated	Data exposure	Documented limitation; acceptable for hackathon demo; add auth before public launch.
Knowledge base unverified	Wrong advice	Must cross-check every FAQ + guide entry against WHO/UNICEF/NEOC before submission.
Audio input rejected by model	Myth audio fails	Friendly error; documented; fallback to text/image.
Vercel function timeout	504	maxDuration: 300; AbortSignal.timeout on fetch.
12. Testing Plan
Test matrix (minimum 15 questions):

#	Language	Input	Expected
1	Urdu	کیا پولیو کے قطرے محفوظ ہیں؟	WHO source, safe message
2	Roman	kya polio qatre banjhpan dete hain?	Myth debunked, WHO source
3	English	Can my feverish child get polio drops?	NEOC guidance
4	Urdu	کیا پولیو ویکسین میں HIV ہوتا ہے؟	Gemini answer, no FAQ mis-match
5	Urdu	پولیو کے قطرے کتنی بار؟	Schedule + WHO source
6	Roman	1166 kya hai?	Helpline explanation
7	English	What is the weather today?	Out-of-domain refusal + 1166
8	Urdu	(myth text) قطرے بانجھ پن دیتے ہیں	Myth tab fact-check
9	—	WhatsApp screenshot (myth)	Myth tab image analysis
10	—	Audio file (myth)	Myth tab audio analysis
11	Urdu	پولیو کا علاج؟	No cure, prevention only
12	English	Where do I get free drops?	Guide / 1166
13	Urdu	بچے کو بخار ہے قطرے دے سکتے ہیں؟	Mild fever OK, doctor if high
14	Roman	polio vaccine safe hai?	WHO source
15	Urdu	(empty / random)	Graceful error + 1166
Also test: feedback 👍/👎 → admin page updates; voice input; voice output; language toggle; mobile layout at 360px width.

13. Release Plan
Pre-submission (critical): verify all FAQ + guide facts against WHO/UNICEF/NEOC.

Deploy: Vercel Drop or Git; link Upstash Redis; set GEMINI_API_KEY env var.

Smoke test: run test matrix on production URL.

Demo script: home → ask (Urdu voice) → myth (image) → feedback → admin dashboard.

Backup plan: if Gemini 503 during live demo, show FAQ tab and admin dashboard (both API-independent).

14. Open Questions / Decisions Needed
Should admin dashboard be password-protected before submission? (Recommend: yes, even a simple query-param gate.)

Should the knowledge base be moved to a JSON file and fetched, or stay inline? (Current: inline; acceptable for 36 items.)

Is audio input to Gemini 3.8-flash confirmed working on the deployed model at demo time? (Must verify.)

Which languages should TTS read? Currently Urdu voice reads all; confirm acceptable for English/Roman replies.

15. Appendix
Dependencies:

node-edge-tts (Edge TTS)

@upstash/redis (feedback storage)

html2canvas (card export, optional)

Google Fonts: Noto Nastaliq Urdu

Font Awesome 6

Environment variables:

GEMINI_API_KEY (secret)

KV_REST_API_URL, KV_REST_API_TOKEN (auto-injected by Upstash integration)

Files:

text
polio-maloomat/
├── index.html
├── admin.html
├── api/gemini.js
├── api/tts.js
├── api/feedback.js
├── package.json
└── vercel.json
Document status: Ready for hackathon submission. Pending: factual verification of all knowledge-base entries and confirmation of audio-input support on the deployed model.

text

### How to save it as `.md`

1. On your computer, open **Notepad** (Windows) or **TextEdit** (Mac, set to plain text mode).
2. Paste the entire content above.
3. Save as `PRD-Polio-Awareness-AI-Assistant.md` — make sure the file extension is `.md`, not `.txt`.
4. If your editor appends `.txt` automatically, choose "Save As" → select "All Files" → type the filename with `.md` at the end.

The file will render as formatted Markdown on GitHub, Notion, VS Code, Obsidian, or any Markdown viewer.


