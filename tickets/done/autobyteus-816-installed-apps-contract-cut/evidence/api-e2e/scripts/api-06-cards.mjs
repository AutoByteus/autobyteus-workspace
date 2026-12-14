// Assertions for the approved SR-009a card checklist. Read the DOM, not the stores.
import assert from 'node:assert/strict';

export const older = 'Made for an older AutoByteus.';
export const damaged = 'Its files are damaged.';
const prefix = 'application-unavailable-';
const compact = s => s.replace(/\s+/g, '');

export function cards(page, screen) {
  const refused = name => page.getByTestId(prefix + 'card').filter({ has: page.getByRole('heading', { name, exact: true }) });
  async function check(name, subtitle, action, words, shot) {
    // A prior navigation can leave the pointer over the new action. Inspect its actual resting state.
    await page.mouse.move(2, 2);
    const card = refused(name);
    await card.waitFor();
    await page.locator([
      'application-available-card', 'applications-listing-offline', 'applications-listing-unverified',
      'applications-all-installed', 'applications-listing-empty', 'applications-listing-error', 'applications-owner-note',
    ].map(id => '[data-testid="' + id + '"]').join(',')).first().waitFor();
    const owner = subtitle !== null;
    const label = card.getByTestId(prefix + 'version');
    if (owner) assert.equal(await label.innerText(), subtitle);
    else assert.equal(await label.count(), 0);
    const footer = card.locator('.border-t button');
    assert.equal(await footer.count(), action ? 1 : 0);
    if (action) {
      assert.equal(compact(await footer.innerText()), compact(action));
      assert(await footer.isEnabled());
      await footer.evaluate(async el => {
        getComputedStyle(el).backgroundColor;
        await Promise.all(el.getAnimations().map(anim => anim.finished));
      });
      const style = await footer.evaluate(el => {
        const s = getComputedStyle(el);
        return [s.backgroundColor, s.color, s.borderTopColor, s.opacity];
      });
      assert.deepEqual(style, ['rgb(255, 255, 255)', 'rgb(29, 78, 216)', 'rgb(191, 219, 254)', '1']);
    }
    assert.equal(await card.locator('img, details, button:disabled').count(), 0);
    assert.equal(await card.getByRole('button', { name: 'Open', exact: true }).count(), 0);
    assert.equal(await card.getByTestId('application-card-menu-button').count(), owner ? 1 : 0);
    assert.equal(await card.locator('p').count(), owner ? 1 : 0);
    const why = card.getByTestId(prefix + 'why');
    await why.hover();
    const tip = page.getByTestId(prefix + 'why-popover');
    await tip.waitFor();
    await why.click();
    await page.mouse.move(2, 2);
    const message = await tip.locator('p:not([lang])').allInnerTexts();
    assert.deepEqual(message, words);
    const detail = tip.getByTestId(prefix + 'why-detail');
    assert.equal(await detail.count(), owner ? 1 : 0);
    if (owner) assert((await detail.innerText()).trim().length > 0);
    if (shot) await screen(shot);
    await page.keyboard.press('Escape');
    await tip.waitFor({ state: 'hidden' });
    console.log('Refused', JSON.stringify({ name, subtitle, action, message, detailPresent: owner }));
  }
  async function contrast(card) {
    const dots = card.getByTestId('application-card-menu-button');
    const style = await dots.evaluate(el => {
      const lum = rgb => {
        const [r,g,b] = rgb.match(/\d+/g).map(c => Number(c)/255).map(v => v<=0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4);
        return 0.2126*r + 0.7152*g + 0.0722*b;
      };
      let base = el;
      while (getComputedStyle(base).backgroundColor === 'rgba(0, 0, 0, 0)') base = base.parentElement;
      const background = getComputedStyle(base).backgroundColor, ink = getComputedStyle(el).color;
      return { ink, background, ratio: (lum(background)+0.05)/(lum(ink)+0.05) };
    });
    console.log('Menu dots at rest', JSON.stringify(style));
    assert(style.ratio >= 3);
    return dots;
  }
  async function visual(name) {
    const card = refused(name);
    const style = await card.evaluate(el => ({
      surface: getComputedStyle(el).backgroundColor, opacity: getComputedStyle(el).opacity,
      name: getComputedStyle(el.querySelector('h3')).color,
      tile: getComputedStyle(el.querySelector('.h-14')).backgroundColor,
    }));
    console.log('Computed styles', JSON.stringify(style));
    assert.deepEqual(style, {surface:'rgb(241, 245, 249)', opacity:'1', name:'rgb(71, 85, 105)', tile:'rgb(226, 232, 240)'});
    const dots = await contrast(card);
    await dots.hover();
    await page.waitForFunction(el => getComputedStyle(el).backgroundColor === 'rgb(226, 232, 240)', await dots.elementHandle());
    await screen('API-06-hover');
    await dots.click();
    const menu = page.getByTestId('application-card-menu');
    await menu.waitFor();
    assert.equal(await menu.getByRole('menuitem').count(), 1);
    await menu.getByTestId('application-card-remove').waitFor();
    await page.keyboard.press('Escape');
    await menu.waitFor({state:'hidden'});
    console.log('Refused hover slate-200; only Remove');
  }
  async function update(name, version) {
    const button = refused(name).getByTestId(prefix + 'update');
    assert.equal(await button.getAttribute('aria-label'), 'Update to ' + version);
    await button.click();
    const normal = page.getByTestId('application-card').filter({ hasText: name });
    await normal.waitFor();
    await refused(name).waitFor({ state:'detached' });
    await page.mouse.move(2, 2);
    await contrast(normal);
    console.log('One click restored', name, version);
    await screen('API-06-after-' + version);
  }
  return { refused, check, visual, update };
}
