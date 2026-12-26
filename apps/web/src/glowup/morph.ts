/**
 * Puts new markup into the look's layer. Where only colors and places changed,
 * the shapes that are there stay and take the new values, so a color fades
 * over and the entrance of a piece plays once.
 */
export function morph(layer: SVGSVGElement, markup: string): void {
  const next = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  next.innerHTML = markup;
  const [old, fresh] = [[...layer.querySelectorAll('*')], [...next.querySelectorAll('*')]];
  const isSameShape = old.length === fresh.length && old.every((element, index) => element.tagName === fresh[index]?.tagName);
  if (isSameShape) old.forEach((element, index) => takeAttributes(element, fresh[index]!));
  else layer.replaceChildren(...next.childNodes);
}

function takeAttributes(element: Element, from: Element): void {
  for (const { name } of [...element.attributes]) if (!from.hasAttribute(name)) element.removeAttribute(name);
  for (const { name, value } of [...from.attributes]) if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  if (!from.childElementCount && element.textContent !== from.textContent) element.textContent = from.textContent;
}
