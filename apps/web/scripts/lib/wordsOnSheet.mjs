/**
 * Every word of a sheet, for scripts/glow-up-pptx-words.mjs: where it stands, in
 * poster units, and what its letters look like. A word that a tag cuts in two
 * ("H<sub>2</sub>O") is one word. Runs in the page.
 *
 * The words come in the order of the PowerPoint file: block after block, and in
 * a figure its own words, then its caption, then its note. A list item starts
 * with the mark that the browser puts there; a mark has no place of its own.
 */
export function wordsOnSheet() {
  // Also Postr's own line at the end of the references, which a paid file leaves out.
  const NOT_IN_THE_FILE = '[data-postr-editor-ui], [data-postr-look-editing], [data-postr-selection-ui], [data-postr-overlay], [data-postr-resize-handle], [data-postr-ack-reference], svg';
  const sheet = document.querySelector('#poster-canvas');
  const posterFont = getComputedStyle(sheet.querySelector('[data-block-type="title"] [contenteditable]')).fontFamily;
  const shown = sheet.getBoundingClientRect();
  const units = parseFloat(getComputedStyle(sheet).width) / shown.width;

  const walker = (root, what, accepts) => document.createTreeWalker(root, what, { acceptNode: accepts });
  const partsOf = (color) => color.match(/[\d.]+/g).map(Number);
  const hexOf = (color) => {
    const [red, green, blue, alpha = 1] = partsOf(color);
    return alpha === 0 ? null : [red, green, blue].map((part) => Math.round(part).toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  /** What shows behind the letters of an element: the paper, and every color of its block that lies on it. */
  const behind = (element, block) => {
    const layers = [];
    for (let each = element; each !== block.parentElement; each = each.parentElement) layers.unshift(partsOf(getComputedStyle(each).backgroundColor));
    const paper = partsOf(getComputedStyle(sheet).backgroundColor).slice(0, 3);
    return hexOf(`rgb(${layers.reduce((below, [red, green, blue, alpha = 1]) => [red, green, blue].map((part, i) => below[i] + (part - below[i]) * alpha), paper).join(', ')})`);
  };
  const styleOf = (element, block) => {
    const { color, fontWeight, fontStyle, fontSize, fontFamily } = getComputedStyle(element);
    const style = {
      color: block.dataset.postrOob || element.closest('mark') ? null : hexOf(color), opacity: partsOf(color)[3] ?? 1,
      isBold: Number(fontWeight) >= 600, isSlanted: fontStyle === 'italic', isUnderlined: false, isStruck: false,
      behind: block.dataset.postrOob ? null : behind(element, block),
      size: parseFloat(fontSize), hasOwnFont: fontFamily !== posterFont,
    };
    for (let each = element; each !== block; each = each.parentElement) {
      const { opacity, textDecorationLine } = getComputedStyle(each);
      style.opacity *= Number(opacity);
      style.isUnderlined ||= textDecorationLine.includes('underline');
      style.isStruck ||= textDecorationLine.includes('line-through');
    }
    return style;
  };

  const turnOf = (block) => (((Math.round(Number(/rotate\((-?[\d.]+)deg/.exec(block.style.transform)?.[1] ?? 0)) % 360) + 360) % 360);
  const holderOf = (element) => (getComputedStyle(element).display === 'inline' ? holderOf(element.parentElement) : element);
  /** How wide a line can be in the element that breaks it. */
  const roomIn = (element) => {
    const { width, paddingLeft, paddingRight, borderLeftWidth, borderRightWidth } = getComputedStyle(element);
    return [paddingLeft, paddingRight, borderLeftWidth, borderRightWidth].reduce((room, side) => room - parseFloat(side), parseFloat(width));
  };

  /** The mark that the browser draws beside a list item, and the one that LibreOffice draws: always the first number, where a list begins later than at 1. */
  const markOf = (item) => {
    const list = item.parentElement;
    const before = [...list.children].slice(0, [...list.children].indexOf(item)).filter(({ tagName }) => tagName === 'LI').length;
    const text = { disc: '•', circle: '◦', square: '▪' }[getComputedStyle(item).listStyleType] ?? `${list.start + before}.`;
    return { text, drawn: list.start > 1 ? `${list.start}.` : text };
  };

  /** The words of a block, each as the pieces of text it is made of. */
  function piecesIn(block) {
    const words = { body: [], caption: [], note: [] };
    const open = {};
    let holder = null;
    const nodes = walker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, (node) =>
      (node.nodeType === 1 && node.matches(NOT_IN_THE_FILE) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    while (nodes.nextNode()) {
      const node = nodes.currentNode;
      const element = node.nodeType === 1 ? node : node.parentElement;
      const part = element.closest('[data-postr-caption]') ? 'caption' : element.closest('[data-postr-note]') ? 'note' : 'body';
      if (node.nodeType === 1) {
        if (node.tagName === 'BR') open[part] = null;
        if (node.tagName !== 'LI') continue;
        words[part].push({ mark: markOf(node), pieces: [] });
        open[part] = null;
        continue;
      }
      if (holderOf(element) !== holder) open[part] = null;
      holder = holderOf(element);
      for (const found of node.data.matchAll(/\s+|\S+/g)) {
        if (/\s/.test(found[0])) { open[part] = null; continue; }
        if (!open[part]) words[part].push((open[part] = { pieces: [] }));
        open[part].pieces.push({ node, from: found.index, to: found.index + found[0].length, text: found[0] });
      }
    }
    return words;
  }

  /** The place of a word: across, from its first letter to its last on the same line, and up and down that of its largest letters. */
  function placeOf(pieces, turn) {
    const boxes = pieces.map(({ node, from, to }) => {
      const range = document.createRange();
      range.setStart(node, from);
      range.setEnd(node, to);
      return range.getClientRects()[0];
    }).filter((box) => box?.width);
    if (!boxes.length) return null;
    const isLying = turn % 180 === 0;
    const largest = boxes.reduce((a, b) => ((isLying ? b.height > a.height : b.width > a.width) ? b : a));
    const across = (from, to) => [Math.min(...boxes.map((box) => box[from])), Math.max(...boxes.map((box) => box[to]))];
    const [left, right] = isLying ? across('left', 'right') : [largest.left, largest.right];
    const [top, bottom] = isLying ? [largest.top, largest.bottom] : across('top', 'bottom');
    return { x: (left - shown.left) * units, y: (top - shown.top) * units, w: (right - left) * units, h: (bottom - top) * units };
  }

  const words = [];
  for (const block of sheet.querySelectorAll(':scope > [data-block-id]')) {
    const turn = turnOf(block);
    if (turn % 90) continue;
    const { blockType, blockId } = block.dataset;
    // A frame that nobody put a picture, a caption or a note in is not in the file, and neither is its "Figure 1."
    if (blockType === 'image' && !block.querySelector('img, [data-postr-note], [data-postr-caption] span')) continue;
    for (const [part, found] of Object.entries(piecesIn(block))) {
      for (const { mark, pieces } of found) {
        const name = `${blockType} ${blockId} ${part}`;
        if (mark) { words.push({ ...mark, part: name, turn, isMark: true, styles: [] }); continue; }
        const place = placeOf(pieces, turn);
        if (!place) continue;
        const holder = pieces[0].node.parentElement;
        // In the file, a centered heading has its number beside its words and every line in the middle; the sheet keeps the number at the edge.
        const isCentered = blockType === 'heading' && getComputedStyle(block.querySelector('[contenteditable]') ?? holder).textAlign === 'center';
        words.push({ text: pieces.map(({ text }) => text).join(''), part: name, turn, isCentered, ...place, room: roomIn(holderOf(holder)), styles: pieces.map(({ node, text }) => ({ letters: text.length, ...styleOf(node.parentElement, block) })) });
      }
    }
  }
  return words;
}
