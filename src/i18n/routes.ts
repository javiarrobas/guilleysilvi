import type { Locale } from './index';
import { withBase } from '../lib/url';

/** Páginas de la web. El orden es el del menú. */
export const pageKeys = [
  'home',
  'day',
  'transport',
  'santander',
  'photos',
  'gift',
  'faq',
  'rsvp',
  'quiz',
  'ranking',
] as const;
export type PageKey = (typeof pageKeys)[number];

/** Páginas del menú a pantalla completa (móvil): caben todas. El regalo, el cuarto (petición de los novios). */
export const navKeys: PageKey[] = ['day', 'transport', 'santander', 'gift', 'photos', 'quiz', 'faq'];

/** Emoji que acompaña a una sección en el menú desplegable (móvil). */
export const menuEmoji: Partial<Record<PageKey, string>> = { gift: '🎁' };

/**
 * Barra de navegación de escritorio: todo menos las preguntas frecuentes, que no caben;
 * quedan en el menú móvil y en el pie.
 */
export const desktopNavKeys: PageKey[] = navKeys.filter((key) => key !== 'faq');

/**
 * Rutas (slugs) por idioma. Las rutas de cada idioma solo funcionan cuando existan
 * los ficheros correspondientes en src/pages/<idioma>/.
 */
export const slugs: Record<Locale, Record<PageKey, string>> = {
  es: {
    home: '/',
    day: '/el-gran-dia/',
    transport: '/transporte/',
    santander: '/santander/',
    photos: '/fotos/',
    gift: '/regalo/',
    faq: '/preguntas/',
    rsvp: '/confirmar/',
    quiz: '/juego/',
    ranking: '/ranking/',
  },
  ca: {
    home: '/ca/',
    day: '/ca/el-gran-dia/',
    transport: '/ca/transport/',
    santander: '/ca/santander/',
    photos: '/ca/fotos/',
    gift: '/ca/regal/',
    faq: '/ca/preguntes/',
    rsvp: '/ca/confirmar/',
    quiz: '/ca/joc/',
    ranking: '/ca/ranquing/',
  },
  en: {
    home: '/en/',
    day: '/en/the-big-day/',
    transport: '/en/getting-there/',
    santander: '/en/santander/',
    photos: '/en/photos/',
    gift: '/en/gift/',
    faq: '/en/faq/',
    rsvp: '/en/rsvp/',
    quiz: '/en/quiz/',
    ranking: '/en/ranking/',
  },
  // Sin caracteres propios del turco en las URL: se comparten por WhatsApp.
  tr: {
    home: '/tr/',
    day: '/tr/buyuk-gun/',
    transport: '/tr/ulasim/',
    santander: '/tr/santander/',
    photos: '/tr/fotograflar/',
    gift: '/tr/hediye/',
    faq: '/tr/sss/',
    rsvp: '/tr/katilim/',
    quiz: '/tr/oyun/',
    ranking: '/tr/siralama/',
  },
};

/** URL final (con el prefijo de GitHub Pages si hace falta) de una página en un idioma. */
export function href(locale: Locale, page: PageKey): string {
  return withBase(slugs[locale][page]);
}
