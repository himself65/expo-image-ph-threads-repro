import { Image } from 'expo-image';
import * as MediaLibrary from 'expo-media-library/legacy';
import { requireNativeModule } from 'expo';
import { useEffect, useRef, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';

const PoolProbe = requireNativeModule<{
  start(): void;
  stop(): { longestWaitMs: number; mostThreads: number };
}>('PoolProbe');

const TILES = 24;
const RESIZES = 60;
const AUTORUN = process.env.EXPO_PUBLIC_AUTORUN === '1';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function App() {
  const [photos, setPhotos] = useState<string[]>([]);
  const [size, setSize] = useState(60);
  const [result, setResult] = useState('Not run yet');
  const loaded = useRef(new Set<string>());

  async function run() {
    const { granted } = await MediaLibrary.requestPermissionsAsync();
    if (!granted) return setResult('Allow access to all photos first');
    const { assets } = await MediaLibrary.getAssetsAsync({ first: TILES });
    setResult('Running');
    loaded.current.clear();
    PoolProbe.start();
    // Tiles whose size changes while they load, as in a rotation or a fold.
    setPhotos(assets.map((asset) => asset.uri));
    for (let i = 0; i < RESIZES; i++) {
      setSize(50 + (i % 20));
      await pause(16);
    }
    await pause(1500);
    const { longestWaitMs, mostThreads } = PoolProbe.stop();
    setResult(
      `${loaded.current.size} of ${assets.length} photos loaded, ${RESIZES} resizes: longest wait ${longestWaitMs.toFixed(0)} ms, most threads ${mostThreads}`
    );
  }

  useEffect(() => {
    if (AUTORUN) setTimeout(run, 1000);
  }, []);

  return (
    <View style={styles.screen}>
      <Button title="Run" onPress={run} />
      <Text testID="result">{result}</Text>
      <View style={styles.grid}>
        {photos.map((uri) => (
          <Image
            key={uri}
            source={uri}
            cachePolicy="none"
            onLoad={() => loaded.current.add(uri)}
            style={{ width: size, height: size }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 80, paddingHorizontal: 16, gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
});
