import React from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {I18nProvider} from '/workspace/apps/web/src/i18n/i18n-provider';
import {LandingPageBuilder} from '/workspace/apps/web/src/components/landing-pages/landing-page-builder';
const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={client}><I18nProvider><div style={{height:'100vh',display:'flex',flexDirection:'column'}}><LandingPageBuilder pageId="cro-isolated-copy" /></div></I18nProvider></QueryClientProvider>);
