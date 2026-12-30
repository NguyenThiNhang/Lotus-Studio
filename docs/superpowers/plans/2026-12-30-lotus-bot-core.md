# Lotus Bot core (kiến thức, chat, trí nhớ, sự sống, tour) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Lotus Bot a large searchable knowledge base, a no-AI chat that answers and runs small in-app tasks, on-device memory with export/import, time-aware personality, and spotlight tours, all inside the static page.

**Architecture:** New `src/bot_*.js` modules inlined by `build.py` after `bot.js`; data files `kb/*.md` → `kb/kb.json` and `src/bot_intents.json` inlined as constants. Everything runs in the browser; the Worker is untouched. Memory is one localStorage key with JSON export/import.

**Tech Stack:** vanilla JS (ES2020), node:test with `tests/load.mjs` sandbox, Python 3 build scripts with unittest.

**Spec:** `docs/superpowers/specs/2026-12-30-lotus-bot-core-design.md` (section 13 overrides earlier sections).

## Global Constraints

- No AI/LLM, no network calls from new code, nothing for sales to install or log in to.
- No prices anywhere in copy (`giá`, `$`, `USD`, `GBP`, `£` banned by `build_kb.py` except "không in/ghi/báo/bịa giá"); never mock sales, customers or products.
- Vietnamese typed without diacritics must match: one `viNorm()` used at index time and query time.
- Bundle stays a single HTML file: new src files get a marker in `src/index.html` and `build.py`; no npm dependencies in the page.
- Tests: `timeout 280 node --test tests/ worker/test/` and `py -X utf8 -m unittest discover -s tools -p "test_*.py"` stay green; commits in Vietnamese without diacritics, trailer `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.
- Brand UI tokens from spec §13.5; respect `prefers-reduced-motion`.

## Review Focus

1. Query of only stopwords or empty string → `kbAnswer` returns `none`, never throws (T1 test `kbAnswer empty`).
2. Command with a number out of range ("tải 500 ảnh") → clamps to photos available, asks confirm above 12 (T3 test `export clamps and confirms`).
3. Imported memory file from a newer schema or garbage → rejected with a message, existing memory untouched (T5 test `memImport rejects`).
4. Time boundaries: 23:00 and 06:00 exactly for sleep, streak across midnight with freeze (T6 tests).
5. Tour target element missing from DOM → step skipped, tour never stuck (T7 test `tour skips missing target`).

---

### Task 1: Vietnamese normalizer + BM25 index (`src/bot_kb.js`)

**Files:** Create `src/bot_kb.js`, `tests/bot_kb.test.mjs`.

**Produces:** `viNorm(s:string):string`, `viTokens(s:string):string[]` (stopwords removed, numbers kept), `kbIndex(docs:{id,title,aliases[],tags[],body}[]):Index`, `kbSearch(idx, q, limit=5):{doc,score}[]`, `kbAnswer(idx, q):{kind:'one',doc}|{kind:'many',docs}|{kind:'none'}`.

- [ ] Test `viNorm` ('Tải ảnh' → 'tai anh', 'Đổi' → 'doi', NFD input same as NFC, collapses spaces).
- [ ] Test `viTokens` drops `cho, toi, minh, giup, lam, nhu, nao, the, voi, la, cai, cac, nhe, oi, a, u, di` but keeps `5`, `uk`, `mo`, `bat`.
- [ ] Test `kbSearch`: query 'tai anh uk' ranks doc 'Tải ảnh' above 'Đổi thị trường'; fuzzy 'cnava' finds 'Canva'; prefix 'what' finds 'WhatsApp'; aliases weigh more than body.
- [ ] Test `kbAnswer`: clear winner → one; close scores → many (≤3); nothing/empty/stopwords → none.
- [ ] Run, expect FAIL (functions undefined). Implement: BM25 (k1=1.2, b=0.75) over field-weighted terms (title 3, aliases 2.5, tags 2, body 1); exact term 1.0, prefix (q≥3 chars) 0.6, Damerau–Levenshtein ≤1 for terms ≥4 chars 0.5; docs matching all query terms get ×1.8; `one` when top ≥ 1.5× second or sole result.
- [ ] Run, expect PASS. Commit "Lotus Bot: chuan hoa tieng Viet + chi muc BM25".

### Task 2: Knowledge base content and build (`kb/`, `tools/build_kb.py`, runtime docs)

**Files:** Create `kb/*.md` (≥170 entries across `app.md, editor.md, canva.md, brand.md, workflow.md, bot.md, troubleshooting.md, shortcuts.md`), `tools/build_kb.py`, `tools/test_build_kb.py`, `kb/kb.json` (generated, committed). Modify `build.py` (marker `/*__KB__*/` → `const KB_DOCS = <json>;`), `src/index.html` (marker before `/*__BOT__*/`), `src/bot_kb.js` (`kbRuntimeDocs()`), `tests/build.test.mjs`.

**Entry format** (one per block, blocks separated by a line `---`):
```
### Bật chia sẻ link trong Canva
id: canva-share-link
tags: canva, chia sẻ
aliases: bat chia se; share link; link ai cung sua duoc
action: help:share-link
Body paragraphs / numbered steps...
```
**Produces:** `kb/kb.json = {version:<sha1[:8] of content>, docs:[{id,title,tags[],aliases[],body,action|null,topic}]}`; `kbRuntimeDocs():doc[]` built from `SEASONS, THEMES, SK_NAMES, TEXT_STYLES, DECORS, BOT_HELP, BOT_ERRORS`, UK series list and formats, each guarded by `typeof`.

- [ ] `tools/test_build_kb.py`: parse sample with 2 entries → ids/aliases/body; duplicate id → `ValueError`; banned `$120` → `ValueError`; allowed "không in giá"; entry with <2 aliases → error.
- [ ] Run, FAIL. Implement `parse_kb(text, topic) -> list[dict]`, `validate(docs)`, `build(root) -> dict`, CLI writes `kb/kb.json`. PASS.
- [ ] Write `kb/*.md` content (≥170 entries; every BOT_HELP topic split per step; every app control; brand rules; Lotus workflow; Canva; every `BOT_ERRORS` code; bot itself incl. export/import memory). Run `py tools/build_kb.py`.
- [ ] `tests/bot_kb.test.mjs`: `kb.json` has ≥170 docs, unique ids, each ≥2 aliases; `kbRuntimeDocs()` with brand.js+bot.js loaded returns ≥100 docs; combined ≥300; `kbSearch` over combined for 'bat chia se link' returns `canva-share-link` first; 'valentine us' returns a season doc.
- [ ] `tests/build.test.mjs`: bundle contains `KB_DOCS` and no `/*__KB__*/`. `py build.py`, node --check bundle. Commit "Lotus Bot: kho kien thuc 300+ muc".

### Task 3: Chat engine, intents and actions (`src/bot_chat.js`, `src/bot_actions.js`, `src/bot_intents.json`)

**Files:** Create the three files, `tests/bot_chat.test.mjs`. Modify `src/bot.js` (botPanel gets chat UI: `.botChat` log, `.botInput` form, chips), `build.py` + `src/index.html` (markers `/*__INTENTS__*/` → `const BOT_INTENTS = [...]`, `/*__CHAT__*/`, `/*__ACTIONS__*/`), `src/studio.js` (expose `setFormat`, `openSection(id)` helpers if missing).

**Produces:** `SLOTS` (market: uk|us synonyms; format: 1:1|4:5|9:16; n: integer; section: photos|text|logo|cover|color|templates|canva|export; toggle: on|off; q: free text remainder), `matchIntent(text, intents=BOT_INTENTS):{id,slots,score,missing[]}|null`, `BOT_ACTIONS: {[id]: {label, run(slots):string|Promise<string>, destructive?:bool, undo?:()=>void}}`, `class BotChat { handle(text):Reply }` where `Reply = {text, mood, chips?:[{label,send}], docs?}`; pending state for one missing slot (30 s) and confirm (15 s).

- [ ] Tests: 'doi sang us' → set-market {market:'us'}; 'Tải 5 ảnh UK mẫu Q&A' → export-many {n:5, market:'uk', q:'q&a'}; 'mo muc chu' → open-section {section:'text'}; 'tắt whatsapp' → toggle-wa off; 'xoa het anh' → clear-photos destructive; 'canva share link la gi' → null (KB path).
- [ ] Tests BotChat: missing market asks with chips UK/US then runs on 'uk'; destructive asks confirm, 'không' cancels, 'có' runs; export n>12 confirms; unknown text → KB answer or fallback logging to `memLog('unmatched')`; `botPanel()` has `.botInput`.
- [ ] FAIL → implement (≥40 intents in JSON with `id, examples[], patterns[], slots{required[]}, action`) → PASS. Commit "Lotus Bot: chat lenh khong AI, so hanh dong".

### Task 4: Command palette and macros (`src/bot_palette.js`)

**Files:** Create `src/bot_palette.js`, `tests/bot_palette.test.mjs`; modify `src/keys.js` (Ctrl+K / Cmd+K), markers.

**Produces:** `paletteItems():{id,label,hint,run}[]` (actions + help topics + tours), `filterItems(items,q):items` (viNorm substring + token prefix, ≤8), `openPalette()`, `macroStart(name)`, `macroStop()`, `macroRun(name)`, `macroList()` (stored in memory `macros`).

- [ ] Tests: filter 'dien canva' finds fill action; macro records action ids+slots while active, replays in order via injected runner; stop without start is a no-op. FAIL → implement → PASS. Commit "Lotus Bot: bang lenh nhanh Ctrl+K va macro".

### Task 5: Memory with export/import and in-app reminders (`src/bot_memory.js`)

**Files:** Create `src/bot_memory.js`, `tests/bot_memory.test.mjs`; modify `src/bot.js` (panel tab "Trí nhớ": summary, Xuất/Nhập/Xoá buttons, reminders list, goal input).

**Produces:** `MEM_KEY='lotus-bot:mem'`, `memLoad()`, `memSave()`, `memLog(type, meta)` (cap 500), `memExport():string`, `memImport(json):{ok,error?}` (requires `v===1`, merges events by ts, replaces prefs), `memClear()`, `memSummary(sinceTs):{count,byType}`, `addReminder({at:'HH:MM', text})`, `dueReminders(now:Date, mem):reminder[]` (once per day), `memDownload()`.

- [ ] Tests: log caps at 500 keeping newest; export→import roundtrip equal; import garbage / v:2 rejected and memory unchanged; dueReminders fires at 08:00 once; summary counts by type. FAIL → implement → PASS. Commit "Lotus Bot: tri nho tren may, xuat nhap file, nhac viec".

### Task 6: Life: context messages, day mood, streaks, badges, away report (`src/bot_life.js`)

**Files:** Create `src/bot_life.js`, `tests/bot_life.test.mjs`; modify `src/bot.js` (botInteractive uses `pickMessage`, mood from `dayMood`, sleep pose).

**Produces:** `BOT_EVENTS` table, `pickMessage(ctx:{on, hour, date, section?}, state:{last:{[id]:ts}}, now):{text,id}|null` (prio desc, cooldown per id), `dayMood(now, done, goal):'relaxed'|'calm'|'concerned'|'sweaty'|'panic'`, `isAsleep(now)` (23:00 ≤ t < 06:00), `streakUpdate(streak:{last,count,freeze}, today:'YYYY-MM-DD')`, `BADGES:[{id,title,check(mem)}]`, `newBadges(mem)`, `awayReport(mem, now):string|null` (>6 h away), `vnHoliday(date):string|null` (Tết by lookup table 2026–2028, 8/3, 20/10, 20/11, Trung thu table, 2/9, 1/6).

- [ ] Tests: priorities and cooldown; mood curve (goal 3: 0 done at 09:00 → calm, 0 at 16:00 → sweaty, 0 at 20:00 → panic, 3 → relaxed); sleep edges; streak +1 consecutive, freeze used on one-day gap, reset on two; badge first-export; awayReport after 7 h; holidays. FAIL → implement → PASS. Commit "Lotus Bot: tam trang theo ngay, streak, huy hieu, loi theo ngu canh".

### Task 7: Tours, hint dots, nudges, Pause/Hide (`src/bot_tour.js`)

**Files:** Create `src/bot_tour.js`, `tests/bot_tour.test.mjs`; modify `src/bot.js` (panel head: Tạm dừng / Ẩn 24 h buttons; `botPaused()` checked by animations), `src/index.html` CSS (`.botSpot`, `.botPop`, `.botHint`, `.botPaused`).

**Produces:** `TOURS = {first:[{sel,text,advanceOn?}], canva:[...]}`, `class Tour { constructor(steps, dom) ; start(); next(); back(); stop(); get index }` skipping steps whose `dom.querySelector(sel)` is null, `hintTargets(mem):sel[]`, `dismissHint(sel)`, `nudge(ctx, mem):{text}|null` (section >60 s, 2 errors, exit intent; once per session), `setPaused(bool)`, `hideFor24h()`.

- [ ] Tests: tour skips missing target and finishes; back/next bounds; hints exclude dismissed; nudge once; paused flag persisted. FAIL → implement → PASS. Commit "Lotus Bot: tour spotlight, cham goi y, tam dung/an".

### Task 8: UI polish, README, build, review, push

- [ ] CSS tokens in `src/index.html` (`--lotus-cream, --lotus-ivory, --lotus-navy, --lotus-pink, --lotus-rose, --lotus-gold, --lotus-line`), chat bubbles (bot left cream, user right pink-tint), panel layout desktop card / mobile sheet, focus rings, 180 ms transitions, reduced-motion.
- [ ] README "Lotus Bot" section: kho kiến thức, cách hỏi/giao việc, Ctrl+K, macro, trí nhớ xuất/nhập, tour, tạm dừng. `py build.py`; `node --check` bundle; full test suites green.
- [ ] Fresh code review subagent (opus) with Review Focus; fix Critical/Important with tests; commit; `git push lotus lotus-rebrand:main`.
