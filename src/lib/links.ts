// Public pages the app links to. EXPO_PUBLIC_* variables override them at build time.
const DOCS = 'https://github.com/matteoblandino2004/travel/blob/claude/brave-fermat-u8etmx/docs';

export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? `${DOCS}/privacy.md`;
export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? `${DOCS}/terms.md`;
export const SUPPORT_URL = `${DOCS}/support.md`;
