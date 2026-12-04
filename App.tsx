import { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

const RKEZ = require('./assets/rkez-cover.png');
const FULL = { width: '100%', height: '100%' } as const;

const START_URL = 'https://www.instagram.com/direct/inbox/';

// Change these two numbers if the cover hides the stories or the bottom bar
const COVER_TOP = 180;
const COVER_BOTTOM = 55;

// Stories bar above the messages: change if the circles are cut
const STRIP_HEIGHT = 115; // height of the bar
const STRIP_OFFSET = 60; // how much of the top of Home to cut off

// Hides Reels/Explore buttons and home posts, and tells the app which page is open
const FILTER = `
(function () {
  if (!/(^|\\.)instagram\\.com$/.test(location.hostname)) return;
  var style = document.createElement('style');
  style.textContent =
    'a[href^="/reels"], a[href^="/explore"] { display: none !important; }' +
    'html.on-home article { visibility: hidden !important; pointer-events: none !important; }';
  function apply() {
    if (!document.documentElement) return;
    if (!style.isConnected) document.documentElement.appendChild(style);
    var home = location.pathname === '/';
    document.documentElement.classList.toggle('on-home', home);
    // cover only when the feed is there: not on login, "save your info" or popups
    var feed = !!document.querySelector('article');
    var busy = !!document.querySelector('input[type="password"], [role="dialog"]');
    window.ReactNativeWebView.postMessage(
      JSON.stringify({ path: location.pathname, cover: home && feed && !busy })
    );
    // hide the "New posts" button
    if (home) {
      document.querySelectorAll('button, [role="button"]').forEach(function (el) {
        if (/^(new posts|nouvelles publications|منشورات جديدة)$/i.test(el.textContent.trim())) {
          el.style.setProperty('display', 'none', 'important');
        }
      });
    }
    if (/^\\/(reels|explore)(\\/|$)/.test(location.pathname)) {
      location.replace('/direct/inbox/');
    }
  }
  apply();
  setInterval(apply, 500);
})();
true;
`;

// The stories bar may only show Home and stories
const STRIP_FILTER = FILTER + `
setInterval(function () {
  if (!/^\\/($|stories\\/|accounts\\/)/.test(location.pathname)) location.replace('/');
}, 500);
true;
`;

function isAllowed(url: string) {
  if (url === 'about:blank') return true;
  const match = url.match(/^https:\/\/([^\/?#]+)([^?#]*)/);
  if (!match) return false;
  const [, host, path] = match;
  if (!/(^|\.)(instagram\.com|facebook\.com)$/.test(host)) return false;
  return !/^\/(reels|explore)(\/|$)/.test(path);
}

function savedCovers() {
  return new Directory(Paths.document)
    .list()
    .filter((item): item is File => item instanceof File && item.name.startsWith('cover-'));
}

export default function App() {
  const web = useRef<WebView>(null);
  const canGoBack = useRef(false);
  const [showCover, setShowCover] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const strip = useRef<WebView>(null);
  const [path, setPath] = useState('');
  const [stripPath, setStripPath] = useState('/');
  const [loadStrip, setLoadStrip] = useState(false);
  const onInbox = path.startsWith('/direct/inbox');
  const watching = onInbox && stripPath.startsWith('/stories/');
  const watchingRef = useRef(false);
  watchingRef.current = watching;

  // Rkez photo on the whole screen for 2 seconds when the app opens
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setIntro(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  // Load the photo chosen last time
  useEffect(() => {
    const saved = savedCovers()[0];
    if (saved) setPhoto(saved.uri);
  }, []);

  // Android back button goes back inside the page
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (watchingRef.current) {
        strip.current?.goBack();
        return true;
      }
      if (!canGoBack.current) return false;
      web.current?.goBack();
      return true;
    });
    return () => sub.remove();
  }, []);

  async function choosePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
    if (result.canceled) return;
    const old = savedCovers();
    const target = new File(Paths.document, `cover-${Date.now()}.jpg`);
    await new File(result.assets[0].uri).copy(target);
    old.forEach((file) => file.delete());
    setPhoto(target.uri);
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <View style={styles.screen}>
          {loadStrip && (
            <View style={watching ? styles.storyFull : [styles.strip, !onInbox && styles.hidden]}>
              <View style={watching ? StyleSheet.absoluteFill : styles.stripPage}>
                <WebView
                  ref={strip}
                  source={{ uri: 'https://www.instagram.com/' }}
                  injectedJavaScript={STRIP_FILTER}
                  onMessage={(event) => setStripPath(JSON.parse(event.nativeEvent.data).path)}
                  onShouldStartLoadWithRequest={(req) => isAllowed(req.url)}
                  scrollEnabled={watching}
                  allowsInlineMediaPlayback
                  sharedCookiesEnabled
                />
              </View>
            </View>
          )}
          <WebView
            ref={web}
            source={{ uri: START_URL }}
            injectedJavaScript={FILTER}
            onMessage={(event) => {
              const page = JSON.parse(event.nativeEvent.data);
              setShowCover(page.cover);
              setPath(page.path);
              // load the stories bar only once logged in and on the messages page
              if (page.path.startsWith('/direct/inbox')) setLoadStrip(true);
            }}
            allowsInlineMediaPlayback
            onShouldStartLoadWithRequest={(req) => isAllowed(req.url)}
            onNavigationStateChange={(nav) => {
              canGoBack.current = nav.canGoBack;
            }}
            sharedCookiesEnabled
            allowsBackForwardNavigationGestures
          />
          {showCover && (
            // This view sits above the posts and catches every touch
            <View style={styles.cover}>
              <Image source={photo ? { uri: photo } : RKEZ} style={[StyleSheet.absoluteFill, FULL]} />
              <Pressable style={styles.button} onPress={choosePhoto}>
                <Text style={styles.buttonText}>{photo ? 'Beddel tswira' : 'Khtar tswira'}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </SafeAreaView>
      {intro && <Image source={RKEZ} style={[StyleSheet.absoluteFill, FULL]} />}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  strip: { height: STRIP_HEIGHT, overflow: 'hidden' },
  stripPage: { position: 'absolute', left: 0, right: 0, top: -STRIP_OFFSET, height: 600 },
  hidden: { height: 0 },
  storyFull: { ...StyleSheet.absoluteFill, zIndex: 10, backgroundColor: '#000' },
  cover: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: COVER_TOP,
    bottom: COVER_BOTTOM,
    backgroundColor: '#fff',
    justifyContent: 'flex-end',
    alignItems: 'center',
    overflow: 'hidden',
  },
  button: { backgroundColor: '#000a', borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, marginBottom: 16 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
