// Minimal markup for long study texts (consent): keeps the wording verbatim
// in texts.de.js and only turns line prefixes into structure. Pure.
//   "## x"  -> h2      "### x" -> h3
//   "- x"   -> item of an unordered list
//   "1. x"  -> item of an ordered list (first number kept as start)
//   other non-empty lines -> paragraph; blank lines end a list

/** @returns {Array<{type: 'h2'|'h3'|'p', text: string} | {type: 'ul'|'ol', items: string[], start?: number}>} */
export function parseMarkup(text) {
  const blocks = [];
  let list = null;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trimEnd();
    let m;
    if (line.trim() === '') {
      list = null;
    } else if ((m = /^(#{2,3}) (.+)$/.exec(line))) {
      list = null;
      blocks.push({ type: m[1].length === 2 ? 'h2' : 'h3', text: m[2] });
    } else if ((m = /^- (.+)$/.exec(line))) {
      if (!list || list.type !== 'ul') {
        list = { type: 'ul', items: [] };
        blocks.push(list);
      }
      list.items.push(m[1]);
    } else if ((m = /^(\d+)\. (.+)$/.exec(line))) {
      if (!list || list.type !== 'ol') {
        list = { type: 'ol', items: [], start: Number(m[1]) };
        blocks.push(list);
      }
      list.items.push(m[2]);
    } else {
      list = null;
      blocks.push({ type: 'p', text: line });
    }
  }
  return blocks;
}
