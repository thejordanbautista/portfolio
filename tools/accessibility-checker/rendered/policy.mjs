// Shared by the form, the API and the isolated browser's request handler.
export function publicUrl(value, resource = false) {
  if (typeof value !== 'string') return null;
  const input = value.trim();
  if (!input || input.length > (resource ? 8192 : 2048) || /[\s\\]/.test(input)) return null;
  if (!resource && /[?#]/.test(input)) return null;
  try {
    const url = new URL(/^[a-z][\w+.-]*:/i.test(input) ? input : 'https://' + input);
    const host = url.hostname;
    if (
      url.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password ||
      !/^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z][a-z\d-]+$/.test(host) ||
      /\.(localhost|internal|local|lan|test|invalid|example|home|arpa|onion)$/.test(host)
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}
