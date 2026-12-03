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

## What's here so far (week 1, step 1)

- **Listen and pick:** hear a syllable, tap its card out of three. The cards always include the same letter
  with the other vowel, so the child has to listen to the vowel, not only the letter.
- Ten syllables: מ, ל, בּ, שׁ, ר with kamatz and hiriq.
- The owl, the helper of the animals world.

The sounds: recorded files go in `frontend/public/audio/<id>.mp3`. Until they're recorded, the browser's own
Hebrew voice stands in (when the browser has one).

## Where the exercises come from

The worlds follow the Israeli Ministry of Education's documents on teaching reading in grade 1 and on
analysing reading errors: vowels, look-alike letters, blending syllables into words, and reading aloud.
