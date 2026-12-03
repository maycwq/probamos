// Local stage and independent phones over HTTP and WebSocket. Run with an installed Chrome.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { systemClock } from '../server/clock.ts';
import { BANCADA_CATALOG } from '../server/content/bancada.ts';
import { CARD_LINES } from '../server/content/card-lines.ts';
import { CARDS_CATALOG } from '../server/content/cards.ts';
import { EYES_CATALOG } from '../server/content/eyes.ts';
import { startServer } from '../server/http.ts';
import { Station } from '../server/station.ts';
import { lineParts, ramiroScene, VOICE } from '../src/i18n/ramiro.ts';
import { UI } from '../src/i18n/ui.ts';
import { CARDS_DEFAULT_COUNT, GAME_IDS, regularRoundCount } from '../src/shared/rules.ts';
import { DEFAULT_TIMINGS } from '../src/shared/timings.ts';

const root = await mkdtemp(join(tmpdir(), 'probamos-rehearsal-'));
let browser;
const errors = [];
const catalog = { eyes: EYES_CATALOG, bancada: BANCADA_CATALOG, cards: CARDS_CATALOG };
async function eventually(predicate, label) {
  const end = Date.now() + 12000;
  while (!await predicate()) {
    assert(Date.now() < end, label);
    await delay(40);
  }
}

// Fit every authored alternative into the actual bubble, with its real font, parents and width.
// The probe is synchronous and is removed before React or the browser paints another frame.
async function checkLines(page, lines, stage) {
  const bubble = page.locator('p[data-tail]').first();
  await bubble.waitFor({ state: 'attached' });
  const failure = await bubble.evaluate((original, { alternatives, stage }) => {
    const probe = original.cloneNode(true);
    original.replaceWith(probe);
    try {
      probe.style.animation = 'none';
      const words = probe.querySelector('[aria-hidden="true"]');
      const sample = words.querySelector('span');
      const wordClass = [...words.querySelectorAll('span')].find(el => !el.lang)?.className ?? sample.className;
      const accentClass = [...words.querySelectorAll('span')].find(el => el.lang)?.className ?? wordClass;
      for (const parts of alternatives) {
        words.replaceChildren();
        for (const part of parts) for (const token of part.text.split(/(\s+)/)) {
          if (!token.trim()) { words.append(token); continue; }
          const word = document.createElement('span');
          word.className = part.es ? accentClass : wordClass;
          if (part.es) { word.lang = 'es'; word.style.fontWeight = '900'; }
          word.style.animation = 'none';
          word.textContent = token;
          words.append(word);
        }
        const rect = probe.getBoundingClientRect();
        const outside = rect.left < -1 || rect.right > innerWidth + 1 || (stage && (rect.top < -1 || rect.bottom > innerHeight + 1));
        const textOutside = [...words.children].some(word => {
          const box = word.getBoundingClientRect();
          return box.left < rect.left - 1 || box.right > rect.right + 1 || box.bottom > rect.bottom + 1;
        });
        if (outside || textOutside) return { line: words.textContent, box: rect.toJSON(), outside, textOutside };
      }
      return null;
    } finally {
      probe.replaceWith(original);
    }
  }, { alternatives: [...new Set(lines)].map(lineParts), stage });
  assert.equal(failure, null, 'line extends past its surface: ' + JSON.stringify(failure));
}

const linesFor = (...cues) => Object.values(VOICE).flatMap(dict => cues.flatMap(cue => dict[cue]));

// A scenic column may sit in the middle of its panel. Its copy still reads from the left.
async function checkEditorialCopy(page) {
  const misaligned = await page.locator('h1, h2, h3, p, label, [data-layer="order ticket"] text').evaluateAll(elements =>
    elements.filter(element => {
      if (!element.getClientRects().length) return false;
      const style = getComputedStyle(element);
      return element instanceof SVGElement ? style.textAnchor !== 'start' : !['left', 'start'].includes(style.textAlign);
    }).map(element => element.textContent)
  );
  assert.deepEqual(misaligned, [], 'editorial copy must read from a shared leading edge');
}

async function rehearse(game, lang, secondLang) {
  const allCards = game === 'cards' && process.argv.includes('--all-cards');
  const cardsCount = allCards ? CARDS_CATALOG.length : CARDS_DEFAULT_COUNT;
  let previous = new Set();
  const station = new Station({
    catalog: game ? catalog : { eyes: [], bancada: [], cards: [] }, cardsCount, stationKey: 'rehearsal', lang,
    allowedContent: new Set(['approved']),
    clock: { ...systemClock, setTimeout: (fn, ms) => setTimeout(fn, ms).unref() },
    timings: { ...DEFAULT_TIMINGS, introHold: 900, leadIn: 350, eyesObserve: 450, eyesChange: 200,
      eyesAnswer: 6500, cardsGuess: 15000, bancadaAssemble: 14000, cardsFlip: 450, revealHold: 3200, resultHold: 2000, nextRoundDelay: 950 },
  });
  station.openSession();
  const server = startServer(station, { port: 0, host: '127.0.0.1', staticRoot: root });
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const contexts = [];
  async function pageFor(locale, width, height) {
    const ctx = await browser.newContext({ locale, viewport: { width, height } });
    contexts.push(ctx);
    const page = await ctx.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('websocket', ws => assert(ws.url().startsWith(origin.replace('http:', 'ws:') + '/')));
    return page;
  }
  async function playSession(session) {
    const seen = new Set();
    const stage = await pageFor(lang, 1280, 720);
    let stageRetries = 0;
    if (game === 'cards') await stage.route('**/art/cards/*.svg', async route => {
      if (++stageRetries === 1) {
        assert.equal(session.phase, 'preparing');
        return route.abort();
      }
      await route.continue();
    });
    let breakStageLink;
    let reconnects = 0;
    if (game === 'eyes') await stage.routeWebSocket('**/ws', route => {
      const referee = route.connectToServer();
      reconnects++;
      breakStageLink = () => { referee.close(); route.close(); };
    });
    if (!game) {
      await stage.goto(origin);
      await stage.getByRole('heading', { name: 'jogos, sabores e descobertas em espanhol.' }).waitFor();
      const viewport = stage.viewportSize();
      for (const width of [1920, 2560]) {
        await stage.setViewportSize({ width, height: 1080 });
        const fitsArch = await stage.locator('main').evaluate(async home => {
          await document.fonts.ready;
          const group = home.querySelector('h1').parentElement.getBoundingClientRect();
          const counter = home.querySelector('nav').getBoundingClientRect();
          // Visible crown and counter lip in the 16:9 landing illustration.
          const artHeight = innerWidth * 9 / 16;
          const crop = (innerHeight - artHeight) * .42;
          const above = group.top - Math.max(0, crop + .15 * artHeight);
          const below = crop + .71 * artHeight - group.bottom;
          return above > 0 && below > 0 && Math.abs(above - below) < innerHeight * .1
            && group.bottom < counter.top && counter.bottom < innerHeight;
        });
        assert(fitsArch, 'landing copy fits inside the cream arch and both entrances clear the counter edge at ' + width);
      }
      await stage.setViewportSize(viewport);
      for (const [route, name] of [['/stage', /palco · notebook/], ['/play', /entrar com um código/]]) {
        const entry = stage.getByRole('link', { name });
        await entry.focus();
        await stage.keyboard.press('Enter');
        await stage.waitForURL(origin + route);
        await stage.goBack();
      }
    }
    await stage.goto(origin + '/stage#key=rehearsal');
    const a = await pageFor(lang, 320, 568);
    let holdReceipts = false;
    let disconnectOnDraft = false;
    let release;
    let interruptedId;
    let retriedId;
    if (game === 'cards') await a.routeWebSocket('**/ws', route => {
      const referee = route.connectToServer();
      route.onMessage(raw => {
        const msg = JSON.parse(raw);
        if (msg.cmd?.c === 'draft' && disconnectOnDraft) {
          interruptedId = msg.eventId;
          disconnectOnDraft = false;
          referee.close();
          route.close();
          return;
        }
        if (msg.eventId === interruptedId && interruptedId) retriedId = msg.eventId;
        referee.send(raw);
      });
      referee.onMessage(raw => {
        if (holdReceipts && JSON.parse(raw).draft) {
          release = () => route.send(raw);
          return;
        }
        route.send(raw);
      });
    });
    const codeUrl = origin + '/play?c=' + session.joinCode;
    await a.goto(codeUrl);
    const t = UI[lang];
    if (!game) {
      for (const page of [stage, a]) await page.getByRole('heading', { name: t.delivery.unavailable }).waitFor();
      assert.equal(await stage.locator('[role="img"] svg').count(), 0);
      await a.getByRole('button', { name: t.delivery.another }).click();
      assert(await a.locator('#code').evaluate(el => el === document.activeElement));
      await a.locator('#code').fill('ZZZZZ');
      await a.getByRole('alert').waitFor();
      console.log('approved-only: blocked stage, blocked phone, manual recovery and invalid code');
      return;
    }
    await stage.locator('[role="img"] svg').waitFor();
    await checkEditorialCopy(stage);
    await checkLines(stage, linesFor('reception'), true);
    if (game === 'eyes') {
      breakStageLink();
      await stage.getByText(t.stage.offline, { exact: true }).waitFor();
      assert.equal(await stage.locator('[role="img"] svg').count(), 0);
      await stage.locator('[role="img"] svg').waitFor();
      assert(reconnects >= 2);
    }
    const current = stage.locator('[role="radio"][aria-checked="true"]');
    await current.press('ArrowRight');
    await eventually(async () => (await current.getAttribute('lang')) !== lang, 'stage language follows arrows');
    await current.press('ArrowLeft');
    await eventually(async () => (await current.getAttribute('lang')) === lang, 'stage language restored');
    const b = await pageFor(secondLang, 390, 844);
    let missing;
    let delayedImage;
    if (game === 'cards') {
      for (const page of [a, b]) await page.route('**/art/cards/*.svg', async route => {
        assert.equal(session.phase, 'reveal', 'phone requested art before the reveal');
        if (page === b && missing === undefined) {
          missing = route.request().url();
          return route.abort();
        }
        if (page === b && session.view('stage').session.challenge.number === 2) {
          delayedImage = route;
          return;
        }
        await route.continue();
      });
    }
    await b.emulateMedia({ reducedMotion: 'reduce' });
    await b.goto(origin + '/play');
    await b.locator('#code').fill(session.joinCode);
    const phoneChoice = b.locator('[role="radio"][aria-checked="true"]');
    await phoneChoice.press('ArrowRight');
    await phoneChoice.press('ArrowLeft');
    await a.locator('#nickname').fill('X');
    await a.locator('button[type=submit]').click();
    await a.getByRole('alert').waitFor();
    for (const [page, name] of [[a, 'María da Luz'], [b, 'Bruno']]) {
      await page.locator('#nickname').fill(name);
      await page.locator('button[type=submit]').click();
    }
    const leave = a.getByRole('button', { name: t.shell.leave, exact: true });
    await leave.click();
    await a.getByRole('dialog').waitFor();
    assert(await a.getByRole('button', { name: t.leave.stay }).evaluate(el => el === document.activeElement));
    await a.keyboard.press('Shift+Tab');
    await a.keyboard.press('Tab');
    assert(await a.getByRole('button', { name: t.leave.stay }).evaluate(el => el === document.activeElement));
    await a.keyboard.press('Escape');
    assert(await leave.evaluate(el => el === document.activeElement));
    await a.getByRole('button', { name: t.lobby.startWith(2) }).click();
    if (game === 'eyes') {
      const latecomer = await pageFor(lang, 320, 568);
      await latecomer.goto(codeUrl);
      await latecomer.getByRole('heading', { name: t.join.closed }).waitFor();
      await latecomer.getByRole('button', { name: t.delivery.another }).click();
      assert(await latecomer.locator('#code').evaluate(el => el === document.activeElement));
    }
    for (const page of [a,b]) await page.getByRole('radio').nth(GAME_IDS.indexOf(game)).click();
    await checkLines(stage, linesFor('chosen-'+game), true);
    for (let n = 1; n <= regularRoundCount(game, cardsCount); n++) {
      await eventually(() => session.phase === 'active' && session.view('stage').session.challenge.number === n, game + ' start ' + n);
      const data = session.view('stage').session.challenge.data;
      if (n === 1) await Promise.all([stage, a].map(checkEditorialCopy));
      if (game === 'eyes') {
        const control = a.getByRole('radio').nth(data.change.position);
        await control.click();
        if (n === 1) {
          await control.press('ArrowRight');
          await a.keyboard.press('ArrowLeft');
          assert.equal(await control.getAttribute('aria-checked'), 'true');
        }
        await b.getByRole('radio').nth((data.change.position + 1) % 3).click();
      } else if (game === 'cards') {
        assert.equal(seen.has(data.card.cardId), false, 'repeated card');
        assert.equal(previous.has(data.card.cardId), false, 'previous hand repeated in the next hand');
        seen.add(data.card.cardId);
        assert(stageRetries >= 2, 'stage retried the failed preparation');
        const word = CARDS_CATALOG.find(c => c.cardId === data.card.cardId).canonicalPt;
        await a.locator('#guess').fill(word);
        if (n === 1) {
          const input = a.locator('#guess');
          const received = a.locator('[data-delivery="received"]');
          await received.waitFor();
          holdReceipts = true;
          await input.fill('rascunho');
          await a.locator('[data-delivery="pending"]').waitFor();
          await eventually(() => !!release, 'receipt held');
          holdReceipts = false;
          await input.fill(word);
          await received.waitFor();
          release();
          assert.deepEqual(session.view('play', session.view('stage').session.seats[0].participantId).you.pending, { guess: word });
          disconnectOnDraft = true;
          await input.fill('');
          await eventually(() => !!interruptedId && retriedId === interruptedId, 'same draft replayed after fresh hello');
          await received.waitFor();
          await input.fill(word);
          await received.waitFor();
          await a.reload();
          await received.waitFor();
          assert.equal(await input.inputValue(), word);
        }
        await b.locator('#guess').fill('palpite privado');
        assert(!(await stage.locator('body').innerText()).includes('palpite privado'));
      } else {
        // Enter and Space exercise the tap alternative without pointer dragging.
        const piece = data.reference[data.board.slots[0].slotId];
        await a.locator('button[aria-pressed]').nth(data.pieces.findIndex(p => p.pieceId === piece)).press('Enter');
        await a.locator('button[class*="slot"]').first().press('Space');
      }
      await a.locator('[data-delivery="received"]').waitFor();
      for (const page of [a,b]) {
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone overflow in ' + game);
        if (game === 'cards') await page.locator('button[type=submit]').click();
        if (game === 'eyes' && n !== 1) await page.getByRole('button', { name: UI[page === a ? lang : secondLang].eyes.confirm, exact: true }).click();
        if (game === 'bancada') {
          const copy = UI[page === a ? lang : secondLang].bancada;
          const finish = page.getByRole('button', { name: copy.confirm, exact: true });
          await finish.click();
          if (n === 1) { await page.keyboard.press('Escape'); assert(await finish.evaluate(el => el === document.activeElement)); await finish.click(); }
          await page.getByRole('button', { name: copy.confirmAnyway }).click();
        }
      }
      await eventually(() => session.phase === 'reveal', game + ' reveal ' + n);
      await stage.locator('p[data-tail]').waitFor();
      const bubble = stage.locator('p[data-tail]').first();
      const box = await bubble.boundingBox();
      assert(box && box.x >= -1 && box.y >= -1 && box.x + box.width <= 1281 && box.y + box.height <= 721, 'stage bubble clipped: '+JSON.stringify(box));
      assert((await bubble.innerText()).trim().length > 0);
      if (game === 'cards') {
        const card = CARDS_CATALOG.find(card => card.cardId === data.card.cardId);
        for (const page of [stage, a, b]) {
          const fallback = n === 1 && page === b;
          if (fallback) {
            await page.getByText(UI[secondLang].stage.cards.pending, { exact: true }).waitFor();
            await page.getByText(card.canonicalPt, { exact: true }).last().waitFor();
            continue;
          }
          let waitingBox;
          if (n === 2 && page === b) {
            await eventually(() => !!delayedImage, 'delayed phone art');
            const loading = page.locator('[aria-busy="true"]').filter({ hasText: UI[secondLang].stage.rail.loading });
            waitingBox = await loading.boundingBox();
            assert(waitingBox && waitingBox.height > 0, 'phone reserved the image area');
            await delayedImage.continue();
          }
          const image = page.getByRole('img', { name: card.semanticScope, exact: true });
          await image.waitFor();
          await image.evaluate(el => el.decode());
          if (waitingBox) assert.deepEqual(await image.locator('..').boundingBox(), waitingBox, 'image shifted the phone layout');
          const fits = await image.evaluate(el => {
            const slot = el.parentElement;
            const card = slot.parentElement;
            const fitsInside = child => child.offsetTop + child.offsetHeight <= card.clientHeight + 2;
            return getComputedStyle(el).objectFit === 'contain' && el.clientWidth > 0 && el.clientHeight > 0 &&
              Math.abs(slot.clientHeight - el.clientHeight) < 2 && card.scrollWidth <= card.clientWidth + 1 &&
              [...card.children].every(fitsInside);
          });
          assert(fits, 'card content overflow: ' + card.lemmaEs + (page === stage ? ' stage' : ' phone'));
          assert.equal(await image.getAttribute('src'), card.illustrationRef);
        }
        if (allCards && process.env.REHEARSAL_SHOTS) {
          for (const [label, page] of [['stage',stage], ['phone',a]]) await page.screenshot({
            path: join(process.env.REHEARSAL_SHOTS, card.cardId + '-' + label + '.png'),
          });
        }
      }
      if (n === 1) {
        const view = session.view('stage').session;
        let publicLines;
        if (game === 'eyes') publicLines = linesFor('eyes-found', 'eyes-missed').map(line => line.replace('{sweet}', 'frutas del bosque'));
        if (game === 'bancada') publicLines = linesFor('bancada-perfect','bancada-partial','bancada-none');
        if (game === 'cards') publicLines = CARDS_CATALOG.flatMap(card => {
          const challenge = { ...view.challenge, data: { ...view.challenge.data, card, reveal: { ...view.challenge.data.reveal, stageLine: CARD_LINES[card.lemmaEs] } } };
          return Object.keys(VOICE).map(locale => ramiroScene(locale, { ...view, challenge }, 'reveal').line);
        });
        await checkLines(stage, publicLines, true);
        const privateCues = [game+'-empty', game+'-right', game+'-miss', 'locked-'+game];
        if (game === 'bancada') privateCues.push('bancada-part');
        await checkLines(a, linesFor(...privateCues), false);
      }
      if (n === 1 && !allCards && process.env.REHEARSAL_SHOTS) {
        await bubble.locator('[aria-hidden="true"] span').last().evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)));
        for (const [label,page] of [['stage',stage],['phone',a]]) await page.screenshot({ path: join(process.env.REHEARSAL_SHOTS,[game,lang,label].join('-')+'.png'), fullPage: true });
      }
    }
    if (allCards) assert.equal(seen.size, 32);
    await a.getByRole('heading', { name: t.outcome.won }).waitFor();
    await checkLines(stage, linesFor('win-'+game, 'draw'), true);
    await checkLines(a, linesFor('win-'+game, 'lost-'+game, 'draw', 'farewell-'+game), false);
    assert.equal(session.view('stage').session.result.winnerSeat, 0);
    await Promise.all([stage, a].map(async page => {
      const bakery = page.locator('img[src="/art/scene/confeitaria.svg"]');
      await bakery.waitFor();
      await bakery.evaluate(image => image.decode());
      await checkEditorialCopy(page);
      await page.locator('img[src="/art/ramiro/aprovacao-polegar.svg"]').waitFor();
    }));
    await eventually(() => station.session.sessionId !== session.sessionId, 'fresh round');
    console.log(game + ': all regular challenges, private receipts, stage reveals, winner and next round (' + lang + '/' + secondLang + ')');
    previous = seen;
  }
  try {
    await playSession(station.session);
    if (game === 'cards' && !allCards) {
      for (const context of contexts.splice(0)) await context.close();
      await playSession(station.session);
    }
  } finally {
    for (const context of contexts) await context.close();
    await new Promise(resolve => server.close(resolve));
  }
}
try {
  await build({ mode: 'rehearsal', logLevel: 'warn', define: { 'import.meta.env.VITE_GAME_SERVER': '""' }, build: { outDir: root, emptyOutDir: false } });
  browser = await chromium.launch({ channel: 'chrome' });
  await rehearse(null,'pt','es');
  const languages = ['pt', 'es', 'en', 'fr'];
  const passes = process.argv.includes('--all-languages') ? 4 : 1;
  for (let pass = 0; pass < passes; pass++) {
    for (const [game, first, second] of [['eyes',1,0], ['bancada',3,2], ['cards',0,1]]) {
      if (process.argv.includes('--all-cards') && game !== 'cards') continue;
      await rehearse(game, languages[(first + pass) % 4], languages[(second + pass) % 4]);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await rm(root, { recursive: true, force: true });
}
