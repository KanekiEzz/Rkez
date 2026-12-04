import { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

const START_URL = 'https://www.instagram.com/';

// Change these two numbers if the cover hides the stories or the bottom bar
const COVER_TOP = 180;
const COVER_BOTTOM = 55;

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
    window.ReactNativeWebView.postMessage(home && feed && !busy ? 'cover' : 'nocover');
    if (/^\\/(reels|explore)(\\/|$)/.test(location.pathname)) {
      location.replace('/direct/inbox/');
    }
  }
  apply();
  setInterval(apply, 500);
})();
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

  // Load the photo chosen last time
  useEffect(() => {
    const saved = savedCovers()[0];
    if (saved) setPhoto(saved.uri);
  }, []);

  // Android back button goes back inside the page
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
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
          <WebView
            ref={web}
            source={{ uri: START_URL }}
            injectedJavaScript={FILTER}
            onMessage={(event) => setShowCover(event.nativeEvent.data === 'cover')}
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
              {photo && <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} />}
              <Pressable style={styles.button} onPress={choosePhoto}>
                <Text style={styles.buttonText}>{photo ? 'Beddel tswira' : 'Khtar tswira'}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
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