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
