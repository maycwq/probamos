// Local rooms: independent phones and big screens over HTTP and WebSocket. Run with an installed Chrome.
// Each game starts its room a different way: from a big screen's QR (eyes), from the
// home page with the code typed on the screen (bancada), and by a link (cards).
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
import { Hub } from '../server/hub.ts';
import { lineParts, ramiroScene, VOICE } from '../src/i18n/ramiro.ts';
import { plainLine } from '../src/i18n/ramiro-mind.ts';
import { BITS, TALK } from '../src/i18n/ramiro-talk.ts';
import { UI } from '../src/i18n/ui.ts';
import { CARDS_DEFAULT_COUNT, GAME_IDS, MAX_TIEBREAKS_BY_GAME, regularRoundCount } from '../src/shared/rules.ts';
import { SWEETS } from '../src/shared/sweets.ts';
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
      // The signature on the stage's reception wall: a bubble never grows into it.
      const signature = stage ? document.querySelector('[class*="signature"]')?.getBoundingClientRect() : undefined;
      for (const parts of alternatives) {
        words.replaceChildren();
        probe.style.setProperty('--chars', String(parts.map(part => part.text).join('').length));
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
        const overSignature = !!signature && rect.top < signature.bottom && rect.bottom > signature.top && rect.right > signature.left && rect.left < signature.right;
        if (outside || textOutside || overSignature) return { line: words.textContent, box: rect.toJSON(), outside, textOutside, overSignature };
      }
      return null;
    } finally {
      probe.replaceWith(original);
    }
  }, { alternatives: [...new Set(lines)].map(lineParts), stage });
  assert.equal(failure, null, 'line extends past its surface: ' + JSON.stringify(failure));
}

const linesFor = (...cues) => Object.values(VOICE).flatMap(dict => cues.flatMap(cue => dict[cue]));
// Ramiro's own asides for a surface and some places (src/i18n/ramiro-talk.ts); a phone keeps the short ones.
const talkFor = (surface, ...pools) => Object.values(TALK).flatMap(dict => Object.entries(dict)
  .filter(([id, line]) => BITS[id].pools.some(pool => pools.includes(pool)) && (!BITS[id].surface || BITS[id].surface === surface) && (surface === 'stage' || plainLine(line).length <= 118))
  .map(([, line]) => line));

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

async function rehearse(game, lang, secondLang, ending) {
  const allCards = game === 'cards' && process.argv.includes('--all-cards');
  const cardsCount = ending ? 1 : allCards ? CARDS_CATALOG.length : CARDS_DEFAULT_COUNT;
  let previous = new Set();
  // A disrupted regular card, its replacement, then a single eligible extra.
  const available = ending === 'exhausted' ? { ...catalog, cards: CARDS_CATALOG.slice(0,3) } : catalog;
  const hub = new Hub({
    catalog: game ? available : { eyes: [], bancada: [], cards: [] }, cardsCount,
    allowedContent: new Set(['approved']),
    ...(ending && { random: () => 0.99, finalDrawIndex: () => 0 }), // exercise a long winner name on every surface
    clock: { ...systemClock, setTimeout: (fn, ms) => setTimeout(fn, ms).unref() },
    timings: { ...DEFAULT_TIMINGS, introHold: 900, leadIn: 350, eyesObserve: 450, eyesChange: 200,
      eyesAnswer: 6500, cardsGuess: 15000, bancadaAssemble: 14000, cardsFlip: 450, revealHold: Number(process.env.REHEARSAL_HOLD ?? 3200), resultHold: 4500, nextRoundDelay: 950, ...(ending && { disconnectGrace: 250, resumeDelay: 450, introHold: 2600, leadIn: 1200, resultHold: 14000 }) },
  });
  const server = startServer(hub, { port: 0, host: '127.0.0.1', staticRoot: root });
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
  // The room's code, once a phone has started it, and the table its screens present.
  let code;
  const table = () => hub.room(code).current;
  async function playSession() {
    let seen = new Set();
    let hand = 0;
    const stage = await pageFor(lang, ['fr','en'].includes(lang) ? 1920 : 1366, ['fr','en'].includes(lang) ? 1080 : 768);
    // A big screen is a spectator: like the phones, it learns the back of a card only at the reveal.
    if (game === 'cards') await stage.route('**/art/cards/*.svg', async route => {
      assert.equal(table().phase, 'reveal', 'screen requested art before the reveal');
      await route.continue();
    });
    let breakStageLink;
    let reconnects = 0;
    let pairUrl;
    if (game === 'eyes') await stage.routeWebSocket('**/ws', route => {
      const referee = route.connectToServer();
      reconnects++;
      // What the screen's QR carries, read off the wire.
      referee.onMessage(raw => {
        const view = JSON.parse(raw).view;
        if (view?.pairUrl) pairUrl = view.pairUrl;
        route.send(raw);
      });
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
      for (const [route, name] of [['/play?nova', /criar uma sala/], ['/play', /entrar com um código/], ['/stage', /tela grande/]]) {
        const entry = stage.getByRole('link', { name });
        await entry.focus();
        await stage.keyboard.press('Enter');
        await stage.waitForURL(origin + route);
        await stage.goBack();
      }
    }
    const a = await pageFor(lang, lang === 'en' ? 375 : 320, lang === 'en' ? 667 : 568);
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
    const t = UI[lang];
    // Who starts the room, and how its big screen finds it.
    if (game === 'eyes') {
      // A big screen first: its QR opens a new room on the phone that reads it.
      await stage.goto(origin + '/stage');
      await stage.getByRole('heading', { name: t.stage.pairing.title }).waitFor();
      await stage.locator('[role="img"] svg').waitFor();
      await eventually(() => !!pairUrl, 'screen pairing link');
      assert(pairUrl.startsWith(origin + '/play?tela='), 'pairing link on the page origin');
      await a.goto(pairUrl);
      await a.getByRole('heading', { name: UI[lang].join.screenTitle }).waitFor();
    } else if (game === 'bancada') {
      await a.goto(origin);
      // The home speaks the phone's own language, and its cover answers the name of the game.
      await a.getByRole('heading', { name: UI[lang].home.title }).waitFor();
      await a.getByRole('button', { name: UI[lang].home.lift }).click();
      await a.locator('button[data-open] image').waitFor();
      await a.getByRole('link', { name: UI[lang].home.create }).click();
      await a.waitForURL(origin + '/play?nova');
    } else {
      await a.goto(origin + '/play?nova');
    }
    await a.locator('#nickname').fill('X');
    await a.locator('button[type=submit]').click();
    await a.getByRole('alert').waitFor();
    await a.locator('#nickname').fill(ending ? 'María de la Vega' : 'María da Luz');
    await a.locator('button[type=submit]').click();
    if (!game) {
      // Nothing approved: no room opens, the phone says why, and a screen keeps waiting.
      await a.getByRole('alert').filter({ hasText: t.delivery.unavailableDetail }).waitFor();
      assert.equal(hub.roomCount(), 0);
      await stage.goto(origin + '/stage');
      await stage.getByRole('heading', { name: t.stage.pairing.title }).waitFor();
      const late = await pageFor(lang, 320, 568);
      await late.goto(origin + '/play');
      await late.locator('#code').fill('ZZZZZ');
      await late.getByRole('alert').waitFor();
      console.log('approved-only: no room without content, the phone says why, a waiting screen and an invalid code');
      return;
    }
    await a.waitForURL(/\/play\?c=[A-Z]{5}$/);
    code = new URL(a.url()).searchParams.get('c');
    assert(hub.room(code), 'the phone started a room');
    const opened = table();
    const codeUrl = origin + '/play?c=' + code;
    if (game === 'bancada') {
      // A screen that watches a room already started: its code typed on the screen.
      await stage.goto(origin + '/stage');
      await stage.locator('#watch-code').fill(code);
    } else if (game !== 'eyes') {
      await stage.goto(origin + '/stage?c=' + code);
    }
    await stage.getByRole('heading', { name: t.stage.lobby.title }).waitFor();
    await stage.locator('[role="img"] svg').waitFor();
    await checkEditorialCopy(stage);
    await checkLines(stage, [...linesFor('reception','lobby-one','lobby-pair'), ...talkFor('stage', 'room', 'back', 'left', 'silence')], true);
    if (game === 'eyes') {
      await stage.reload();
      await stage.locator('p[data-tail][data-seen]').waitFor();
      breakStageLink();
      await stage.getByText(t.stage.offline, { exact: true }).waitFor();
      assert.equal(await stage.locator('[role="img"] svg').count(), 0);
      await stage.locator('[role="img"] svg').waitFor();
      assert(reconnects >= 2);
    }
    const current = stage.locator('[role="radio"][aria-checked="true"]');
    await current.press('ArrowRight');
    // Each radio carries its language's tag (pt-BR, es, en, fr).
    const tagOf = async () => (await current.getAttribute('lang')).split('-')[0];
    await eventually(async () => (await tagOf()) !== lang, 'stage language follows arrows');
    await current.press('ArrowLeft');
    await eventually(async () => (await tagOf()) === lang, 'stage language restored');
    const b = await pageFor(secondLang, 390, 844);
    let missing;
    let delayedImage;
    if (game === 'cards') {
      for (const page of [a, b]) await page.route('**/art/cards/*.svg', async route => {
        assert.equal(table().phase, 'reveal', 'phone requested art before the reveal');
        if (page === b && missing === undefined) {
          missing = route.request().url();
          return route.abort();
        }
        if (page === b && hand === 0 && table().view().session.challenge.number === 2) {
          delayedImage = route;
          return;
        }
        await route.continue();
      });
    }
    await b.emulateMedia({ reducedMotion: 'reduce' });
    await b.goto(origin + '/play');
    await b.locator('#code').fill(code);
    const phoneChoice = b.locator('[role="radio"][aria-checked="true"]');
    await phoneChoice.press('ArrowRight');
    await phoneChoice.press('ArrowLeft');
    await b.locator('#nickname').fill('Bruno');
    await b.locator('button[type=submit]').click();
    await b.waitForURL(codeUrl);
    const leave = a.getByRole('button', { name: t.shell.leave, exact: true });
    await leave.click();
    await a.getByRole('dialog').waitFor();
    assert(await a.getByRole('button', { name: t.leave.stay }).evaluate(el => el === document.activeElement));
    await a.keyboard.press('Shift+Tab');
    await a.keyboard.press('Tab');
    assert(await a.getByRole('button', { name: t.leave.stay }).evaluate(el => el === document.activeElement));
    await a.keyboard.press('Escape');
    assert(await leave.evaluate(el => el === document.activeElement));
    if (ending) {
      // Three different votes. This local station's draw selects cards; one regular
      // card gives the two leaders a real extra and leaves the third phone watching.
      const c = await pageFor('fr', 375, 667);
      await c.goto(codeUrl);
      await c.locator('#nickname').fill('Sol');
      await c.locator('button[type=submit]').click();
      for (const [i, page] of [a,b,c].entries()) await page.getByRole('radio').nth(i).click();
      await stage.getByText(t.stage.ready.tie(1), { exact: true }).waitFor();
      await stage.getByText(t.competition.policy(MAX_TIEBREAKS_BY_GAME.cards), { exact: false }).waitFor();
      // The rules stand on the counter's front: every line inside it, in every language.
      assert(await stage.locator('[class*="_counter_"]').first().evaluate(counter => {
        const box = counter.getBoundingClientRect();
        return [...counter.querySelectorAll('p')].every(p => { const r = p.getBoundingClientRect(); return r.top >= box.top && r.bottom <= box.bottom; });
      }), 'the rules fit the counter');
      const clock = await stage.locator('section [data-size="normal"]').boundingBox();
      const rail = await stage.locator('section ol').boundingBox();
      assert(clock.y + clock.height < rail.y, 'intro clock clears the player rail');
      if (process.env.REHEARSAL_SHOTS) await stage.screenshot({ path: join(process.env.REHEARSAL_SHOTS, 'intro-'+lang+'.png'), animations: 'disabled' });
      await a.locator('#guess').waitFor();
      const first = table().view().session.challenge;
      await b.goto('about:blank');
      await stage.getByRole('heading', { name: t.pause.title }).waitFor();
      assert.equal(await stage.locator('p[data-tail]').count(), 0);
      await b.goto(codeUrl);
      await b.locator('#guess').waitFor();
      const replacement = table().view().session.challenge;
      assert.equal(replacement.mode, 'replacement');
      assert.notEqual(replacement.challengeId, first.challengeId);
      if (ending === 'abandon') {
        await a.getByRole('button', { name: t.shell.leave, exact: true }).click();
        await a.getByRole('dialog').getByRole('button').last().click();
        await stage.getByRole('heading', { name: t.stage.end.cancelled }).waitFor();
        assert.equal(table().view().session.result, undefined);
        // Someone left mid-match: the others are told, and the room opens its next table.
        await b.getByRole('button', { name: UI[secondLang].outcome.backToRoom(code), exact: true }).waitFor();
        await eventually(() => table() !== opened, 'next table after '+ending);
        await stage.getByRole('heading', { name: t.stage.lobby.title }).waitFor();
      } else {
        async function correct(page) {
          const id = table().view().session.challenge.data.card.cardId;
          await page.locator('#guess').fill(CARDS_CATALOG.find(card => card.cardId === id).canonicalPt);
          await page.locator('button[type=submit]').click();
        }
        await correct(a);
        await correct(b);
        const three = ending === 'draw-three';
        const lottery = three || ending === 'draw' || ending === 'exhausted';
        const extraCount = lottery && ending !== 'exhausted' ? MAX_TIEBREAKS_BY_GAME.cards : 1;
        if (three) await correct(c);
        else {
          await c.getByRole('button', { name: UI.fr.cards.pass, exact: true }).click();
          await c.getByText(UI.fr.outcome.outOfThis, { exact: true }).waitFor();
          assert.equal(await c.locator('#guess').count(), 0);
        }
        for (let n = 1; n <= extraCount; n++) {
          if (n === 1) {
            await stage.locator('[aria-live="assertive"]').filter({ hasText: t.round.tiebreakOf(1, MAX_TIEBREAKS_BY_GAME.cards) }).waitFor();
            if (process.env.REHEARSAL_SHOTS) await stage.screenshot({ path: join(process.env.REHEARSAL_SHOTS, 'extra-'+lang+'.png'), animations: 'disabled' });
          }
          await a.locator('#guess').waitFor();
          assert.equal(table().view().session.challenge.tiebreak, true);
          if (lottery) await a.getByRole('button', { name: t.cards.pass, exact: true }).click();
          else await correct(a);
          await b.getByRole('button', { name: UI[secondLang].cards.pass, exact: true }).click();
          if (three) await c.getByRole('button', { name: UI.fr.cards.pass, exact: true }).click();
        }
        await eventually(() => table().phase === 'result', 'referee finalized');
        const { result, seats } = table().view().session;
        const method = lottery ? 'final-draw' : 'extra-score';
        assert.equal(result.resolution.method, method);
        const winner = seats.find(p => p.seat === result.winnerSeat).nickname;
        await stage.getByRole('heading', { name: winner, exact: true }).waitFor();
        assert.equal(await stage.locator('li').filter({ hasText: 'Sol' }).locator('small').count(), three ? 1 : 0);
        for (const [i, [page, locale]] of [[a,lang],[b,secondLang],[c,'fr']].entries()) {
          const title = result.winnerSeat === i ? UI[locale].outcome.won : UI[locale].outcome.someoneWon(winner);
          await page.getByRole('heading', { name: title }).waitFor();
          await page.getByText(UI[locale].competition[method], { exact: true }).waitFor();
          if (lottery) {
            const reason = ending === 'exhausted' ? 'extra-content-exhausted' : 'extra-limit-reached';
            assert.equal(result.resolution.drawReason, reason);
            await page.getByText(UI[locale].competition[reason], { exact: false }).waitFor();
          }
        }
        const actionBox = await stage.getByRole('status').filter({ hasText: t.stage.result.again }).boundingBox();
        const kickerBox = await stage.getByText(t.games.cards.name, { exact: true }).boundingBox();
        assert(kickerBox.y >= 0 && actionBox.y + actionBox.height <= stage.viewportSize().height, 'result fits stage height');
        if (lottery) {
          assert.deepEqual(result.resolution.candidateSeats, three ? [0,1,2] : [0,1]);
          await checkLines(stage, linesFor('final-draw'), true);
          await checkLines(a, linesFor('final-draw'), false);
        }
        for (const [label, page] of [['stage',stage],['a',a],['b',b],['c',c]]) {
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow: '+label);
          if (process.env.REHEARSAL_SHOTS) await page.screenshot({ path: join(process.env.REHEARSAL_SHOTS, [ending,lang,label].join('-')+'.png'), fullPage: true, animations: 'disabled' });
        }
        // Everyone plays again: the room keeps its code and the screen moves to the new table.
        for (const [page, locale] of [[a,lang],[b,secondLang],[c,'fr']]) await page.getByRole('button', { name: UI[locale].outcome.playAgain, exact: true }).click();
        await eventually(() => table() !== opened, 'next table after '+ending);
        // Three seats again: the new table goes straight to the vote, on the screen and the phones.
        assert.equal(table().view().session.seats.length, 3);
        await stage.getByText(t.games.cards.rule, { exact: true }).waitFor();
        await a.getByRole('radio').first().waitFor();
      }
      console.log('three phones: split vote, disconnect, replacement, '+ending+', same room, new table');
      return;
    }
    const hands = game === 'cards' && !allCards ? 2 : 1;
    for (; hand < hands; hand++) {
      const handTable = table();
      await a.getByRole('button', { name: t.lobby.startWith(2) }).click();
      for (const id of GAME_IDS) await stage.getByText(t.games[id].rule, { exact: true }).waitFor();
      if (process.env.REHEARSAL_SHOTS) await stage.screenshot({ path: join(process.env.REHEARSAL_SHOTS, 'vote-'+lang+'.png'), animations: 'disabled' });
      if (game === 'eyes' && hand === 0) {
        const latecomer = await pageFor(lang, 320, 568);
        await latecomer.goto(codeUrl);
        await latecomer.getByRole('heading', { name: t.join.closed }).waitFor();
        await latecomer.getByRole('button', { name: t.delivery.another }).click();
        assert(await latecomer.locator('#code').evaluate(el => el === document.activeElement));
      }
      for (const page of [a,b]) await page.getByRole('radio').nth(GAME_IDS.indexOf(game)).click();
      await checkLines(stage, linesFor('chosen-'+game, 'vote-tie', 'vote-only'), true);
      for (let n = 1; n <= regularRoundCount(game, cardsCount); n++) {
        await eventually(() => table().phase === 'active' && table().view().session.challenge.number === n, game + ' start ' + n);
        // What changes in ojos and the order in bancada reach every surface only at their moment.
        if (game === 'eyes') await eventually(() => !!table().view().session.challenge.data.change, 'eyes change is public');
        if (game === 'bancada') await eventually(() => !!table().view().session.challenge.data.reference, 'bancada order is public');
        const data = table().view().session.challenge.data;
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
            assert.deepEqual(table().view(table().view().session.seats[0].participantId).you.pending, { guess: word });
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
          const count = n === 1 ? 1 : 3;
          for (let slot = 0; slot < count; slot++) {
            const piece = data.pieces.find(p => p.pieceId === data.reference[data.board.slots[slot].slotId]);
            await a.getByRole('button', { name: UI[lang].bancada.inTray(SWEETS[piece.sweet].name), exact: true }).press('Enter');
            await a.locator('button[class*="slot"]').nth(slot).press('Space');
          }
        }
        await a.locator('[data-delivery="received"]').waitFor();
        for (const page of [a,b]) {
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone overflow in ' + game);
          if (game === 'cards' && ((n === 2 && page === b) || n === 3)) {
            const locale = page === a ? lang : secondLang;
            await page.getByRole('button', { name: UI[locale].cards.pass, exact: true }).click();
            if (page === a) {
              await page.getByText(UI[locale].cards.passed, { exact: true }).waitFor();
              await page.reload();
              await page.getByText(UI[locale].cards.passed, { exact: true }).waitFor();
            }
          } else if (game === 'cards') await page.locator('button[type=submit]').click();
          if (game === 'eyes' && n !== 1) await page.getByRole('button', { name: UI[page === a ? lang : secondLang].eyes.confirm, exact: true }).click();
          if (game === 'bancada') {
            const copy = UI[page === a ? lang : secondLang].bancada;
            const finish = page.getByRole('button', { name: copy.confirm, exact: true });
            await finish.click();
            if (n === 1) { await page.keyboard.press('Escape'); assert(await finish.evaluate(el => el === document.activeElement)); await finish.click(); }
            await page.getByRole('button', { name: copy.confirmAnyway }).click();
          }
        }
        await eventually(() => table().phase === 'reveal', game + ' reveal ' + n);
        await stage.locator('p[data-tail]').waitFor();
        const bubble = stage.locator('p[data-tail]').first();
        const box = await bubble.boundingBox();
        assert(box && box.x >= -1 && box.y >= -1 && box.x + box.width <= stage.viewportSize().width + 1 && box.y + box.height <= stage.viewportSize().height + 1, 'stage bubble clipped: '+JSON.stringify(box));
        assert((await bubble.innerText()).trim().length > 0);
        if (game === 'bancada') {
          const count = n === 1 ? 1 : 3;
          await a.locator('[data-partial]').getByText(t.bancada.result(count, 4), { exact: true }).waitFor();
          assert((await a.locator('[data-partial]').ariaSnapshot()).includes(t.common.gained(count)));
          if (n === 2 && process.env.REHEARSAL_SHOTS) await a.screenshot({ path: join(process.env.REHEARSAL_SHOTS, 'partial-'+lang+'.png'), fullPage: true, animations: 'disabled' });
        }
        if (game === 'cards') {
          const card = CARDS_CATALOG.find(card => card.cardId === data.card.cardId);
          for (const page of [stage, a, b]) {
            const fallback = hand === 0 && n === 1 && page === b;
            if (fallback) {
              await page.getByText(UI[secondLang].stage.cards.pending, { exact: true }).waitFor();
              await page.getByText(card.canonicalPt, { exact: true }).last().waitFor();
              continue;
            }
            let waitingBox;
            if (hand === 0 && n === 2 && page === b) {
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
          const view = table().view().session;
          let publicLines;
          if (game === 'eyes') publicLines = linesFor('eyes-one', 'eyes-all','eyes-found', 'eyes-missed').map(line => line.replace('{sweet}', 'frutas del bosque'));
          if (game === 'bancada') publicLines = linesFor('bancada-all','bancada-perfect','bancada-partial','bancada-none');
          if (game === 'cards') publicLines = CARDS_CATALOG.flatMap(card => {
            const challenge = { ...view.challenge, data: { ...view.challenge.data, card, reveal: { ...view.challenge.data.reveal, stageLine: CARD_LINES[card.lemmaEs] } } };
            return Object.keys(VOICE).map(locale => ramiroScene(locale, { ...view, challenge }, 'reveal', undefined, view.revealUntil - 1).line);
          });
          await checkLines(stage, publicLines, true);
          const privateCues = [game+'-empty', game+'-right', game+'-miss', 'locked-'+game];
          if (game === 'bancada') privateCues.push('bancada-part');
          await checkLines(a, [...linesFor(...privateCues), ...talkFor('phone', 'locked', 'phone')], false);
        }
        if (n === 1 && !allCards && process.env.REHEARSAL_SHOTS) {
          // A line with a beat can still be arriving when the short rehearsal reveal ends: the picture shows it whole.
          await bubble.waitFor();
          for (const [label,page] of [['stage',stage],['phone',a]]) await page.screenshot({ path: join(process.env.REHEARSAL_SHOTS,[game,lang,label].join('-')+'.png'), fullPage: true, animations: 'disabled' });
        }
      }
      if (allCards) assert.equal(seen.size, 32);
      await a.getByRole('heading', { name: t.outcome.won }).waitFor();
      await checkLines(stage, [...linesFor('win-'+game, 'win-extra', 'draw'), ...talkFor('stage', 'result')], true);
      await checkLines(a, [...linesFor('win-'+game, 'lost-'+game, 'draw', 'farewell-'+game), ...talkFor('phone', 'result')], false);
      assert.equal(table().view().session.result.winnerSeat, 0);
      if (process.env.REHEARSAL_SHOTS) await stage.screenshot({ path: join(process.env.REHEARSAL_SHOTS, game+'-'+lang+'-result.png'), animations: 'disabled' });
      previous = seen;
      seen = new Set();
      if (hand + 1 < hands) {
        // Both play again in the same room: new table, same code, the screen follows.
        await a.getByRole('button', { name: t.outcome.playAgain, exact: true }).click();
        await stage.getByRole('status').filter({ hasText: t.stage.result.back('María da Luz', 1) }).waitFor();
        await b.getByRole('button', { name: UI[secondLang].outcome.playAgain, exact: true }).click();
        await eventually(() => table() !== handTable, 'same room, next table');
        await stage.getByRole('heading', { name: t.stage.lobby.title }).waitFor();
        await a.getByRole('heading', { name: t.lobby.title }).waitFor();
        console.log(game + ': hand ' + (hand + 1) + ' done, both played again in room ' + code);
        continue;
      }
      // Nobody plays again: the result closes, everyone is thanked, the room's next table opens.
      await Promise.all([stage, a].map(async page => {
        const bakery = page.locator('img[src="/art/scene/confeitaria.svg"]');
        await bakery.waitFor();
        await bakery.evaluate(image => image.decode());
        await checkEditorialCopy(page);
        // The phone draws the light Ramiro; the stage, his rig.
        await page.locator('img[src="/art/ramiro/aprovacao-polegar.svg"], svg[data-ramiro="approve"]').first().waitFor();
      }));
      await a.getByRole('button', { name: t.outcome.backToRoom(code), exact: true }).waitFor();
      await eventually(() => table() !== handTable, 'fresh table');
      await stage.getByRole('heading', { name: t.stage.lobby.title }).waitFor();
    }
    console.log(game + ': all regular challenges, private receipts, reveals on every surface, winner and the room\'s next table (' + lang + '/' + secondLang + ')');
  }
  try {
    await playSession();
  } catch (error) {
    // Leave a picture of every surface at the moment of the failure.
    if (process.env.REHEARSAL_FAIL_DIR) {
      let i = 0;
      for (const context of contexts) for (const page of context.pages()) await page.screenshot({ path: join(process.env.REHEARSAL_FAIL_DIR, `fail-${game}-${i++}.png`), fullPage: true }).catch(() => {});
    }
    throw error;
  } finally {
    for (const context of contexts) await context.close();
    await new Promise(resolve => server.close(resolve));
  }
}
try {
  await build({ mode: 'rehearsal', logLevel: 'warn', define: { 'import.meta.env.VITE_GAME_SERVER': '""' }, build: { outDir: root, emptyOutDir: false } });
  browser = await chromium.launch(process.env.REHEARSAL_CHROME ? { executablePath: process.env.REHEARSAL_CHROME } : { channel: 'chrome' });
  if (!process.argv.includes('--extras-only') && (!process.env.REHEARSAL_GAMES || process.env.REHEARSAL_GAMES === 'home')) await rehearse(null,'pt','es');
  const languages = ['pt', 'es', 'en', 'fr'];
  const passes = process.argv.includes('--all-languages') ? 4 : 1;
  for (let pass = 0; pass < passes && !process.argv.includes('--extras-only'); pass++) {
    for (const [game, first, second] of [['eyes',1,0], ['bancada',3,2], ['cards',0,1]]) {
      if (process.argv.includes('--all-cards') && game !== 'cards') continue;
      if (process.env.REHEARSAL_GAMES && !process.env.REHEARSAL_GAMES.split(',').includes(game)) continue;
      const stageLanguage = languages[(first + pass) % 4];
      if (process.env.REHEARSAL_LANGS && !process.env.REHEARSAL_LANGS.split(',').includes(stageLanguage)) continue;
      await rehearse(game, stageLanguage, languages[(second + pass) % 4]);
    }
  }
  const extraLanguages = process.env.REHEARSAL_GAMES ? [] : process.env.REHEARSAL_LANGS?.split(',') ?? (passes === 4 ? languages : ['pt']);
  for (const locale of extraLanguages) {
    const other = languages[(languages.indexOf(locale) + 2) % 4];
    await rehearse('cards',locale,other,locale === 'es' || locale === 'fr' ? 'draw-three' : 'draw');
  }
  if (extraLanguages.includes('pt')) {
    for (const ending of ['win','exhausted','abandon']) await rehearse('cards','pt','en',ending);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await rm(root, { recursive: true, force: true });
}
