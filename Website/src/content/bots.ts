/**
 * Keeps known bots and automated browsers out of the visit counters (visits.ts). Crawlers that run
 * JavaScript otherwise count like people, and usually as a new visitor on every page, because they
 * start with an empty browser each time.
 *
 * This catches bots that identify themselves and browsers driven by automation tools. A bot that
 * copies a normal browser exactly can't be told apart here, so a few still get counted.
 */

/** The day bots stopped being counted. Totals from before it can't be corrected (counters only go up). */
export const BOTS_FILTERED_SINCE = '17 December 2026';
/** Shown wherever the totals are. */
export const BOTS_NOTE = `Known bots are filtered out since ${BOTS_FILTERED_SINCE}; earlier counts include bot visits.`;

const BOT_UA = new RegExp(
  [
    'bot', 'crawl', 'spider', 'slurp', 'scrap', 'headless', 'phantomjs', 'puppeteer', 'playwright', 'selenium', 'cypress',
    'lighthouse', 'pagespeed', 'gtmetrix', 'pingdom', 'uptime', 'statuscake', 'monitoring',
    'facebookexternalhit', 'meta-external', 'whatsapp/', 'embedly', 'quora link preview', 'vkshare', 'skypeuripreview',
    'google-inspectiontool', 'googleother', 'google-read-aloud', 'mediapartners-google', 'apis-google', 'feedfetcher', 'bingpreview',
    'chatgpt-user', 'claude-user', 'perplexity-user', 'bytespider', 'archive\\.org', 'vercel-screenshot', 'vercelbot',
    'python', 'curl/', 'wget', 'axios', 'node-fetch', 'okhttp', 'go-http-client', 'java/', 'libwww',
  ].join('|'),
  'i',
);

/** Whether a user agent string names a bot. Cubot is a real Android phone brand, not a bot. */
export const isBotUserAgent = (ua: string) => !ua || BOT_UA.test(ua.replace(/cubot/gi, ''));

function detect(): boolean {
  if (typeof navigator === 'undefined') return true;
  // Set by every browser that is being driven by an automation tool.
  if (navigator.webdriver) return true;
  if (isBotUserAgent(navigator.userAgent)) return true;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands ?? [];
  if (brands.some((b) => /headless/i.test(b.brand))) return true;
  // People's browsers always have a language; bare automated ones often don't.
  return !navigator.language && !navigator.languages?.length;
}

let result: boolean | undefined;
/** Whether this browser is a known bot or is automated (worked out once per page load). */
export const isBot = () => (result ??= detect());
