// Firebase Analytics: page views, plus a few game events through window.trackEvent(name, params). It loads from
// Google's CDN, as the game has no build step, and only on the deployed game, not while developing locally or when
// the game is opened as a file. If it can't load (an ad blocker, say), trackEvent is never set and the game carries
// on without it. The config below identifies the Firebase project; it isn't a secret.
const SDK = 'https://www.gstatic.com/firebasejs/12.6.0/';
const firebaseConfig = {
  apiKey: 'AIzaSyDsRj4dtEllt3hT2wWnXH-SA39kC4TuZMo',
  authDomain: 'gen-lang-client-0668138382.firebaseapp.com',
  projectId: 'gen-lang-client-0668138382',
  storageBucket: 'gen-lang-client-0668138382.firebasestorage.app',
  messagingSenderId: '369394585844',
  appId: '1:369394585844:web:9efb22fba3783ee1fa4ea1',
  measurementId: 'G-EFQY54BL8V',
};

const local = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if (!local) {
  try {
    // fetched only here, so local play doesn't download the SDK at all
    const [{ initializeApp }, { getAnalytics, isSupported, logEvent }] = await Promise.all([
      import(/* @vite-ignore */ SDK + 'firebase-app.js'),
      import(/* @vite-ignore */ SDK + 'firebase-analytics.js'),
    ]);
    if (await isSupported()) {
      const analytics = getAnalytics(initializeApp(firebaseConfig));
      window.trackEvent = (name, params) => logEvent(analytics, name, params);
    }
  } catch (e) {
    /* analytics blocked or offline */
  }
}
