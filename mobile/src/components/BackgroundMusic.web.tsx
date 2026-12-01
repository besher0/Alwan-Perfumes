import {useEffect} from 'react';
import {Asset} from 'expo-asset';

// Browsers may block autoplay. Retry playback on the first permitted user gesture.
export function BackgroundMusic(){
  useEffect(()=>{
    const source=Asset.fromModule(require('../assets/audio/background.mp3'));
    const player=new Audio(source.uri);
    player.loop=true;player.volume=0.25;
    let active=true;
    const play=()=>{if(active&&!document.hidden)void player.play().catch(()=>{})};
    const sync=()=>{if(document.hidden)player.pause();else play()};
    window.addEventListener('pointerdown',play);
    window.addEventListener('keydown',play);
    document.addEventListener('visibilitychange',sync);
    play();
    return ()=>{
      active=false;player.pause();player.removeAttribute('src');player.load();
      window.removeEventListener('pointerdown',play);
      window.removeEventListener('keydown',play);
      document.removeEventListener('visibilitychange',sync);
    };
  },[]);
  return null;
}
