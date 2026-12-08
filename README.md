# קוראים ביחד · ReadTogether

**Hebrew reading practice for children up to 3rd grade who find reading hard, with a parent sitting beside them.**
Short, calm practices that adapt to what each child finds hard: no timer, no "wrong!", no comparing.

**Live:** [korim-beyachad.onrender.com](https://korim-beyachad.onrender.com) · installable on a tablet, works offline

<p align="center">
  <img src="docs/twins.gif" width="260" alt="Twins: a word with a missing letter; a wrong letter fades, the right one fills the word">
</p>

> Not a diagnosis and not a treatment: practice alongside the child's teacher.
> The exercises follow the Israeli Ministry of Education's documents on teaching reading and on analysing reading errors.

---

## What a child does

Nine short "worlds" in three groups. Each takes a few minutes and ends with a sticker for the album.

| Group | World | What it practises |
|---|---|---|
| **Reading** | Listen and pick | Hear a syllable, pick it out of three: always including the same letter with the other vowel, so the child listens to the vowel. Higher levels: every vowel (four cards), then letters that sound alike (ב/פ, ד/ת, ג/ק, ז/ס) |
| | Twins | A word with a missing letter; pick it among letters that **look** alike (ד/ר/ך, ה/ח/ת, ו/ן/ז/י, ב/כ/פ) |
| | Blend | Syllable cards that slide together into a word, then its picture. Higher levels: the word isn't said, the child joins it alone; then words of up to four syllables, with shva |
| | Read aloud | The child reads a word; the parent marks it. Stuck? It splits into syllables, then is heard whole. Higher levels: long words, short sentences (help word by word), no niqqud (the help brings it back) |
| | Stories | Short stories about the child's friend, sentence by sentence; words become tappable when help is needed |
| **Writing** | Writing | Trace a letter with a finger → only its dashed outline → from memory, anywhere on the board |
| | Spelling detectives | Letters that **sound** alike (א/ה/ע, ח/כ, כּ/ק, ט/ת, ב/ו, ס/שׂ): hearing the word doesn't help, the child has to know it |
| **Understanding** | Put the story in order | Order a story's cards, retell it in their own words, pick its title |
| | Connect | Join what goes together (candles–hanukkiah, bee–honey, scissors–to cut) |

<p>
  <img src="docs/home.png" width="190" alt="Home screen">
  <img src="docs/spell.png" width="190" alt="Spelling detectives">
  <img src="docs/order.png" width="190" alt="Put the story in order">
  <img src="docs/match.png" width="190" alt="Connect">
</p>
<p>
  <img src="docs/twins.png" width="190" alt="Twins at level 2">
  <img src="docs/blend.png" width="190" alt="Blend">
  <img src="docs/write.png" width="190" alt="Writing">
  <img src="docs/parent.png" width="190" alt="The parent area">
</p>

**Three friends** to play with: an owl in a meadow, a ball on a pitch, a robot in space. The exercises are the same;
the place, colours and stickers change.

**The parent area** (behind a button that opens only when held for two seconds): the week's practices on every
device, how often each skill was right the first time, what's still hard with a tip for practising it together
away from the screen, which worlds the child sees, and each world's level.

## How it adapts

**Mastery per skill.** The server keeps every answer and works out, for each child and skill (a vowel, a pair of
look-alike letters, a group of sound-alike letters), a mastery between 0 and 1
([`Mastery.java`](backend/src/main/java/io/github/barakes/readtogether/practice/Mastery.java)):

- an answer scores **1** if right the first time, **½** the second time, **0** after that;
- **recent answers count more:** each older answer weighs 0.8 of the one after it;
- it **starts from "not known yet"** (as if there were one answer of ½), so a lucky answer isn't mastery;
- **forgetting:** every week without practice moves it a tenth of the way back to ½, so skills come back
  for review (spaced repetition).

`GET /api/children/{id}/plan?world=twins` returns each skill's weight (1.2 − mastery). The page shares out the next
practice's rounds by those weights, with a minimum for every skill, so a hard skill gets more practice and the child
still gets things right. If the plan doesn't arrive within 1.5 s, the practice starts without it.

**Levels.** Worlds with levels take one help away at each level (the picture, then the niqqud, then a second missing
letter). A practice with 80% right the first time moves up a level; under 50% moves down, quietly.

## Architecture

```mermaid
flowchart LR
  subgraph Tablet["Tablet / phone (PWA)"]
    UI["React 19 + TypeScript<br/>worlds, levels, album"]
    SW["Service worker<br/>page, fonts, every sound, offline"]
    Box["Outbox<br/>practices done offline"]
  end
  subgraph Render
    API["Spring Boot 4 · Java 25<br/>accounts, children, practices,<br/>mastery and plan"]
  end
  DB[("PostgreSQL<br/>Neon")]
  TTS["ElevenLabs<br/>(build time only)"]
  UI -- "REST + bearer token" --> API
  Box -. "sent when online" .-> API
  API -- "JPA · Flyway" --> DB
  TTS -. "npm run audio" .-> SW
```

- **One list of worlds** ([`worlds/registry.tsx`](frontend/src/worlds/registry.tsx)): each world's names, group,
  levels, how it's chosen and how it's played. A new world is one entry.
- **Offline first.** Everything works without an account and without internet; signing in adds the server.
  Practices and level changes done offline wait in an outbox and are sent, in order and never twice, when the server
  answers. A signed-in child's levels, hidden worlds and album come from the server, so they're the same on every device.
- **Sounds** are made once at build time (`npm run audio`, ElevenLabs), preloaded into Web Audio so the first
  syllable isn't clipped, and fall back to the browser's Hebrew voice. Words the voice reads wrong with niqqud
  (a patah ganuv, a shva read as a vowel) are given to it in plain spelling, while the child sees them pointed.

## Privacy and security

For parents, in Hebrew: [the privacy page](https://korim-beyachad.onrender.com/privacy.html) (what's kept, where, and how to delete it).

- **A child is a nickname** and a chosen friend: no name, age, photo or voice. Nothing is recorded; in "read
  aloud" the parent is the judge, not a microphone.
- **Passwords:** BCrypt. A wrong password and an unknown email take the same time and get the same 401.
- **Sessions:** a random 32-byte token; only its SHA-256 is stored, so a copy of the database is no way in.
  Tokens last 90 days and expired ones are cleared daily.
- **Limits per address:** 10 failed sign-ins in 15 minutes, 5 sign-ups an hour, 200 practices an hour.
- **Isolation:** another parent's child is a 404, the same as one that doesn't exist.
- **Deleting an account** deletes everything under it (`ON DELETE CASCADE`).

## Tests

- **Frontend (Vitest, 110 tests):** the session builders, mastery-weighted sharing, levels, the tracing checker
  (colouring in or a reversed shape doesn't pass), that every word is pointed and that its plain spelling lines up
  letter by letter, the outbox.
- **Backend (JUnit 5 + Testcontainers, 35 tests):** the whole API against a real PostgreSQL, the mastery
  calculation, the rate limiter.
- **Browser (Playwright, 8 tests):** the built app in Chromium on a tablet-sized screen, used as a child and a parent
  would: pick a friend, play a world to its sticker (it stays in the album after a reload), move up a level, get help
  syllable by syllable, open the parent area only by holding, keep working offline after the first visit, and show a signed-in child's levels and album from the server.
- **CI:** GitHub Actions runs all three on every push.

## Run it

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173 (calls to /api go to the server on :8080)
npm test
npm run e2e      # browser tests (the first time: npx playwright install chromium)
```

```bash
cd backend
./gradlew test   # Docker must be running (Testcontainers)
```

To run the server locally with a temporary database in Docker, run `TestReadTogetherApplication` from IntelliJ.

## API

Every request but signing up and in carries `Authorization: Bearer <token>`.

| | |
|---|---|
| `POST /api/parents` `{email, password}` | sign up: `201 {token}`; 409 if the email has an account |
| `POST /api/sessions` `{email, password}` | sign in: `{token}`; the same 401 for a wrong password and an unknown email |
| `DELETE /api/sessions` | sign out |
| `GET /api/me` · `DELETE /api/me` | the account; deleting it deletes everything under it |
| `GET` · `POST /api/children` `{nickname, theme}` · `DELETE /api/children/{id}` | the parent's own children (at most 6) |
| `POST /api/children/{id}/practices` `{world, answers: [{itemId, skill, tries}], theme}` | keeps a practice, and the friend it was played with (for the album) |
| `GET /api/children/{id}/summary?days=7` | practices per world, each skill's counts, what's still hard |
| `GET /api/children/{id}/plan?world=twins` | each skill's mastery and weight, for the next practice |
| `GET /api/children/{id}/progress` | each world's level, the hidden worlds, and the album (a sticker per practice, oldest first) |
| `PUT /api/children/{id}/levels/{world}` `{level}` | the level after a practice, or set by the parent |
| `PUT /api/children/{id}/hidden` `{worlds}` | the worlds the parent hid from the child's home screen |

## Stack

**Frontend:** React 19, TypeScript, Vite, Vitest, Web Audio, Canvas (tracing), vite-plugin-pwa, self-hosted
Noto Sans Hebrew and Fredoka. **Backend:** Java 25, Spring Boot 4, Spring Data JPA, Flyway, PostgreSQL,
Testcontainers, Docker. **Hosting:** Render (static site + Docker web service) and Neon, all on free tiers.
