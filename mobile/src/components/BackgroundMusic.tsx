import { useEffect } from 'react';
import { AppState } from 'react-native';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';

// Mounted only in the authenticated workspace; never remounted on page changes.
export function BackgroundMusic() {
  const player = useAudioPlayer(require('../assets/audio/background.mp3'));

  useEffect(() => {
    let mounted = true;
    let configured = false;
    const syncPlayback = () => {
      if (!mounted || !configured) return;
      try {
        if (AppState.currentState === 'active') player.play();
        else player.pause();
      } catch (error) {
        console.warn('Background music playback:', error);
      }
    };
    const subscription = AppState.addEventListener('change', syncPlayback);
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    }).then(() => {
      if (!mounted) return;
      player.loop = true;
      player.volume = 0.25;
      configured = true;
      syncPlayback();
    }).catch(error => console.warn('Background music setup:', error));

    return () => {
      mounted = false;
      subscription.remove();
      try { player.pause(); } catch { /* The hook releases the native player. */ }
    };
  }, [player]);

  return null;
}
