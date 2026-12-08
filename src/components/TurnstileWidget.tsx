import { useEffect, useRef, useState } from 'react';

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onExpire: () => void;
  onError: () => void;
}

type TurnstileApi = {
  render: (element: HTMLElement, options: { sitekey: string; callback: (token: string) => void; 'expired-callback': () => void; 'error-callback': () => void; theme?: 'light' | 'dark' | 'auto' }) => string;
  remove: (widgetId: string) => void;
  reset: (widgetId: string) => void;
};

declare global {
  interface Window { turnstile?: TurnstileApi }
}

const scriptUrl = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export default function TurnstileWidget({ onVerify, onExpire, onError }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onVerify, onExpire, onError });
  const [siteKey, setSiteKey] = useState('');
  const [configLoaded, setConfigLoaded] = useState(false);
  callbacksRef.current = { onVerify, onExpire, onError };

  useEffect(() => {
    let active = true;
    fetch('/api/public-config')
      .then(response => response.ok ? response.json() : Promise.reject(new Error('Public config unavailable')))
      .then(config => { if (active) setSiteKey(config.turnstileSiteKey || ''); })
      .catch(() => { if (active) setSiteKey(''); })
      .finally(() => { if (active) setConfigLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    let widgetId: string | undefined;
    let script: HTMLScriptElement | undefined;
    let cancelled = false;

    const render = () => {
      if (!cancelled && window.turnstile && containerRef.current && !widgetId) {
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'light',
          callback: token => callbacksRef.current.onVerify(token),
          'expired-callback': () => {
            callbacksRef.current.onExpire();
            if (widgetId) window.turnstile?.reset(widgetId);
          },
          'error-callback': () => callbacksRef.current.onError(),
        });
      }
    };

    if (window.turnstile) render();
    else {
      script = document.querySelector<HTMLScriptElement>(`script[src="${scriptUrl}"]`) ?? undefined;
      if (!script) {
        script = document.createElement('script');
        script.src = scriptUrl;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', render);
    }

    return () => {
      cancelled = true;
      script?.removeEventListener('load', render);
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [siteKey]);

  if (!configLoaded) return <p role="status" className="text-xs text-stone-500">Loading CAPTCHA…</p>;
  if (!siteKey) return <p role="alert" className="text-xs text-amber-700">CAPTCHA is not configured. Add Turnstile site and secret keys to the server environment.</p>;
  return <div ref={containerRef} />;
}
