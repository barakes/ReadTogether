// Short sentences the helper says: instructions and encouragement.
// file: the audio file's name (public/audio/<file>.mp3); text: with niqqud, so the voice says it right.

export const LINES = {
  pick: { file: 'line-pick', text: 'לִחְצוּ עַל מָה שֶׁשְּׁמַעְתֶּם' },
  again: { file: 'line-again', text: 'בּוֹאוּ נִשְׁמַע שׁוּב' },
  yes: { file: 'line-yes', text: 'נָכוֹן! כׇּל הַכָּבוֹד' },
  done: { file: 'line-done', text: 'סִיַּמְתֶּם! קִבַּלְתֶּם מַדְבֵּקָה' },
  missing: { file: 'line-missing', text: 'אֵיזוֹ אוֹת חֲסֵרָה?' },
} as const
