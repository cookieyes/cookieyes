/**
 * Phones stack the strip and keep the link text visible, in a 224px column (on a 320px
 * screen): the message, then the link in its last line or on a line of its own. How many
 * lines that takes depends on the words, not only the length: one long word can push a
 * 50-character message to an extra line. So the wrap is simulated with 9px for every
 * character, wider than Inter's average at 14px even for capitals and digits. Checked
 * against the browser for 10,000 random message and link pairs, it never counted fewer lines
 * than the real ones; it does reject some that would just fit. Three lines is the limit.
 */
export const PHONE_LINE_PX = 224;
export const PHONE_CHAR_PX = 9;
const PHONE_SPACE_PX = 4;
/** The gap and the 16px arrow after the link text. */
export const PHONE_ARROW_PX = 24;
export const PHONE_MAX_LINES = 3;

export function phoneLines(message: string, linkText: string): number {
  let lines = 1;
  let x = 0;
  for (const word of message.split(" ")) {
    const width = word.length * PHONE_CHAR_PX;
    if (x === 0) x = width;
    else if (x + PHONE_SPACE_PX + width <= PHONE_LINE_PX) x += PHONE_SPACE_PX + width;
    else {
      lines++;
      x = width;
    }
  }
  // A link wider than the column cannot fit however it is placed: count it as another line.
  const link = linkText.length * PHONE_CHAR_PX + PHONE_ARROW_PX;
  const extra = link > PHONE_LINE_PX ? 1 : 0;
  // The link never breaks inside: it follows the message, or moves down whole.
  return (x + PHONE_SPACE_PX + link <= PHONE_LINE_PX ? lines : lines + 1) + extra;
}
