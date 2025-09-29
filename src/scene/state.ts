import { proxy, subscribe } from 'valtio';

// Reactive state for the scene
export const state = proxy({
    isPlaying: false,
    currentTime: 0,
    totalDuration: 5000, // 5 seconds in milliseconds
    selectedElementId: null as string | null,
  });