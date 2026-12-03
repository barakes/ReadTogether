# קוראים ביחד (ReadTogether)

Reading practice for children up to 3rd grade who find reading in Hebrew hard, with a parent sitting beside them.
Short, calm practices (no timer, no "wrong!", no comparing), that adapt to what each child finds hard.

**Not a diagnosis and not a treatment.** It's practice alongside the child's teacher; if reading stays hard,
talk to a professional.

## Running it

```bash
cd frontend
npm install
npm run dev     # http://localhost:5173
npm test
```

The server (`backend`, Java 25 and Spring Boot 4): `./gradlew test` runs its tests against a real, temporary
PostgreSQL in Docker (Testcontainers), so Docker has to be running.

## The server (week 3)

Parents have accounts; children are only a nickname under a parent; practices and their answers under a child.

| | |
|---|---|
| `POST /api/parents` `{email, password}` | sign up (and signed in): `201 {token}`; 409 if the email has an account |
| `POST /api/sessions` `{email, password}` | sign in: `{token}`; 401 when wrong (the same 401 for a wrong password and an unknown email) |
| `DELETE /api/sessions` | sign out |
| `GET /api/me` · `DELETE /api/me` | the account; deleting it deletes everything under it |
| `GET /api/children` · `POST /api/children` `{nickname, theme}` · `DELETE /api/children/{id}` | the parent's own children only (404 for anyone else's) |
| `POST /api/children/{id}/practices` `{world, answers: [{itemId, skill, tries}]}` | keeps a practice |
| `GET /api/children/{id}/summary?days=7` | practices per world, each skill's counts, and what's still hard |

Every request but signing up and in carries `Authorization: Bearer <token>`.

- **Passwords:** BCrypt. A wrong password and an email with no account take the same time and get the same answer,
  so the answer doesn't tell which emails have an account.
- **Sign-ins:** a random 32-byte token; the server keeps only its SHA-256, so a copy of the database is no way in.
  Tokens last 90 days, and expired ones are cleared daily.
- **Limits per address:** 10 failed sign-ins in 15 minutes, 5 sign-ups an hour.
- **Deleting:** the database deletes everything under a parent or a child (`ON DELETE CASCADE`).
- **Privacy:** a child is a nickname and a chosen world. No name, no age, no voice.

## What's here so far (weeks 1–2)

- **Listen and pick:** hear a syllable, tap its card out of three. The cards always include the same letter
  with the other vowel, so the child has to listen to the vowel, not only the letter.
  Ten syllables: מ, ל, בּ, שׁ, ר with kamatz and hiriq.
- **Twins:** a picture and its word with one letter missing; pick it out of two letters that look alike
  (ד/ר, ה/ח, ו/ן, ב/כ). Eight words a practice: from each pair, one word with each of its letters.
- **Blend:** a word in syllable cards (בָּ · נָ · נָה); tap them in order and hear each one, then they slide
  together into the word and it's heard whole; then pick its picture out of three. A card tapped out of turn
  isn't a mistake: the card whose turn it is pulses and says itself. Twelve words without shva.
- **Three friends to choose from** the first time: יַנְשׁוּפִי the owl (animals), כַּדּוּרִי the ball (sport) and
  רוֹבּוֹטִי the robot (space), each with its colours and stickers. The exercises are the same in every world;
  only the wrapping changes. The choice is kept on the device and can be changed from the home screen.
- **The parent area**, behind a button that opens only when held for two seconds (so a young child won't get in
  by accident): this week's practices, each skill with how often it was right the first time, what's still hard
  with a tip for practising it together, the size of the letters, and a reminder that this is practice,
  not a diagnosis. Kept on the device for now; the server comes in week 3.

The sounds: `npm run audio` makes every missing file in `frontend/public/audio/` with ElevenLabs
(set `ELEVENLABS_API_KEY` in the terminal first; it's never kept in a file). A file that isn't there yet is said
by the browser's own Hebrew voice instead. Sounds are loaded in advance and start a moment after they're asked
for, so the start of a short syllable isn't cut off.

Pictures are emoji, for now.

## Where the exercises come from

The worlds follow the Israeli Ministry of Education's documents on teaching reading in grade 1 and on
analysing reading errors: vowels, look-alike letters, blending syllables into words, and reading aloud.
