(() => {
    const settings = document.currentScript.dataset;
    const measurementId = settings.measurementId;
    const disableKey = 'ga-disable-' + measurementId;
    const preferenceKey = 'wespi-analytics-consent';
    const panel = document.getElementById('cookie-instellingen');
    const opener = document.getElementById('cookie-instellingen-openen');
    const consent = {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
    };
    let tag;
    let configured = false;
    let preference = readPreference();
    let contactSuccess = settings.contactSuccess !== undefined && preference === 'granted';

    function readPreference() {
        try {
            return localStorage.getItem(preferenceKey);
        } catch {
            return null;
        }
    }

    function gtag() {
        window.dataLayer.push(arguments);
    }

    function configureTag() {
        if (preference !== 'granted' || configured) return;
        configured = true;
        gtag('consent', 'default', consent);
        gtag('consent', 'update', { analytics_storage: 'granted' });
        gtag('js', new Date());
        gtag('config', measurementId, {
            allow_google_signals: false,
            allow_ad_personalization_signals: false,
            send_page_view: settings.formResponse === undefined,
            cookie_domain: 'auto',
            cookie_flags: 'SameSite=Lax;Secure',
        });
        if (contactSuccess) {
            contactSuccess = false;
            gtag('event', 'generate_lead', { send_to: measurementId });
        }
    }

    function removeAnalyticsCookies() {
        const streamCookie = '_ga_' + measurementId.slice(2);
        for (const name of ['_ga', streamCookie]) {
            document.cookie = name + '=; Max-Age=0; Path=/; Secure';
            document.cookie = name + '=; Max-Age=0; Path=/; Secure; Domain=wespi.nl';
            document.cookie = name + '=; Max-Age=0; Path=/; Secure; Domain=' + location.hostname;
        }
    }

    function updateAnalytics() {
        const granted = preference === 'granted';
        window[disableKey] = !granted;
        if (!granted) {
            contactSuccess = false;
            if (configured) gtag('consent', 'update', consent);
            removeAnalyticsCookies();
        } else if (configured) {
            gtag('consent', 'update', { analytics_storage: 'granted' });
        } else if (tag?.dataset.loaded) {
            configureTag();
        } else if (!tag) {
            tag = document.createElement('script');
            tag.async = true;
            tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
            tag.addEventListener('load', () => {
                tag.dataset.loaded = 'true';
                configureTag();
            });
            tag.addEventListener('error', () => {
                tag.remove();
                tag = null;
            });
            document.head.append(tag);
        }
    }

    function showPanel(open) {
        panel.hidden = !open;
        opener.setAttribute('aria-expanded', String(open));
    }

    function choose(value) {
        try {
            localStorage.setItem(preferenceKey, value);
            preference = value;
        } catch {
            preference = 'denied';
        }
        updateAnalytics();
        showPanel(false);
        opener.focus({ preventScroll: true });
    }

    function syncPreference() {
        preference = readPreference();
        updateAnalytics();
        showPanel(preference !== 'granted' && preference !== 'denied');
    }

    opener.hidden = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    opener.addEventListener('click', () => {
        showPanel(panel.hidden || (preference !== 'granted' && preference !== 'denied'));
        if (!panel.hidden) document.getElementById('cookie-titel').focus();
    });
    panel.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && (preference === 'granted' || preference === 'denied')) {
            showPanel(false);
            opener.focus({ preventScroll: true });
        }
    });
    document.getElementById('cookies-weigeren').addEventListener('click', () => choose('denied'));
    document.getElementById('cookies-toestaan').addEventListener('click', () => choose('granted'));
    window.addEventListener('storage', (event) => {
        if (event.key === preferenceKey || event.key === null) syncPreference();
    });
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) syncPreference();
    });
    syncPreference();
})();
