/** Only use hop counts when the ingress path is fixed and direct access is restricted. */
export function configureTrustProxy(
  app: { set(name: string, value: number | boolean): unknown },
  configured?: string,
): void {
  const value = (configured ?? '1').trim().toLowerCase();
  if (value === 'false' || value === '0') {
    app.set('trust proxy', false);
    return;
  }
  if (value === 'true') {
    app.set('trust proxy', 1);
    return;
  }
  if (!/^[1-5]$/.test(value)) {
    throw new Error('TRUST_PROXY must be false, true, or a hop count from 0 to 5');
  }
  app.set('trust proxy', Number(value));
}
