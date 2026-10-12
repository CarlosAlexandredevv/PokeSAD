export function withVerifyFullSsl(url: string | undefined) {
  if (!url) return url;
  return url.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}
