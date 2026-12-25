/** The Glow up tab of the editor (docs/features/2026-12-24-glow-up.md), used as a person uses it. */

export const PANEL = '#postr-glow-up-panel';
/** The rail's button: found by its words, as the other tabs are. */
export const tabOf = (page) => page.locator('[data-postr-tab]', { hasText: /^glow up$/ });

export async function openGlowUp(page) {
  await tabOf(page).click();
  await page.locator(PANEL).waitFor();
}

/** Opens the tab and gives a plain poster its first look, until that is drawn. */
export async function glowUp(page) {
  await openGlowUp(page);
  await page.locator(PANEL).getByRole('button', { name: 'Glow up my poster' }).click();
  await page.waitForSelector('#poster-canvas [data-postr-look] [data-piece]', { state: 'attached', timeout: 60_000 });
}
