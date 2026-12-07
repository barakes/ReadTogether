import type { Story } from './stories'

// "Read aloud", level 3: short sentences of two or three words, each with a picture.
// Kept as a story (that no one is shown as a story) so its sentences and words are recorded and played
// the same way: public/audio/t-read-<n>.mp3 for a sentence, x-<hash>.mp3 for each word.

export const READ_SENTENCES: Story = {
  id: 'read',
  title: 'קוֹרְאִים מִשְׁפָּט',
  sentences: [
    { text: 'הַכֶּלֶב רָץ.', picture: '🐕' },
    { text: 'הַחָתוּל יָשֵׁן.', picture: '🐱' },
    { text: 'הַדָּג שׂוֹחֶה.', picture: '🐟' },
    { text: 'הַצִּפּוֹר עָפָה.', picture: '🐦' },
    { text: 'הַפִּיל גָּדוֹל.', picture: '🐘' },
    { text: 'הַגְּלִידָה קָרָה.', picture: '🍦' },
    { text: 'הַשֶּׁמֶשׁ חַמָּה.', picture: '☀️' },
    { text: 'הַתִּינוֹק צוֹחֵק.', picture: '👶' },
    { text: 'הַיַּלְדָּה קוֹפֶצֶת.', picture: '🤸' },
    { text: 'אַבָּא קוֹרֵא סֵפֶר.', picture: '📖' },
    { text: 'אִמָּא אוֹפָה עוּגָה.', picture: '🎂' },
    { text: 'הַיֶּלֶד בּוֹנֶה מִגְדָּל.', picture: '🧱' },
  ],
}
