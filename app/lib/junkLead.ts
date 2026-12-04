/**
 * Keyboard-mash detector for website forms (Z, 4 Dec 2026: "wdwdwd" twice and
 * "daved" reached the dashboard from the hero phone box and the AI caller
 * rang a US and an Israeli number for them).
 *
 * Deliberately narrow: it only catches text no real name or business has -
 * a short alphabet repeated ("wdwdwd", "asdasd", "aaaa"), a run of one key,
 * or a long string with no vowel. Real short names ("Om", "Raju", "Jo") pass.
 */
export function looksLikeJunkText(raw: string | null | undefined): boolean {
  const s = String(raw ?? '').trim().toLowerCase()
  if (!s) return false
  const letters = s.replace(/[^a-z]/g, '')
  if (letters.length < 4) return false
  // "wdwdwd", "asdasd": a 1-3 letter block repeated to fill 6+ letters. Four
  // letters ("Lulu", "Tata", "Coco") are real names, so they pass.
  if (letters.length >= 6 && /^([a-z]{1,3})\1+[a-z]{0,2}$/.test(letters)) return true
  // "aaaa", "xxxxx": one key held down.
  if (/(.)\1{3,}/.test(letters)) return true
  // Six+ letters and not one vowel (y counts): "qwrtpsdf".
  if (letters.length >= 6 && !/[aeiouy]/.test(letters)) return true
  // Few distinct letters in a long word: "dwdwwddw".
  if (letters.length >= 6 && new Set(letters).size <= 2) return true
  return false
}
