export const countWords = (text: string) => text.trim().split(/\s+/u).filter(Boolean).length;

export const checkpointTarget = (url: string) => {
  const target = url.slice(url.indexOf('#') + 1).replace(/^expiry:/, '');
  try {
    const parsed = new URL(target);
    if (['http:', 'https:'].includes(parsed.protocol)) return parsed.href;
  } catch { /* invalid target */ }
  return undefined;
};
