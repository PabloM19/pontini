const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const coverage = require('./wireframe-coverage.json');
const root = path.resolve(__dirname, '..');
const base = process.env.PONTINI_PREVIEW || 'http://127.0.0.1:4173/';
const widths = [320, 390, 600, 601, 768, 820, 960, 961, 1000, 1001, 1440];
const report = { date: new Date().toISOString(), pages: [], layouts: [], interactions: [], errors: [] };
function check(value, message) { assert.ok(value, message); }

(async () => {
  const browser = await chromium.launch({ headless: true });
  const output = process.env.PONTINI_QA_OUTPUT || path.join(root, 'tmp/qa');
  fs.mkdirSync(output, { recursive: true });
  try {
    const p = await browser.newPage({ reducedMotion: 'reduce' });
    p.setDefaultTimeout(6000);
    p.on('pageerror', error => report.errors.push(error.message));
    p.on('response', response => { if (response.status() >= 400) report.errors.push(`${response.status()} ${response.url()}`); });
    // All pages, assets, source-derived blocks and anchors, rather than just the new templates.
    const documents = {};
    for (const [file, entry] of Object.entries(coverage)) {
      const response = await p.goto(base + file);
      assert.equal(response.status(), 200, file);
      const doc = await p.evaluate(() => ({
        ids: [...document.querySelectorAll('[id]')].map(e => e.id),
        links: [...document.querySelectorAll('a[href]')].map(e => e.getAttribute('href')),
        h1: document.querySelectorAll('h1').length,
        lang: document.documentElement.lang,
        emptyButtons: [...document.querySelectorAll('button')].filter(e => !e.textContent.trim() && !e.getAttribute('aria-label')).length
      }));
      assert.equal(doc.h1, 1, `${file}: h1`);
      assert.equal(doc.lang, 'it', `${file}: Italian`);
      assert.equal(doc.emptyButtons, 0, `${file}: unlabeled controls`);
      assert.equal(new Set(doc.ids).size, doc.ids.length, `${file}: duplicate IDs`);
      const credit = p.locator('.site-footer .footer-credit');
      assert.equal(await credit.innerText(), '© 2026 Consorzio Vivai Pontini | Fotografie di piante e sviluppo web: Floramedia');
      assert.equal(await credit.getByRole('link', {name:'Floramedia', exact:true}).getAttribute('href'), 'https://floramedia.it/');
      const trail = p.locator('.breadcrumbs');
      assert.equal(await trail.count(), file === 'index.html' ? 0 : 1);
      if (file !== 'index.html') {
        assert.equal(await p.locator('.site-header + .breadcrumbs ~ main').count(), 1, file + ': breadcrumbs between header and content');
        const breadcrumbs = JSON.parse(await p.locator('script[type="application/ld+json"]').textContent());
        assert.equal(breadcrumbs['@type'], 'BreadcrumbList');
        assert.equal(breadcrumbs.itemListElement.length, await trail.locator('li').count());
        assert.equal(breadcrumbs.itemListElement.at(-1).name, await trail.locator('li[aria-current="page"]').textContent());
        assert.equal(await trail.locator('li[aria-current="page"] a').count(), 0);
      }
      for (const [selector, count] of Object.entries(entry.sections)) {
        assert.equal(await p.locator(selector).count(), count, `${file}: ${selector}`);
      }
      const headings = await p.locator('h1,h2,h3').allTextContents();
      for (const title of entry.headings || []) check(headings.includes(title), `${file}: missing ${title}`);
      documents[file] = doc;
      report.pages.push({ file, source: entry.source, sectionsChecked: Object.keys(entry.sections).length });
    }
    let linkCount = 0;
    for (const [file, doc] of Object.entries(documents)) {
      for (const href of doc.links) {
        const url = new URL(href, base + file);
        if (url.origin !== new URL(base).origin) continue;
        const target = decodeURIComponent(url.pathname.slice(1)) || 'index.html';
        if (target === 'assets/capolavoro.mp4') {
          check(fs.statSync(path.join(root,target)).size > 0, 'Capolavoro film');
          linkCount++;
          continue;
        }
        if (target === 'assets/catalogo-pontini.pdf') {
          check(fs.readFileSync(path.join(root,target)).subarray(0,5).toString()==='%PDF-', 'Downloadable catalogue');
          linkCount++;
          continue;
        }
        check(documents[target], `${file}: unknown route ${href}`);
        if (url.hash) check(documents[target].ids.includes(decodeURIComponent(url.hash.slice(1))), `${file}: missing anchor ${href}`);
        linkCount++;
      }
    }
    report.internalLinksChecked = linkCount;
    const expectedFiles = Object.keys(coverage).sort();
    assert.deepEqual(fs.readdirSync(root).filter(f => f.endsWith('.html')).sort(), expectedFiles, 'All local routes must be in coverage');
    for (const file of expectedFiles) {
      for (const width of widths) {
        await p.setViewportSize({ width, height: 900 });
        await p.goto(base + file);
        await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map(i => { i.loading = 'eager'; return i.decode(); }));
          document.documentElement.style.scrollBehavior = 'auto';
        });
        const state = await p.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth,
          broken: [...document.images].some(i => !i.complete || !i.naturalWidth),
          sidebar: document.querySelector('.company-sidebar') ? getComputedStyle(document.querySelector('.company-sidebar')).position : null,
          cardColumns: document.querySelector('.product-grid') ? getComputedStyle(document.querySelector('.product-grid')).gridTemplateColumns.split(' ').length : null
        }));
        check(!state.overflow && !state.broken, `${file}: layout/assets at ${width}`);
        const issues = await p.evaluate(() => {
          const problems = [];
          const rect = el => el.getBoundingClientRect();
          const style = el => getComputedStyle(el);
          const gold = 'rgb(176, 148, 61)';
          const white = 'rgb(255, 255, 255)';
          for (const link of document.querySelectorAll('a[href^="tel:"], a[href^="mailto:"]')) {
            if (link.target || (link.protocol === 'tel:' && !/^tel:\+\d+$/.test(link.href))) problems.push(link.href);
          }
          for (const icon of document.querySelectorAll('.footer-contact .navigation-icon')) {
            if (style(icon).color !== white || !icon.closest('a')) problems.push('footer icon');
          }
          for (const text of document.querySelectorAll('.banner-ink :is(h2,p), .catalog-offer-content :is(h2,p)')) {
            if (style(text).color !== white || style(text).textShadow !== 'none') problems.push('banner text');
          }
          for (const label of document.querySelectorAll('.category-plant-name')) {
            if (style(label).color !== white || style(label).textAlign !== 'center') problems.push('plant caption');
            if (label.closest('.category-green') && style(label.parentElement).backgroundColor !== gold) problems.push('green plant caption band');
          }
          for (const title of document.querySelectorAll('.section-title')) {
            if (style(title).color !== gold) problems.push('section heading color');
          }
          const offer = document.querySelector('.catalog-offer');
          if (offer) {
            if (style(offer.firstElementChild).backgroundColor !== gold) problems.push('offer color');
            for (const row of offer.children) {
              const [title, actions] = [...row.children].map(rect);
              if (rect(offer).width > 680 && (!actions || actions.left < title.right - 1)) problems.push('offer columns');
              if (!actions || actions.right > rect(offer).right + 1) problems.push('offer actions overflow');
            }
          }
          const intro = document.querySelector('.audience-hero + .catalog-intro');
          if (intro) {
            const ratio = rect(intro.firstElementChild).width / rect(intro).width;
            if (Math.abs(ratio - (innerWidth > 700 ? .8 : 1)) > .025 || style(intro).columnCount !== 'auto') problems.push('service intro');
          }
          const closing = document.querySelector('.company-closing');
          if (closing && innerWidth > 720) {
            const photo = document.querySelector('.gallery-portraits figure:nth-child(2)');
            if (Math.abs(rect(photo).left - rect(closing.lastElementChild).left) > 1) problems.push('closing grid');
          }
          for (const month of document.querySelectorAll('.availability-month')) {
            if (month.scrollWidth > month.clientWidth || rect(month).height < 20) problems.push('month dimensions');
          }
          return problems;
        });
        assert.deepEqual(issues, [], `${file}: visual checks at ${width}`);
        if (width <= 600 && state.cardColumns) {
          const columns = file === 'index.html' ? 2 : 1;
          assert.equal(state.cardColumns, columns, `${file}: mobile plant cards`);
          if (file === 'index.html') {
            assert.equal(await p.locator('.products .product:first-child').evaluate(card =>
              getComputedStyle(card).gridColumn), '1 / -1', 'Featured plant spans both columns');
          }
        }
        if (state.sidebar) {
          assert.equal(state.sidebar, 'sticky', `${file}: sidebar at ${width}`);
          assert.equal(await p.locator('.sidebar-brand').isVisible(), width > 960);
          if (width <= 960) {
            const toggle = p.locator('.sidebar-toggle');
            await p.evaluate(() => scrollTo(0, 420));
            check(await toggle.evaluate(el => Math.abs(el.getBoundingClientRect().top -
              document.querySelector('.site-header').getBoundingClientRect().bottom) < 2), file + ': section navigation below header');
            await toggle.click();
            check(await p.locator('.sidebar-panel').evaluate(el =>
              el.getBoundingClientRect().bottom <= innerHeight + 1), file + ': section links fit');
            await p.keyboard.press('Escape');
            check(!await p.locator('.sidebar-panel').isVisible(), file + ': section navigation closes');
          } else {
            await p.evaluate(() => scrollTo(0, 160));
            check(await p.evaluate(() => {
              const header = document.querySelector('.site-header').getBoundingClientRect();
              const sidebar = document.querySelector('.company-sidebar').getBoundingClientRect();
              return header.top === 0 && Math.abs(sidebar.top - header.bottom - 16) < 2;
            }), `${file}: sticky position below header`);
            if (file === 'team.html' && width === 1440) {
              await p.evaluate(() => scrollTo({top:500,behavior:'instant'}));
              await p.waitForFunction(() => {
                const header = document.querySelector('.site-header').getBoundingClientRect();
                const panel = document.querySelector('.sidebar-panel').getBoundingClientRect();
                return panel.top >= header.bottom && panel.height > 0;
              });
            }
            await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
            check(await p.evaluate(() => document.querySelector('.company-sidebar').getBoundingClientRect().bottom <= document.querySelector('footer').getBoundingClientRect().top), `${file}: sidebar overlaps footer`);
          }
        }
        if (width <= 600) {
          check(await p.locator('.numbers').evaluateAll(groups => groups.every(group => {
            const rows = [...group.children].map(el => el.getBoundingClientRect());
            return rows.every((card, index) => rows.slice(0, index).every(previous =>
              card.left >= previous.right - 1 || previous.left >= card.right - 1 ||
              card.top >= previous.bottom - 1 || previous.top >= card.bottom - 1));
          })), `${file}: metric rows overlap at ${width}`);
        }
        await p.evaluate(() => scrollTo(0, 0));
        if ([1440,390].includes(width)) {
          await p.evaluate(() => document.activeElement.blur());
          await p.screenshot({ path: path.join(output, `${file.slice(0,-5)}-${width}.png`), fullPage:true });
        }
        report.layouts.push({ file, width, ...state });
      }
      process.stdout.write(`Layout OK: ${file}\n`);
    }
    // Full green/flower gallery sequences, including each supplied image.
    for (const file of ['piante-verdi.html','piante-da-fiore.html']) {
      const total = coverage[file].sections['.category-plant'];
      for (const width of [390,1440]) {
        await p.setViewportSize({width,height:900});
        await p.goto(base+file);
        const cards = p.locator('[data-lightbox-group]');
        for(let i=0;i<total;i++) {
          const trigger=cards.nth(i);
          const name=await trigger.getAttribute('data-lightbox-name');
          const thumbnail = trigger.locator('img');
          const image = await thumbnail.getAttribute('src');
          check(image.startsWith('assets/prodotti/galleria/'), `${file}: supplied gallery photo ${i}`);
          assert.equal(await thumbnail.evaluate(img => getComputedStyle(img).objectFit), 'contain');
          await trigger.click();
          check(await p.locator('dialog').isVisible(), `${file}: lightbox ${i}`);
          assert.equal(await p.locator('#dialog-title').innerText(), name);
          assert.equal(await p.locator('#lightbox-counter, .lightbox-zoom').count(), 0);
          assert.equal(await p.locator('dialog img').getAttribute('src'), image);
          await p.keyboard.press('Escape');
          check(await trigger.evaluate(e => e===document.activeElement), `${file}: return focus`);
        }
        async function verifyPhoto(index) {
          const card = cards.nth(index);
          assert.equal(await p.locator('#lightbox-media img').getAttribute('src'), await card.getAttribute('data-lightbox-image'));
          assert.equal(await p.locator('#dialog-title').innerText(), await card.getAttribute('data-lightbox-name'));
        }
        await cards.first().click();
        await p.getByRole('button',{name:'Immagine successiva',exact:true}).click();
        await verifyPhoto(1);
        await p.keyboard.press('ArrowRight');
        await verifyPhoto(2);
        await p.keyboard.press('ArrowLeft');
        await p.getByRole('button',{name:'Immagine precedente',exact:true}).click();
        await verifyPhoto(0);
        await p.getByRole('button',{name:'Immagine precedente',exact:true}).click();
        await verifyPhoto(total - 1);
        await p.screenshot({path:path.join(output,`${file.slice(0,-5)}-lightbox-${width}.png`)});
        await p.getByRole('button',{name:'Chiudi finestra',exact:true}).click();
      }
    }
    report.interactions.push('57 gallery cards at desktop/mobile; previous, next, wrap, arrows, Escape and focus restoration');
    // Months communicate availability as static, accessible list items.
    const labels = 'GEN FEB MAR APR MAG GIU LUG AGO SET OTT NOV DIC'.split(' ');
    const availableByPlant = {
      pothos: [labels],
      ortensia: [labels.slice(2, 11), labels.slice(0, 3)],
      anthurium: [labels],
      dipladenia: [labels.slice(0, 9), labels.slice(0, 2)],
      monstera: [labels],
      phalaenopsis: [[...labels.slice(1, 5), ...labels.slice(8, 11)]],
    };
    for (const [slug, expectedCalendars] of Object.entries(availableByPlant)) {
      await p.goto(base+slug+'.html');
      assert.equal(await p.locator('.plant-requests,.plant-category-link').count(), 0);
      assert.equal(await p.locator('.plant-main-photo + .plant-availability + .plant-description').count(), 1);
      assert.equal(await p.locator('.plant-gallery + .catalog-offer').count(), 1);
      if (coverage[slug + '.html'].sections['.plant-numbers>div']) {
        assert.equal(await p.locator('.plant-numbers + .plant-main-photo').count(), 1);
      }
      const mainPhoto = p.locator('.plant-main-photo img');
      assert.equal(await mainPhoto.getAttribute('src'), `assets/prodotti/schede/${slug}.jpg`);
      await mainPhoto.evaluate(img => img.decode());
      check(await mainPhoto.evaluate(img => {
        const bounds = img.getBoundingClientRect();
        return Math.abs(bounds.height - bounds.width * img.naturalHeight / img.naturalWidth) < 1;
      }), `${slug}: product image keeps its native proportions`);
      assert.equal(await p.locator('details.plant-availability, .plant-availability summary').count(), 0);
      assert.equal(await p.locator('.plant-availability h2').innerText(), 'Calendario indicativo di disponibilità');
      const calendars = p.locator('.availability-calendar');
      const available = await calendars.evaluateAll(lists => lists.map(list =>
        [...list.querySelectorAll('.is-available [aria-hidden]')].map(month => month.textContent)
      ));
      assert.deepEqual(available, expectedCalendars, `${slug}: available months by plant type`);
      const months = p.locator('.availability-month');
      const monthCount = await months.count();
      assert.equal(monthCount, expectedCalendars.length * labels.length);
      for (let i = 0; i < monthCount; i++) {
        const month = months.nth(i);
        const label = labels[i % labels.length];
        const status = expectedCalendars[Math.floor(i / labels.length)].includes(label) ? 'disponibile' : 'non disponibile';
        check(await month.isVisible(), slug + ': month visible without interaction');
        assert.equal(await month.locator('[aria-hidden]').textContent(), label);
        assert.equal(await month.evaluate(el => getComputedStyle(el).borderTopStyle), 'solid');
        check((await month.locator('.sr-only').textContent()).endsWith(`: ${status}`), `${slug}: availability label for ${label}`);
        assert.equal(await month.evaluate(el => el.tagName), 'LI');
        assert.equal(await month.evaluate(el => el.tabIndex), -1);
        const color = await month.evaluate(el => getComputedStyle(el).backgroundColor);
        await month.hover();
        assert.equal(await month.evaluate(el => getComputedStyle(el).backgroundColor), color, `${slug}: month ${i} must stay static on hover`);
      }
    }
    report.interactions.push('Static month indicators with accessible labels and no hover color changes');
    // Exercise all remaining modal controls.
    let actions=0;
    for(const file of expectedFiles) {
      await p.setViewportSize({width:1440,height:900});
      await p.goto(base+file);
      const keys=await p.locator('main [data-info]').evaluateAll(es=>[...new Set(es.map(e=>e.dataset.info))]);
      for(const key of keys) {
        await p.locator(`main [data-info="${key}"]`).first().click();
        check(await p.locator('dialog').isVisible(), `${file}: ${key}`);
        check((await p.locator('#dialog-title').innerText()).length>0, `${file}: dialog title`);
        await p.keyboard.press('Escape'); actions++;
      }
    }
    report.interactions.push(`${actions} contact and video controls`);
    for (const file of expectedFiles) {
      await p.goto(base + file);
      assert.equal(await p.locator('a[href="https://shop.vivaipontini.com/"]').count(), 2);
      check(!/Lorem ipsum|Immagine da inserire|Foto da inserire|Video in preparazione/i.test(await p.locator('main').innerText()), file + ': placeholder');
      if (coverage[file].sections['.catalog-downloads']) {
        assert.equal(await p.locator('.catalog-downloads a[download]').getAttribute('href'), 'assets/catalogo-pontini.pdf');
        const query = p.locator('.catalog-downloads a:not([download])');
        const plant = await p.locator('.plant-content h1').count() ? await p.locator('.plant-content h1').textContent() : null;
        const suffix = plant ? '&pianta=' + plant : '';
        assert.equal(await query.getAttribute('href'), 'contatti.html?richiesta=disponibilita'+suffix+'#scrivici');
        if (plant) {
          await query.click();
          await p.waitForLoadState('domcontentloaded');
          assert.equal(await p.locator('#contact-subject').inputValue(), 'Disponibilità settimanale · ' + plant);
        }
      }
    }
    await p.goto(base+'contatti.html?richiesta=disponibilita&pianta=Ortensia#scrivici');
    assert.equal(await p.locator('#contact-subject').inputValue(), 'Disponibilità settimanale · Ortensia');
    report.interactions.push('B2B, catalogue downloads and weekly availability enquiries');

    // Wireframe of the lead form: no catalogue is downloaded before valid data, and nothing is sent.
    for (const [file, trigger, filename] of [
      ['index.html', 'main a[download]', 'catalogo-pontini.pdf'],
      ['pothos.html', '.catalog-downloads a[download]', 'catalogo-pontini.pdf'],
      ['ortensia.html', '[data-catalog-preview="ortensia"]', 'catalogo-ortensia-anteprima.pdf'],
    ]) {
      await p.goto(base + file);
      const downloads = [];
      const writes = [];
      const onDownload = download => downloads.push(download.suggestedFilename());
      const onRequest = request => { if (request.method() !== 'GET') writes.push(request.url()); };
      p.on('download', onDownload);
      p.on('request', onRequest);
      await p.locator(trigger).first().click();
      const form = p.locator('dialog .catalog-preview-form');
      const submit = form.getByRole('button', { name: 'Scarica il catalogo' });
      await submit.click();
      assert.equal(await form.locator('input:invalid').count(), 5, file + ': required fields');
      for (const name of ['nome', 'cognome', 'azienda']) await form.locator(`[name="${name}"]`).fill('Prova');
      await form.locator('[name="email"]').fill('non-valida');
      await form.locator('[name="privacy"]').check();
      await submit.click();
      assert.equal(await form.locator('[name="email"]').evaluate(input => input.validationMessage), 'Inserisci un indirizzo e-mail valido.');
      assert.deepEqual(downloads, [], file + ': no download before a valid form');
      await form.locator('[name="email"]').fill('prova@example.com');
      const [download] = await Promise.all([p.waitForEvent('download'), submit.click()]);
      assert.equal(download.suggestedFilename(), filename);
      check(await p.getByText('Grazie per il tuo interesse!').isVisible(), file + ': confirmation');
      assert.deepEqual(writes, [], file + ': no data is sent');
      p.off('download', onDownload);
      p.off('request', onRequest);
    }
    report.interactions.push('Catalogue form wireframe');

    // The open section menu fits the screen before and after it becomes sticky.
    for (const [width, height] of [[844, 390], [320, 568]]) {
      await p.setViewportSize({ width, height });
      for (const y of [0, 900]) {
        await p.goto(base + 'ortensia.html');
        await p.evaluate(top => scrollTo(0, top), y);
        await p.locator('.sidebar-toggle').click();
        await p.waitForFunction(() => document.querySelector('.sidebar-panel').getBoundingClientRect().bottom <= innerHeight + 1);
      }
    }
    report.interactions.push('Section menu fits low screens');

    // The Monstera copy and assortment share the width of the main photograph.
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(base + 'monstera.html');
    const monsteraWidths = await p.locator('.plant-main-photo, .monstera-intro > p, .monstera-variety > :is(p, ul, figure), .plant-assortment').evaluateAll(blocks => blocks.map(block => Math.round(block.getBoundingClientRect().width)));
    assert.equal(new Set(monsteraWidths).size, 1, 'Monstera widths: ' + monsteraWidths);
    for(const file of expectedFiles) {
      await p.setViewportSize({width:390,height:844}); await p.goto(base+file);
      await p.locator('.menu-toggle').click();
      assert.equal(await p.locator('.menu-toggle').getAttribute('aria-expanded'),'true');
      for(const name of ['Chi siamo','Prodotti','Per chi lavoriamo']) {
        const control=p.getByRole('button',{name:`Apri sottomenu ${name}`,exact:true});
        await control.click(); assert.equal(await control.getAttribute('aria-expanded'),'true');
        const id=await control.getAttribute('aria-controls');
        check(await p.locator('#'+id).isVisible(), `${file}: ${id}`);
      }
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('.menu-toggle').getAttribute('aria-expanded'),'false');
    }
    report.interactions.push('Mobile hamburger and all three dropdowns on all 19 pages');
    await p.goto(base+'contatti.html');
    const email = p.locator('#contact-email');
    await email.scrollIntoViewIfNeeded();
    await email.focus();
    const formScroll = await p.evaluate(() => scrollY);
    await p.keyboard.press('Escape');
    check(await email.evaluate(el => el === document.activeElement), 'Escape with the menu closed keeps form focus');
    assert.equal(await p.evaluate(() => scrollY), formScroll);
    const privacy = p.locator('#contact-form [data-info="privacy"]');
    await privacy.click();
    await p.getByRole('button', {name:'Chiudi finestra', exact:true}).click();
    await p.waitForFunction(() => document.activeElement === document.querySelector('#contact-form [data-info="privacy"]'));
    await p.locator('#contact-form button[type=submit]').click();
    check(!await p.locator('#contact-name').evaluate(e=>e.validity.valid),'Required name');
    await p.locator('#contact-name').fill('Prova locale');
    await p.locator('#contact-email').fill('non-email');
    await p.locator('#contact-message').fill('Messaggio dimostrativo');
    check(!await p.locator('#contact-email').evaluate(e=>e.validity.valid),'Email validation');
    await p.locator('#contact-email').fill('preview@example.com');
    await p.locator('[name=privacy]').check();
    check(await p.locator('#contact-company').evaluate(e => e.validity.valueMissing), 'Required company');
    await p.locator('#contact-form button[type=submit]').click();
    assert.equal(await p.locator('.form-status').textContent(), '');
    await p.locator('#contact-company').fill('Azienda di prova');
    assert.equal(await p.locator('#contact-subject').inputValue(), '');
    await p.locator('#contact-form button[type=submit]').click();
    check((await p.locator('.form-status').innerText()).includes('Bozza pronta'),'Draft is ready');
    const draft = new URL(await p.locator('.mail-launch').getAttribute('href'));
    assert.equal(draft.protocol,'mailto:');
    assert.equal(draft.pathname,'info@vivaipontini.it');
    check(draft.searchParams.get('body').includes('Azienda di prova'),'Company copied into email');
    await p.locator('#contact-message').fill('Revisione');
    check(!await p.locator('.mail-launch').isVisible(), 'Edits invalidate old email');
    report.interactions.push('Contact form focus, privacy dialog, required company, optional subject and draft for email app');

    await p.setViewportSize({width:667,height:375});
    await p.goto(base+'capolavoro.html');
    const mosaic = await p.locator('.cap-mosaic img').evaluateAll(imgs => imgs.map(img => img.getBoundingClientRect()));
    check(mosaic.every((rect, i) => !i || Math.abs(rect.left - mosaic[i-1].right) < 1), 'Continuous mosaic');
    await p.goto(base+'piante-verdi.html');
    const galleryCard = p.locator('.category-plant').first();
    await galleryCard.click();
    const galleryDialog = p.locator('.gallery-dialog');
    const galleryClose = galleryDialog.getByRole('button', {name:'Chiudi finestra', exact:true});
    const galleryNext = galleryDialog.getByRole('button', {name:'Immagine successiva', exact:true});
    for (const control of [galleryClose, galleryNext]) {
      check(await control.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        const dialogBounds = el.closest('dialog').getBoundingClientRect();
        return bounds.top >= dialogBounds.top && bounds.bottom <= dialogBounds.bottom;
      }), 'Short-screen gallery controls fit inside the dialog');
    }
    await galleryNext.click();
    assert.equal(await galleryDialog.locator('img').getAttribute('src'),
      await p.locator('.category-plant').nth(1).getAttribute('data-lightbox-image'));
    await galleryClose.click();
    check(await galleryCard.evaluate(el => el === document.activeElement), 'Gallery close restores focus');
    await p.goto(base+'ortensia.html');
    await p.locator('[data-gallery-image]').first().click();
    assert.equal(await galleryDialog.locator('[data-lightbox-step]').count(), 0, 'Single-image gallery has no navigation');
    report.interactions.push('Short-screen gallery controls, focus restoration and single-image preview');

    await p.setViewportSize({width:1024,height:600});
    await p.goto(base+'ortensia.html');
    await p.evaluate(() => window.scrollTo({top:750, behavior:'instant'}));
    const plantIndex = p.locator('.plant-sidebar .sidebar-panel');
    const sidebarBrand = p.locator('.plant-sidebar .sidebar-brand');
    const header = await p.locator('.site-header').boundingBox();
    check(Math.abs((await plantIndex.boundingBox()).y - header.height - 16) < 2, 'Short-screen plant index stays below the header');
    const brandBefore = await sidebarBrand.boundingBox();
    const bounds = await plantIndex.boundingBox();
    await p.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await p.mouse.wheel(0, 195);
    await p.waitForFunction(() => window.scrollY > 750);
    const brandAfter = await sidebarBrand.boundingBox();
    check(brandAfter.height > 0 && brandAfter.y + brandAfter.height <= 600 &&
      Math.abs(brandAfter.y - brandBefore.y) < 2, 'Plant index and banner stay together in the viewport');
    report.interactions.push('Short-screen sticky plant index keeps the banner visible while the page scrolls');

    for (const width of [320, 768, 1440]) {
      await p.setViewportSize({width,height:844});
      await p.goto(base+'prodotti.html');
      const catalogIndex = p.locator('.section-index');
      assert.equal(await catalogIndex.isVisible(), width <= 960, 'Catalog index is available on small screens');
      if (width > 960) continue;
      await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      await catalogIndex.locator('summary').click();
      const categoryLinks = catalogIndex.getByRole('link');
      assert.equal(await categoryLinks.count(), 4);
      if (width === 768) {
        const rows = await categoryLinks.evaluateAll(links => links.map(link => link.getBoundingClientRect().top));
        check(rows[0] === rows[1] && rows[2] === rows[3] && rows[0] < rows[2], 'Catalog index is balanced on tablet');
      }
      for (const link of await categoryLinks.all()) {
        const target = await link.getAttribute('href');
        await link.click();
        assert.equal(new URL(p.url()).hash, target);
        const heading = await p.locator(target + ' h2').boundingBox();
        check(heading.y >= 0 && heading.y + heading.height <= 844, `Catalog heading in view: ${target}`);
      }
    }
    report.interactions.push('Catalog index navigates to all four sections on phone and tablet');
    check(!report.errors.length, report.errors.join('\n'));
    report.status='passed';
    fs.writeFileSync(path.join(output,'verifica-completa.json'),JSON.stringify(report,null,2));
    console.log(`PASS: ${report.pages.length} pages, ${report.layouts.length} layouts, ${linkCount} internal links, complete interaction checks. No browser errors.`);
  } catch(error) {
    report.status='failed'; report.failure=error.stack;
    fs.writeFileSync(path.join(output,'verifica-completa.json'),JSON.stringify(report,null,2));
    throw error;
  } finally { await browser.close(); }
})();
