import { Ionicons } from '@expo/vector-icons';
import { useMemo, useRef } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { WebView } from 'react-native-webview';

/**
 * Full-screen image viewer with pinch-to-zoom. Uses a WebView because it gives native-quality
 * pinch/pan zoom on Android without extra gesture libraries. Swipe down to close.
 */
export function Lightbox({ uri, title, visible, onClose }: { uri: string; title: string; visible: boolean; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const translateY = useRef(new Animated.Value(0)).current;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 12 && Math.abs(g.dx) < 20,
        onPanResponderMove: (_, g) => g.dy > 0 && translateY.setValue(g.dy),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 120) onClose();
          Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [onClose, translateY],
  );

  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes">
<style>html,body{margin:0;height:100%;background:#000;display:flex;align-items:center;justify-content:center}img{max-width:100%;max-height:100%;object-fit:contain}</style>
</head><body><img src="${uri}" alt=""></body></html>`;

  return (
    <Modal visible={visible} onRequestClose={onClose} animationType="fade" statusBarTranslucent>
      <Animated.View
        style={[styles.root, { opacity: translateY.interpolate({ inputRange: [0, height / 2], outputRange: [1, 0.4] }), transform: [{ translateY }] }]}
      >
        <WebView source={{ html }} style={styles.web} scalesPageToFit setBuiltInZoomControls={false} originWhitelist={['*']} />
        <Animated.View style={styles.header} {...pan.panHandlers}>
          <Text numberOfLines={1} style={styles.title}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>
        </Animated.View>
        <Text style={styles.hint}>Pinch to zoom · swipe down on the title to close</Text>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  web: { flex: 1, backgroundColor: '#000' },
  header: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 48, paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  title: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '700' },
  close: { padding: 4 },
  hint: { position: 'absolute', bottom: 28, alignSelf: 'center', color: 'rgba(255,255,255,0.7)', fontSize: 12 },
});
