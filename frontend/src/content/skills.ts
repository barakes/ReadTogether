// The skills the exercises practise: how each is shown to a parent, and a tip for practising it at home.

export interface Skill {
  id: string
  /** For the parent. */
  label: string
  /** Something to do together, away from the screen. */
  tip: string
}

export const SKILLS: Skill[] = [
  { id: 'vowel:kamatz', label: 'קמץ (אָ)', tip: 'אמרו יחד זוגות כמו מָה–מִי ובָּה–בִּי, והגזימו בפה: פה פתוח לרווחה בקמץ, חיוך רחב בחיריק.' },
  { id: 'vowel:hiriq', label: 'חיריק (אִי)', tip: 'אמרו יחד זוגות כמו מָה–מִי ובָּה–בִּי, והגזימו בפה: חיוך רחב בחיריק, פה פתוח בקמץ.' },
  { id: 'pair:dalet-resh', label: 'ד / ר', tip: 'ד היא פינה חדה עם בליטה קטנה למעלה, ר מעוגלת. ציירו אותן יחד באוויר, ושחקו "מה שומעים בהתחלה" עם דג ורגל.' },
  { id: 'pair:he-het', label: 'ה / ח', tip: 'בה יש רווח למעלה בצד שמאל, ח סגורה. חפשו יחד ה ו־ח בשלטים בדרך.' },
  { id: 'pair:vav-nun', label: 'ו / ן', tip: 'ן מופיעה רק בסוף מילה, ויורדת מתחת לשורה. בקשו ממנו למצוא ן בסוף מילים בספר שאתם קוראים.' },
  { id: 'pair:bet-kaf', label: 'ב / כ', tip: 'לב יש "זנב" קטן שבולט בפינה התחתונה, כ מעוגלת. השוו יחד את בית ו־כלב.' },
  { id: 'blend:2', label: 'חיבור שתי הברות', tip: 'קראו מילה לאט, הברה אחר הברה, ואז שוב מהר יותר, כמו רכבת שמאיצה: דּוּ... בִּי... דּוּבִּי!' },
  { id: 'blend:3', label: 'חיבור שלוש הברות', tip: 'מחאו כף על כל הברה (בָּ–נָ–נָה), ואז אמרו את המילה כולה בלי עצירות.' },
]

export const skill = (id: string) => SKILLS.find((s) => s.id === id)
