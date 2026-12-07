// Short sentences the helper says: instructions and encouragement.
// file: the audio file's name (public/audio/<file>.mp3); text: with niqqud, so the voice says it right.

export const LINES = {
  pick: { file: 'line-pick', text: 'לִחְצוּ עַל מָה שֶׁשְּׁמַעְתֶּם' },
  again: { file: 'line-again', text: 'בּוֹאוּ נִשְׁמַע שׁוּב' },
  yes: { file: 'line-yes', text: 'נָכוֹן! כֹּל הַכָּבוֹד' },
  done: { file: 'line-done', text: 'סִיַּמְתֶּם! קִבַּלְתֶּם מַדְבֵּקָה' },
  missing: { file: 'line-missing', text: 'אֵיזוֹ אוֹת חֲסֵרָה?' },
  inOrder: { file: 'line-in-order', text: 'לִחְצוּ עַל הַחֲלָקִים, אֶחָד אַחֲרֵי הַשֵּׁנִי' },
  whichPicture: { file: 'line-which-picture', text: 'מָה שָׁמַעְנוּ? בַּחֲרוּ תְּמוּנָה' },
  readAloud: { file: 'line-read-aloud', text: 'קִרְאוּ אֶת הַמִּלָּה בְּקוֹל' },
  slowly: { file: 'line-slowly', text: 'בּוֹאוּ נִקְרָא לְאַט' },
  story: { file: 'line-story', text: 'בּוֹאוּ נִקְרָא סִפּוּר' },
  trace: { file: 'line-trace', text: 'עִקְבוּ אַחֲרֵי הָאוֹת בָּאֶצְבַּע' },
  tryAgain: { file: 'line-try-again', text: 'בּוֹאוּ נְנַסֶּה שׁוּב' },
  spell: { file: 'line-spell', text: 'אֵיזוֹ אוֹת כּוֹתְבִים כָּאן?' },
  order: { file: 'line-order', text: 'סַדְּרוּ אֶת הַסִּפּוּר' },
  tell: { file: 'line-tell', text: 'עַכְשָׁו סַפְּרוּ אֶת הַסִּפּוּר' },
  title: { file: 'line-title', text: 'אֵיזוֹ כּוֹתֶרֶת מַתְאִימָה?' },
  match: { file: 'line-match', text: 'חַבְּרוּ בְּקַו אֶת מָה שֶׁהוֹלֵךְ יַחַד' },
} as const
