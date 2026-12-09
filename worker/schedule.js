/* ==========================================================================
   THE MESSAGE LIST READER — worker/schedule.js (notifications, 9 Dec 2026)
   Reads worker/notifications.txt, the one file where you write your
   notifications and say when each one goes out. This file only READS it.
   It never sends anything (worker/index.js does that).

   THE FORMAT, in short (the file itself has the full explanation):
     When:  2026-12-12 21:00      day and time, India time
     Title: Is EPF halal?         the bold line
     Text:  The answer, and what to do about it.
     Open:  /instruments/epf/     the page it opens (starts with /)
   One message is one block of these lines. A blank line ends the block.
   A line that starts with # is a note to yourself and is ignored.

   One typo never stops the others: a block that is not right is left out
   and listed under "problems". (scripts/check_site.py says the same
   things as an ERROR before the site goes live, so you see them first.)
   Not published on the site (worker/ is in .assetsignore).
   ========================================================================== */

// The limits. A phone shows about 40 letters of the title and 4 short lines
// of text, and cuts the rest, so these keep the whole message visible.
// (scripts/check_site.py has the same numbers: change both together.)
export const MAX_TITLE = 50;
export const MAX_TEXT = 120;

// India is 5 hours 30 minutes ahead of UTC, all year (no summer time).
const INDIA_MINUTES = 330;

// Reads one "When:" value. Gives the moment as milliseconds (the way
// Date.now() counts), or null when it is not a real date and time.
export function readWhen(text) {
  const found = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(text || "");
  if (!found) return null;
  const [year, month, day, hour, minute] = found.slice(1).map(Number);
  const moment = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(moment);
  // Reject 2026-02-31 and 25:99: the date must come back the same.
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day ||
      check.getUTCHours() !== hour || check.getUTCMinutes() !== minute) return null;
  return moment - INDIA_MINUTES * 60 * 1000;
}

// Reads the whole file. Gives { messages, problems }.
//   messages: [{ id, when, title, body, url }] oldest first. "id" is the
//             When: line, which is how a message is told apart from another.
//   problems: plain sentences about blocks that were left out.
export function parseMessages(file) {
  const messages = [];
  const problems = [];
  const seen = new Set();

  String(file).replace(/\r\n?/g, "\n").split(/\n[ \t]*\n/).forEach(function (block) {
    const fields = {};
    let wrong = "";
    let anyField = false;

    block.split("\n").forEach(function (line) {
      const trimmed = line.trim();
      if (!trimmed || trimmed[0] === "#") return;
      const found = /^(When|Title|Text|Open)[ \t]*:[ \t]*(.*)$/i.exec(trimmed);
      if (!found) { wrong = wrong || 'This line is not understood: "' + trimmed.slice(0, 50) + '"'; return; }
      const name = found[1].toLowerCase();
      if (name in fields) wrong = wrong || 'Two "' + found[1] + ':" lines in one message';
      fields[name] = found[2].trim();
      anyField = true;
    });
    if (!anyField && !wrong) return;     // only notes to yourself, or empty

    const label = fields.when || "(no date)";
    const when = readWhen(fields.when);
    if (!wrong && when === null) wrong = 'The "When:" line must look like 2026-12-12 21:00 (a real day and time)';
    if (!wrong && !fields.title) wrong = 'No "Title:" line';
    if (!wrong && fields.title.length > MAX_TITLE) wrong = "The title is " + fields.title.length + " letters; the most is " + MAX_TITLE;
    if (!wrong && !fields.text) wrong = 'No "Text:" line';
    if (!wrong && fields.text.length > MAX_TEXT) wrong = "The text is " + fields.text.length + " letters; the most is " + MAX_TEXT;
    const open = fields.open || "/";
    if (!wrong && !/^\/(?!\/)\S*$/.test(open)) wrong = 'The "Open:" line must be a page of this site, starting with / (like /zakat/)';
    if (!wrong && seen.has(fields.when)) wrong = "Another message already goes out at " + fields.when;

    if (wrong) { problems.push(label + ": " + wrong); return; }
    seen.add(fields.when);
    messages.push({ id: fields.when, when: when, title: fields.title, body: fields.text, url: open });
  });

  messages.sort(function (a, b) { return a.when - b.when; });
  return { messages: messages, problems: problems };
}
