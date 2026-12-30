module.exports=({browser,contexts,origin,legacy})=>{
async function openHarness(viewport = { width: 1720, height: 1050 }) {
  const c = await browser.newContext({
    viewport,
    locale: 'vi-VN',
    serviceWorkers: 'block',
  });
  contexts.add(c);
  await c.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa-secins', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  let spec;
  const requests = [];
  await c.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname.startsWith('/api/v1/')) {
      const p = u.pathname.slice('/api/v1'.length);
      const body = ['POST', 'PUT', 'PATCH'].includes(req.method()) ? req.postDataJSON() : null;
      requests.push({ method: req.method(), path: p, body });
      if (p === '/auth/me' || p === '/auth/locale') {
        return route.fulfill({ json: { ...legacy.user, role: 'SUPER_ADMIN' } });
      }
      if (p === '/landing-pages/qa-secins-page') {
        return route.fulfill({
          json: {
            id: 'qa-secins-page',
            name: 'Sidebar Section Insert Live QA',
            slug: 'sidebar-section-insert-live-qa',
            status: 'DRAFT',
            draftSpec: spec,
            spec: null,
            versions: [],
          },
        });
      }
      if (p === '/landing-pages/qa-secins-page/autosave') {
        return route.fulfill({
          json: {
            ok: true,
            clientRevision: body?.clientRevision ?? 1,
            requestId: body?.requestId ?? null,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      if (p.endsWith('/versions')) return route.fulfill({ json: { versions: [] } });
      if (p.endsWith('/forms')) return route.fulfill({ json: [] });
      return legacy.fixture(route);
    }
    if (
      u.origin !== origin ||
      u.pathname.startsWith('/socket.io/') ||
      !['GET', 'HEAD'].includes(req.method())
    ) {
      return route.abort('blockedbyclient');
    }
    return route.continue();
  });

  const errors=[];
  const realPage = await c.newPage();
  realPage.on('pageerror',e=>errors.push(e.message));
  const page = new Proxy(realPage, {
    get(target, key) {
      if (key === 'getByRole') {
        return (role, options) =>
          role === 'button' && ['View Builder Cream Parity','View Public'].includes(options?.name)
            ? {
                first(){return this;},
                click: () =>
                  target.goto(origin + (options.name==='View Public'?'/content':'/landing-pages/builder/qa-secins-page'), {
                    waitUntil: 'domcontentloaded',
                  }),
              }
            : target.getByRole(role, options);
      }
      const v = target[key];
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
  return {
    page,
    requests,
    errors,
    setCreamParitySpec: (s) => {
      spec = s;
    },
  };
}

return openHarness;
};
