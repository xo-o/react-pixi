import { useEffect, useRef, useCallback } from 'react';
import { Scene, state } from './scene';
import { Button } from './components/ui/button';
import { Slider } from './components/ui/slider';
import { useSnapshot } from 'valtio';
import {
  ImageIcon,
  MenuIcon,
  PauseIcon,
  PlayIcon,
  TypeIcon,
  VideoIcon,
} from 'lucide-react';

// Helper function to format time in MM:SS format
const formatTime = (timeMs: number): string => {
  const seconds = Math.floor(timeMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

const imageUrl =
  'https://images.pexels.com/photos/33528753/pexels-photo-33528753.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940';
const videoUrl = 'https://pixijs.com/assets/video.mp4';

function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);

  // Use reactive state from Valtio
  const snap = useSnapshot(state);

  const resizeCanvas = useCallback(() => {
    if (!sceneRef.current || !containerRef.current) return;

    const container = containerRef.current;
    const containerWidth = container.clientWidth - 120; // 60px spacing on each side
    const containerHeight = container.clientHeight - 200; // 80px for control panel + 60px top + 60px bottom

    // Calculate 16:9 aspect ratio dimensions
    const aspectRatio = 16 / 9;
    let canvasWidth: number, canvasHeight: number;

    if (containerWidth / containerHeight > aspectRatio) {
      // Container is wider than 16:9, fit to height
      canvasHeight = containerHeight;
      canvasWidth = containerHeight * aspectRatio;
    } else {
      // Container is taller than 16:9, fit to width
      canvasWidth = containerWidth;
      canvasHeight = containerWidth / aspectRatio;
    }

    // Resize the scene
    sceneRef.current.resize(canvasWidth, canvasHeight);

    // Center the canvas in the container
    const canvas = sceneRef.current.app.view as HTMLCanvasElement;
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;
    canvas.style.margin = 'auto';
  }, []);

  const addText = () => {
    if (!sceneRef.current) return;

    sceneRef.current.addText(`Text onlt`, {
      fontSize: 24,
      color: 0xffffff,
      strokeColor: 0x000000,
      strokeThickness: 2,
    });
  };

  const addImage = async () => {
    if (!sceneRef.current) return;

    try {
      await sceneRef.current.addImage(imageUrl, {
        fit: 'contain',
      });
    } catch (_err) {
      console.warn('Failed to add image');
    }
  };

  const addVideo = async () => {
    if (!sceneRef.current) return;

    try {
      await sceneRef.current.addVideo(videoUrl, {
        width: 300,
        height: 200,
      });
    } catch (_err) {
      console.warn('Failed to add video');
    }
  };

  // Control video playback
  useEffect(() => {
    if (!sceneRef.current) return;

    if (snap.isPlaying) {
      sceneRef.current.play();
    } else {
      sceneRef.current.pause();
    }
  }, [snap.isPlaying]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Create scene
    sceneRef.current = new Scene({
      width: 800,
      height: 450,
      backgroundColor: 0x000000,
    });

    // Mount scene to container
    sceneRef.current.mount(containerRef.current);

    // Add stage click handler to deselect elements
    sceneRef.current.app.stage.on('pointerdown', (event) => {
      if (event.target === sceneRef.current?.app.stage) {
        sceneRef.current.deselectAll();
      }
    });

    // Add initial graphics
    sceneRef.current.addGraphics({
      x: 100,
      y: 100,
      drawFunction: (graphics) => {
        graphics.beginFill(0xff0000);
        graphics.drawCircle(0, 0, 50);
        graphics.endFill();
      },
    });

    // Initial resize
    resizeCanvas();

    // Add resize listener
    window.addEventListener('resize', resizeCanvas);

    // Cleanup function
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (sceneRef.current) {
        sceneRef.current.destroy();
      }
    };
  }, [resizeCanvas]);

  return (
    <div className="flex flex-col h-screen">
      <div className="h-16 border-b flex justify-between px-4">
        <div className="flex items-center gap-2">
          <Button variant={'ghost'} onClick={() => {}}>
            <MenuIcon className="w-4 h-4" />
          </Button>
          <Button variant={'ghost'} onClick={addText}>
            <TypeIcon className="w-4 h-4" />
          </Button>

          <Button variant={'ghost'} onClick={addImage}>
            <ImageIcon className="w-4 h-4" />
          </Button>

          <Button variant={'ghost'} onClick={addVideo}>
            <VideoIcon className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button>Export</Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 bg-zinc-900/40 flex items-center justify-center"
      />

      <div className="h-16 flex items-center gap-4 px-4">
        <Button
          onClick={() => {
            if (sceneRef.current) {
              if (snap.isPlaying) {
                sceneRef.current.pause();
              } else {
                sceneRef.current.play();
              }
            }
          }}
        >
          {snap.isPlaying ? (
            <PauseIcon className="w-4 h-4" />
          ) : (
            <PlayIcon className="w-4 h-4" />
          )}
        </Button>

        <div className="flex-1 flex items-center gap-2">
          <div className="text-sm text-gray-400 font-mono min-w-[60px]">
            {snap.currentTime ? formatTime(snap.currentTime) : '00:00'}
          </div>
          <Slider
            value={[snap.currentTime]}
            max={snap.totalDuration}
            step={100}
            onValueChange={(value) => {
              if (sceneRef.current && value[0] !== undefined) {
                sceneRef.current.seekTo(value[0]);
              }
            }}
            className="flex-1"
          />
          <div className="text-sm text-gray-400 font-mono min-w-[60px]">
            {sceneRef.current?.getTotalDurationFormatted() || '00:00'}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
