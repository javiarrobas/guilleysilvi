import { test, expect, type Page } from '@playwright/test';

const pages = [
  { path: '/', h1: /Silvia/ },
  { path: '/el-gran-dia/', h1: /1 de mayo de 2027/ },
  { path: '/transporte/', h1: /Cómo llegar y dónde dormir/ },
  { path: '/regalo/', h1: /Un detalle/ },
  { path: '/santander/', h1: /Nuestros sitios de siempre/ },
  { path: '/fotos/', h1: /Nosotros/ },
  { path: '/preguntas/', h1: /Dudas habituales/ },
  { path: '/confirmar/', h1: /Contamos contigo/ },
  { path: '/juego/', h1: /Cuánto sabes/ },
  { path: '/ranking/', h1: /Quién los conoce mejor/ },
  { path: '/ca/joc/', h1: /Quant saps/, lang: 'ca' },
  { path: '/ca/ranquing/', h1: /Qui els coneix millor/, lang: 'ca' },
  { path: '/en/quiz/', h1: /How well do you know/, lang: 'en' },
  { path: '/en/ranking/', h1: /Who knows them best/, lang: 'en' },
  { path: '/tr/oyun/', h1: /ne kadar tanıyorsun/, lang: 'tr' },
  { path: '/tr/siralama/', h1: /en iyi kim/, lang: 'tr' },
  { path: '/ca/', h1: /Silvia/, lang: 'ca' },
  { path: '/ca/el-gran-dia/', h1: /1 de maig de 2027/, lang: 'ca' },
  { path: '/ca/transport/', h1: /Com arribar-hi/, lang: 'ca' },
  { path: '/ca/regal/', h1: /Un detall/, lang: 'ca' },
  { path: '/ca/santander/', h1: /Els nostres llocs de sempre/, lang: 'ca' },
  { path: '/ca/fotos/', h1: /Nosaltres/, lang: 'ca' },
  { path: '/ca/preguntes/', h1: /Dubtes habituals/, lang: 'ca' },
  { path: '/ca/confirmar/', h1: /Comptem amb tu/, lang: 'ca' },
  { path: '/en/', h1: /Silvia/, lang: 'en' },
  { path: '/en/the-big-day/', h1: /1 May 2027/, lang: 'en' },
  { path: '/en/getting-there/', h1: /Getting there and where to stay/, lang: 'en' },
  { path: '/en/gift/', h1: /A gift/, lang: 'en' },
  { path: '/en/santander/', h1: /Our usual places/, lang: 'en' },
  { path: '/en/photos/', h1: /Us/, lang: 'en' },
  { path: '/en/faq/', h1: /Common questions/, lang: 'en' },
  { path: '/en/rsvp/', h1: /count on you/, lang: 'en' },
  { path: '/tr/', h1: /Silvia/, lang: 'tr' },
  { path: '/tr/buyuk-gun/', h1: /1 Mayıs 2027/, lang: 'tr' },
  { path: '/tr/ulasim/', h1: /Nasıl gidilir/, lang: 'tr' },
  { path: '/tr/hediye/', h1: /Bir jest/, lang: 'tr' },
  { path: '/tr/santander/', h1: /Her zamanki yerlerimiz/, lang: 'tr' },
  { path: '/tr/fotograflar/', h1: /Biz/, lang: 'tr' },
  { path: '/tr/sss/', h1: /Merak edilenler/, lang: 'tr' },
  { path: '/tr/katilim/', h1: /güvenebilir miyiz/, lang: 'tr' },
];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test.describe('todas las páginas', () => {
  for (const { path, h1, lang = 'es' } of pages) {
    test(`${path} carga sin errores y sin scroll horizontal`, async ({ page }) => {
      const errors = collectErrors(page);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toContainText(h1);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);

      // Nada debe desbordar horizontalmente (prioridad móvil).
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);

      // Todos los enlaces internos deben apuntar a páginas existentes.
      const hrefs = await page.$$eval('a[href^="/"]', (links) => links.map((a) => (a as HTMLAnchorElement).pathname));
      for (const href of new Set(hrefs)) {
        const res = await page.request.get(href);
        expect(res.status(), `enlace roto: ${href}`).toBe(200);
      }

      expect(errors).toEqual([]);
    });
  }
});

// El selector de idioma del pie crece con cada idioma: vigilamos la pantalla más estrecha.
test('móvil estrecho (320 px): nada desborda', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en móvil');
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of ['/tr/', '/tr/ulasim/', '/tr/santander/']) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `desborda en ${path}`).toBeLessThanOrEqual(0);
  }
});

test('portada: nombres, fecha y foto en la primera pantalla; confirmar y juego justo debajo', async ({ page, isMobile }) => {
  await page.goto('/');
  const viewport = page.viewportSize()!;
  const names = await page.locator('.hero__names').boundingBox();
  const photo = await page.locator('.hero__media').boundingBox();
  expect(names!.y + names!.height).toBeLessThanOrEqual(viewport.height);
  // La foto empieza dentro de la primera pantalla
  expect(photo!.y).toBeLessThan(viewport.height);
  // Cuenta atrás completa (DÍAS : HORAS : MINUTOS : SEGUNDOS) que avanza cada segundo
  const countdown = page.locator('.hero [data-countdown]');
  await expect(countdown.locator('.countdown__unit')).toHaveCount(4);
  await expect(countdown.locator('.countdown__sep')).toHaveCount(3);
  await expect(countdown.locator('.countdown__name')).toHaveText(['días', 'horas', 'minutos', 'segundos']);
  const seconds = countdown.locator('[data-unit="seconds"]');
  const before = await seconds.textContent();
  await expect(seconds).not.toHaveText(before ?? '', { timeout: 2500 });
  // "Nos vamos a Santander…" justo debajo de la foto, en una sola línea y sin la brújula
  const tagline = page.locator('.hero__tagline');
  await expect(tagline).toHaveText('Nos vamos a Santander. Y queremos celebrarlo con vosotros ☺️♥️');
  await expect(page.locator('.hero svg.hero__compass')).toHaveCount(0);
  const tag = await tagline.boundingBox();
  const lineHeight = await tagline.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
  expect(tag!.height).toBeLessThan(lineHeight * 1.5);
  expect(tag!.y).toBeGreaterThanOrEqual(photo!.y + photo!.height - 1);
  expect(tag!.y).toBeLessThan(photo!.y + photo!.height + 40);
  // Cuenta atrás centrada en su columna
  const body = await page.locator('.hero__body').boundingBox();
  const units = await countdown.locator('.countdown__units').boundingBox();
  expect(Math.abs(units!.x + units!.width / 2 - (body!.x + body!.width / 2))).toBeLessThan(4);
  const rsvp = page.locator('.hero').getByRole('link', { name: 'Confirmar asistencia' });
  const quiz = page.locator('.hero').getByRole('link', { name: 'El juego' });
  if (isMobile) {
    // En móvil la foto va antes que los botones, y estos a menos de dos pantallas
    const rsvpBox = await rsvp.boundingBox();
    expect(rsvpBox!.y).toBeGreaterThan(photo!.y + photo!.height - 1);
    expect(rsvpBox!.y).toBeLessThan(viewport.height * 2);
  }
  await expect(quiz).toBeVisible();
  // Después del recorrido del día va directamente confirmar (sin el bloque del juego)
  await expect(page.locator('.essentials, .index, .game')).toHaveCount(0);
  // Resumen del día: cuatro hitos, sin la preboda
  await expect(page.locator('.day .timeline__item')).toHaveCount(4);
  await expect(page.locator('.day .timeline__time')).toHaveText(['11:30', '12:30', '14:00', '23:30']);
  await expect(page.locator('.day')).not.toContainText('preboda');
  // Al final de la portada, discreto: enlace a la página del regalo (sin el IBAN)
  const giftLine = page.locator('.home-gift');
  await expect(giftLine).toHaveText('Si quieres tener un detalle con nosotros, encontrarás todo aquí.');
  await expect(giftLine.getByRole('link', { name: 'aquí' })).toHaveAttribute('href', '/regalo/');
  await expect(giftLine).not.toContainText('ES97');
  // Recuadro propio y destacado para confirmar, al final de la portada
  const box = page.locator('[data-home-rsvp]');
  await expect(box).toHaveCount(1);
  await expect(box.getByRole('link', { name: 'Confirmar asistencia' })).toHaveAttribute('href', '/confirmar/');
  await rsvp.click();
  await expect(page).toHaveURL(/\/confirmar\/$/);
});

test('vista previa al compartir: título corto y sin párrafo de descripción', async ({ page }) => {
  const og = (p: string) => page.locator(`meta[property="og:${p}"]`);
  await page.goto('/');
  await expect(og('title')).toHaveAttribute('content', 'Silvia & Guille');
  await expect(page.locator('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]')).toHaveCount(0);
  await page.goto('/confirmar/');
  await expect(og('title')).toHaveAttribute('content', /· Silvia & Guille$/);
});

test('cabecera: los cuatro idiomas abreviados, visibles en todas las pantallas', async ({ page }) => {
  await page.goto('/');
  const codes = page.locator('.site-header .lang--codes .lang__link');
  await expect(codes).toHaveCount(4);
  await expect(codes).toHaveText(['ES', 'CA', 'EN', 'TR']);
  for (const code of await codes.all()) await expect(code).toBeVisible();
  await expect(codes.nth(0)).toHaveAttribute('aria-current', 'true');
  await codes.nth(1).click();
  await expect(page).toHaveURL(/\/ca\/$/);
  await expect(page.locator('.site-header .lang--codes .lang__link[aria-current="true"]')).toHaveText('CA');
});

test('menú móvil: abre, lista las secciones y navega', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en móvil');
  await page.goto('/');
  const toggle = page.locator('[data-menu-toggle]');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const menu = page.locator('#site-menu');
  await expect(menu).toBeVisible();
  await expect(menu.locator('.site-menu__item')).toHaveCount(7);
  await expect(menu.getByRole('link', { name: 'Alojamiento', exact: true })).toHaveCount(0);
  await expect(menu.getByRole('link', { name: /Preboda/ })).toHaveCount(0);
  // El regalo, cuarto y con su emoji
  await expect(menu.locator('.site-menu__item').nth(3)).toContainText(/El regalo\s*🎁/);
  await menu.getByRole('link', { name: /El regalo/ }).click();
  await expect(page).toHaveURL(/\/regalo\/$/);
});

test('escritorio: la navegación principal marca la página actual', async ({ page, isMobile }) => {
  test.skip(isMobile, 'solo en escritorio');
  await page.goto('/transporte/');
  await expect(page.locator('.nav-desktop a[aria-current="page"]')).toHaveText('Transporte y alojamiento');
});

test('transporte: el mapa se inicializa con los tres puntos y la zona', async ({ page }) => {
  await page.goto('/transporte/');
  const map = page.locator('.venue-map').first();
  await map.scrollIntoViewIfNeeded();
  await expect(map).toHaveClass(/is-ready/);
  await expect(map.locator('.venue-marker')).toHaveCount(5); // tren, aeropuerto, bus, ceremonia, celebración
  await expect(map.locator('.venue-marker--highlight')).toHaveCount(1);
  await expect(map.locator('.venue-marker svg.icon')).toHaveCount(5); // iconos de línea, no emojis
  await expect(map.locator('path.leaflet-interactive')).toHaveCount(1); // círculo de la zona
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible({ timeout: 15_000 });

  const mapsLinks = page.locator('a[href^="https://www.google.com/maps/"]');
  expect(await mapsLinks.count()).toBeGreaterThanOrEqual(3);
  for (const link of await mapsLinks.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }
});

test('alojamiento: dentro de transporte, con su mapa centrado en la zona recomendada', async ({ page }) => {
  await page.goto('/transporte/#alojamiento');
  await expect(page.locator('#alojamiento h2')).toHaveText('Dónde dormir');
  const map = page.locator('.venue-map').nth(1);
  await map.scrollIntoViewIfNeeded();
  await expect(map).toHaveClass(/is-ready/);
  await expect(map.locator('.venue-marker')).toHaveCount(1);
  await expect(page.locator('.accommodation, .card').first()).toBeVisible();
  await expect(page.getByText('Escribidnos por WhatsApp').first()).toBeVisible();
});

test('preguntas: los desplegables abren y cierran', async ({ page }) => {
  await page.goto('/preguntas/');
  const item = page.locator('.faq__item').first(); // hay otro <details> en la cabecera: el selector de idioma
  await expect(item).not.toHaveAttribute('open', '');
  await item.locator('summary').click();
  await expect(item).toHaveAttribute('open', '');
  await expect(item.locator('.faq__answer')).toBeVisible();
  await item.locator('summary').click();
  await expect(item).not.toHaveAttribute('open', '');
});

test('fotos: el visor se abre y navega', async ({ page }) => {
  await page.goto('/fotos/');
  const buttons = page.locator('[data-gallery-open]');
  expect(await buttons.count()).toBeGreaterThanOrEqual(8);
  await buttons.nth(1).click();
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toBeVisible();
  const src1 = await dialog.locator('img').getAttribute('src');
  await dialog.locator('[data-lightbox-next]').click();
  expect(await dialog.locator('img').getAttribute('src')).not.toBe(src1);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('santander: collage con los seis sitios, fotos y enlaces al mapa', async ({ page }) => {
  await page.goto('/santander/');
  const cards = page.locator('.place');
  await expect(cards).toHaveCount(6);
  await expect(cards.locator('img')).toHaveCount(7); // seis sitios con foto, La Conveniente con dos
  await expect(page.locator('.place--none')).toHaveCount(0);
  for (const link of await page.locator('.place a[href^="https://www.google.com/maps/"]').all()) {
    await expect(link).toHaveAttribute('target', '_blank');
  }
});

test('confirmar: muestra el formulario propio (sin botón de "próximamente")', async ({ page }) => {
  // La web se compila apuntando al emulador, así que el formulario propio está activo.
  await page.goto('/confirmar/');
  await expect(page.locator('[data-rsvp-form]')).toBeVisible();
  await expect(page.locator('.rsvp__action')).toHaveCount(0);
});

test('banners: cada página lleva una foto de los novios con su punto de interés', async ({ page }) => {
  for (const path of ['/el-gran-dia/', '/transporte/', '/regalo/', '/santander/', '/juego/', '/ranking/', '/preguntas/', '/confirmar/']) {
    await page.goto(path);
    const imgs = page.locator('figure.banner img');
    expect(await imgs.count(), path).toBeGreaterThanOrEqual(1);
    for (const img of await imgs.all()) await expect(img, path).toHaveAttribute('style', /object-position: center \d+%/);
  }
});

test('regalo: página propia con el IBAN y botón de copiar', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/regalo/');
  const gift = page.locator('#regalo');
  await expect(gift).toContainText('Nuestro mayor regalo es tu presencia');
  await expect(gift.locator('[data-gift-iban]')).toHaveText('ES97 1583 0001 1491 9982 0937');
  await gift.locator('[data-gift-copy]').click();
  await expect(gift.locator('[data-gift-copy]')).toHaveClass(/is-copied/);
  await expect(gift.locator('[data-gift-status]')).toHaveText('¡Copiado!');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ES9715830001149199820937');
  // La pregunta frecuente enlaza a la página
  await page.goto('/preguntas/');
  await expect(page.locator('#regalo a[href="/regalo/"]')).toHaveCount(1);
});

test('el gran día: «Este será el recorrido del día», detalle completo, sin preboda ni tiempos de trayecto', async ({ page }) => {
  await page.goto('/el-gran-dia/');
  await expect(page.locator('.page-head')).toContainText('Este será el recorrido del día.');
  await expect(page.locator('.page-head')).not.toContainText(/cuarto de hora|minutos/);
  await expect(page.locator('main')).not.toContainText(/preboda/i);
  expect(await page.locator('.timeline__item').count()).toBeGreaterThan(4);
});

test('preboda retirada: fuera del menú y sin página', async ({ page, isMobile }) => {
  const response = await page.goto('/preboda/');
  expect(response?.status()).toBe(404);
  await page.goto('/');
  await expect(page.locator('a[href*="preboda"], a[href*="pre-wedding"], a[href*="dugun-oncesi"]')).toHaveCount(0);
});

test('el gran día: sin dress code ni regalo; el dress code está en preguntas', async ({ page }) => {
  await page.goto('/el-gran-dia/');
  await expect(page.locator('main')).not.toContainText('Dress code');
  await expect(page.locator('#regalo, [data-gift]')).toHaveCount(0);
  await page.goto('/preguntas/');
  const dress = page.locator('#dress-code');
  await dress.locator('summary').click();
  await expect(dress).toContainText('Chicos: traje y corbata');
});

test('preboda y niños aparcados: ni en el formulario ni en preguntas', async ({ page }) => {
  await page.goto('/preguntas/');
  await expect(page.locator('#preboda')).toHaveCount(0);
  await expect(page.locator('.faq')).not.toContainText(/niños/i);
  await page.goto('/confirmar/');
  await expect(page.locator('[data-rsvp-form]')).toBeVisible();
  await expect(page.locator('input[name="hasChildren"], input[name="preboda"], [data-children]')).toHaveCount(0);
});

test('sin emojis: iconos de línea en todas las páginas (salvo los que piden los novios y los avatares del juego)', async ({ page }) => {
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2728}]/u;
  for (const path of ['/', '/el-gran-dia/', '/transporte/', '/regalo/', '/santander/', '/fotos/', '/preguntas/', '/confirmar/', '/juego/']) {
    await page.goto(path);
    const text = await page.evaluate(() => {
      // Fuera los emojis puestos a propósito: avatares del juego, la frase de la portada y el 🎁 del menú.
      const clone = document.body.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.emojis, .hero__tagline, .site-menu__emoji, script, style, template').forEach((n) => n.remove());
      return clone.textContent ?? '';
    });
    expect(text.match(emoji)?.[0], path).toBeUndefined();
  }
});

test('404 personalizada', async ({ page }) => {
  const response = await page.goto('/no-existe/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toContainText('playa');
});

test('idiomas: el selector lleva a la misma página en los otros idiomas', async ({ page }) => {
  await page.goto('/regalo/');
  // Los códigos de idioma están siempre a la vista en la cabecera (aria-label: nombre completo).
  await page.getByRole('link', { name: 'Català' }).first().click();
  await expect(page).toHaveURL(/\/ca\/regal\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
  await expect(page.locator('h1')).toContainText('Un detall');

  await page.getByRole('link', { name: 'English' }).first().click();
  await expect(page).toHaveURL(/\/en\/gift\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toContainText('A gift');

  await page.getByRole('link', { name: 'Türkçe' }).first().click();
  await expect(page).toHaveURL(/\/tr\/hediye\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page.locator('h1')).toContainText('Bir jest');

  await page.getByRole('link', { name: 'Castellano' }).first().click();
  await expect(page).toHaveURL(/\/regalo\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});


test('idiomas: hreflang en todas las versiones', async ({ page }) => {
  await page.goto('/ca/transport/');
  const alternates = page.locator('link[rel="alternate"][hreflang]');
  await expect(alternates).toHaveCount(5); // es, ca, en, tr, x-default
  await expect(page.locator('link[hreflang="es"]')).toHaveAttribute('href', /\/transporte\/$/);
  await expect(page.locator('link[hreflang="ca"]')).toHaveAttribute('href', /\/ca\/transport\/$/);
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', /\/en\/getting-there\/$/);
  await expect(page.locator('link[hreflang="tr"]')).toHaveAttribute('href', /\/tr\/ulasim\/$/);
});

test('vuelta a Santander a las 23:30 en toda la web; ningún 00:00', async ({ page }) => {
  await page.goto('/el-gran-dia/');
  await expect(page.locator('.timeline__item').last()).toContainText('23:30');
  await expect(page.locator('.timeline__item').last()).toContainText('Vuelta a Santander');
  for (const path of ['/', '/el-gran-dia/', '/transporte/', '/preguntas/']) {
    await page.goto(path);
    await expect(page.locator('main'), path).not.toContainText('00:00');
  }
  await page.goto('/transporte/');
  await expect(page.locator('.bus').last()).toContainText('23:30');
  await page.goto('/preguntas/');
  await page.locator('#autobuses summary').click();
  await expect(page.locator('#autobuses')).toContainText('A las 23:30 os devuelven al mismo punto.');
});
