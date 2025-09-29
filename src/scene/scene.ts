import * as PIXI from 'pixi.js';
import { Transformer } from '@pixi-essentials/transformer';
import { state } from './state';

export interface SceneElement {
  id: string;
  type: 'text' | 'image' | 'video' | 'graphics';
  displayObject: PIXI.DisplayObject;
  metadata?: Record<string, any>;
}

export interface SceneOptions {
  width: number;
  height: number;
  backgroundColor?: number;
  antialias?: boolean;
}



export class Scene {
  public app: PIXI.Application;
  private elements: Map<string, SceneElement> = new Map();
  private transformer: Transformer | null = null;
  private selectedElement: SceneElement | null = null;
  private elementCounter = {
    text: 0,
    image: 0,
    video: 0,
    graphics: 0,
  };
  
  // Time tracking
  private startTime = 0;
  private pauseTime = 0;
  private animationFrameId: number | null = null;
  private timebase = 25; // fps

  constructor(options: SceneOptions) {
    this.app = new PIXI.Application({
      width: options.width,
      height: options.height,
      backgroundColor: options.backgroundColor || 0x000000,
      antialias: options.antialias ?? true,
    });

    this.setupStage();
  }

  private setupStage(): void {
    this.app.stage.sortableChildren = true;
    // this.app.stage.interactive = true;
    this.app.stage.eventMode = 'static';
  }

  public mount(container: HTMLDivElement): void {
    container.appendChild(this.app.view as HTMLCanvasElement);
  }

  public resize(width: number, height: number): void {
    this.app.renderer.resize(width, height);
  }

  public addText(
    text: string,
    options: {
      x?: number;
      y?: number;
      fontSize?: number;
      fontFamily?: string;
      color?: number;
      strokeColor?: number;
      strokeThickness?: number;
    } = {}
  ): string {
    const id = `text_${++this.elementCounter.text}`;
    
    const textObject = new PIXI.Text(text, {
      fontFamily: options.fontFamily || 'Arial',
      fontSize: options.fontSize || 24,
      fill: options.color || 0xffffff,
      stroke: options.strokeColor || 0x000000,
      strokeThickness: options.strokeThickness || 2,
    });

    // Center text if no position specified
    if (options.x === undefined || options.y === undefined) {
      textObject.x = (this.app.screen.width - textObject.width) / 2;
      textObject.y = (this.app.screen.height - textObject.height) / 2;
    } else {
      textObject.x = options.x;
      textObject.y = options.y;
    }

    textObject.eventMode = 'static';
    textObject.cursor = 'pointer';
    textObject.zIndex = 20;
    textObject.on('pointerdown', () => this.selectElement(id));

    const element: SceneElement = {
      id,
      type: 'text',
      displayObject: textObject,
      metadata: { text, ...options },
    };

    this.elements.set(id, element);
    this.app.stage.addChild(textObject);

    return id;
  }

  public addGraphics(
    options: {
      x?: number;
      y?: number;
      drawFunction: (graphics: PIXI.Graphics) => void;
    }
  ): string {
    const id = `graphics_${++this.elementCounter.graphics}`;
    
    const graphics = new PIXI.Graphics();
    
    // Apply draw function
    if (options.drawFunction) {
      options.drawFunction(graphics);
    }
    
    // Set position
    if (options.x !== undefined) graphics.x = options.x;
    if (options.y !== undefined) graphics.y = options.y;
    
    graphics.eventMode = 'static';
    graphics.cursor = 'pointer';
    graphics.zIndex = 1;
    graphics.on('pointerdown', () => this.selectElement(id));
    
    const element: SceneElement = {
      id,
      type: 'graphics',
      displayObject: graphics,
      metadata: { ...options },
    };
    
    this.elements.set(id, element);
    this.app.stage.addChild(graphics);
    
    return id;
  }

  public addImage(
    imageUrl: string,
    options: {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      fit?: 'contain' | 'cover' | 'fill';
    } = {}
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const id = `image_${++this.elementCounter.image}`;
      
      const image = new Image();
      image.crossOrigin = 'anonymous';
      
      image.onload = () => {
        const texture = PIXI.Texture.from(image);
        const sprite = new PIXI.Sprite(texture);

        // Apply sizing and positioning
        if (options.width && options.height) {
          sprite.width = options.width;
          sprite.height = options.height;
        } else {
          // Auto-fit to canvas with specified fit strategy
          const canvasWidth = this.app.screen.width;
          const canvasHeight = this.app.screen.height;
          const imageWidth = image.width;
          const imageHeight = image.height;

          let scale: number;
          if (options.fit === 'cover') {
            scale = Math.max(canvasWidth / imageWidth, canvasHeight / imageHeight);
          } else if (options.fit === 'fill') {
            scale = Math.max(canvasWidth / imageWidth, canvasHeight / imageHeight);
          } else {
            // Default: contain
            scale = Math.min(canvasWidth / imageWidth, canvasHeight / imageHeight);
          }

          sprite.scale.set(scale);
        }

        // Center if no position specified
        if (options.x === undefined || options.y === undefined) {
          sprite.x = (this.app.screen.width - sprite.width) / 2;
          sprite.y = (this.app.screen.height - sprite.height) / 2;
        } else {
          sprite.x = options.x;
          sprite.y = options.y;
        }

        sprite.eventMode = 'static';
        sprite.cursor = 'pointer';
        sprite.zIndex = 10 + this.elementCounter.image;
        sprite.on('pointerdown', () => this.selectElement(id));

        const element: SceneElement = {
          id,
          type: 'image',
          displayObject: sprite,
          metadata: { imageUrl, ...options },
        };

        this.elements.set(id, element);
        this.app.stage.addChild(sprite);

        resolve(id);
      };

      image.onerror = () => {
        console.warn('Failed to load image:', imageUrl);
        reject(new Error(`Failed to load image: ${imageUrl}`));
      };

      image.src = imageUrl;
    });
  }

  public async addVideo(
    videoUrl: string,
    options: {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      autoplay?: boolean;
    } = {}
  ): Promise<string> {
    try {
      const id = `video_${++this.elementCounter.video}`;
      
      const texture = await PIXI.Assets.load(videoUrl);
      const videoSprite = new PIXI.Sprite(texture);

      // Set dimensions
      videoSprite.width = options.width || 300;
      videoSprite.height = options.height || 200;

      // Center if no position specified
      if (options.x === undefined || options.y === undefined) {
        videoSprite.x = (this.app.screen.width - videoSprite.width) / 2;
        videoSprite.y = (this.app.screen.height - videoSprite.height) / 2;
      } else {
        videoSprite.x = options.x;
        videoSprite.y = options.y;
      }

      videoSprite.eventMode = 'static';
      videoSprite.cursor = 'pointer';
      videoSprite.zIndex = 30 + this.elementCounter.video;
      videoSprite.on('pointerdown', () => this.selectElement(id));

      const element: SceneElement = {
        id,
        type: 'video',
        displayObject: videoSprite,
        metadata: { videoUrl, ...options },
      };

      this.elements.set(id, element);
      this.app.stage.addChild(videoSprite);

      // Set duration from video if available
      const resource = texture.baseTexture.resource as any;
      if (resource.source && resource.source instanceof HTMLVideoElement) {
        const video = resource.source;
        video.addEventListener('loadedmetadata', () => {
          this.setTotalDuration(video.duration * 1000); // Convert to milliseconds
        });
      }

      // Autoplay if requested
      if (options.autoplay) {
        const resource = texture.baseTexture.resource as any;
        if (resource.source && resource.source instanceof HTMLVideoElement) {
          resource.source.play().catch((e: unknown) => console.warn('Failed to autoplay video:', e));
        }
      }

      return id;
    } catch (_error) {
      console.warn('Failed to load video:', videoUrl);
      throw new Error(`Failed to load video: ${videoUrl}`);
    }
  }

  public selectElement(elementId: string): void {
    const element = this.elements.get(elementId);
    if (!element) return;

    this.deselectAll();
    this.selectedElement = element;
    state.selectedElementId = elementId;

    // Create or update transformer
    if (!this.transformer) {
      this.transformer = new Transformer({
        rotateEnabled: true,
        boxRotationEnabled: false,  
        translateEnabled: true,
        scaleEnabled: true,
        group: [element.displayObject],
        stage: this.app.stage,
        wireframeStyle: {
          thickness: 1,
          color: 0xffffff,
        },
        handleStyle:{
            shape: "circle",
            outlineColor: 0xffffff,
            color: 0x000000,
            radius: 5,
        }
      });
      this.app.stage.addChild(this.transformer);
    } else {
      this.transformer.group = [element.displayObject];
    }

    this.transformer.zIndex = 1000;
  }

  public deselectAll(): void {
    if (this.transformer) {
      this.transformer.group = [];
    }
    this.selectedElement = null;
    state.selectedElementId = null;
  }

  public removeElement(elementId: string): boolean {
    const element = this.elements.get(elementId);
    if (!element) return false;

    // Remove from transformer if selected
    if (this.selectedElement?.id === elementId) {
      this.deselectAll();
    }

    // Remove from stage
    this.app.stage.removeChild(element.displayObject);
    
    // Clean up
    element.displayObject.destroy();
    this.elements.delete(elementId);

    return true;
  }

  public getElement(elementId: string): SceneElement | undefined {
    return this.elements.get(elementId);
  }

  public getAllElements(): SceneElement[] {
    return Array.from(this.elements.values());
  }

  public getSelectedElement(): SceneElement | null {
    return this.selectedElement;
  }

  public getIsPlaying(): boolean {
    return state.isPlaying;
  }

  public play(): void {
    state.isPlaying = true;
    this.startTime = performance.now() - this.pauseTime;
    
    // Start the animation loop
    this.startAnimationLoop();
    
    this.elements.forEach(element => {
      if (element.type === 'video') {
        const resource = (element.displayObject as PIXI.Sprite).texture.baseTexture.resource as any;
        if (resource.source && resource.source instanceof HTMLVideoElement) {
          resource.source.play().catch((e: unknown) => console.warn('Failed to play video:', e));
        }
      }
    });
  }

  public pause(): void {
    state.isPlaying = false;
    this.pauseTime = state.currentTime;
    
    // Stop the animation loop
    this.stopAnimationLoop();
    
    this.elements.forEach(element => {
      if (element.type === 'video') {
        const resource = (element.displayObject as PIXI.Sprite).texture.baseTexture.resource as any;
        if (resource.source && resource.source instanceof HTMLVideoElement) {
          resource.source.pause();
        }
      }
    });
  }

  private startAnimationLoop(): void {
    if (this.animationFrameId) return;
    
    const animate = () => {
      if (state.isPlaying) {
        state.currentTime = performance.now() - this.startTime;
        
        // Auto-pause when reaching max duration
        if (state.currentTime >= state.totalDuration) {
          this.pause();
          state.currentTime = state.totalDuration;
          return;
        }
        
        this.animationFrameId = requestAnimationFrame(animate);
      }
    };
    
    animate();
  }

  private stopAnimationLoop(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public getCurrentTime(): number {
    return state.currentTime;
  }

  public getCurrentTimeFormatted(): string {
    const time = state.currentTime;
    const seconds = Math.floor(time / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    const pad = (num: number) => num.toString().padStart(2, '0');
    
    if (hours > 0) {
      return `${pad(hours)}:${pad(minutes % 60)}:${pad(seconds % 60)}`;
    }
    return `${pad(minutes)}:${pad(seconds % 60)}`;
  }

  public getTotalDuration(): number {
    return state.totalDuration;
  }

  public getTotalDurationFormatted(): string {
    const time = state.totalDuration;
    const seconds = Math.floor(time / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    const pad = (num: number) => num.toString().padStart(2, '0');
    
    if (hours > 0) {
      return `${pad(hours)}:${pad(minutes % 60)}:${pad(seconds % 60)}`;
    }
    return `${pad(minutes)}:${pad(seconds % 60)}`;
  }

  public setTotalDuration(duration: number): void {
    state.totalDuration = duration;
  }



  public seekTo(time: number): void {
    state.currentTime = time;
    this.pauseTime = time;
    
    // Seek videos to the specified time
    this.elements.forEach(element => {
      if (element.type === 'video') {
        const resource = (element.displayObject as PIXI.Sprite).texture.baseTexture.resource as any;
        if (resource.source && resource.source instanceof HTMLVideoElement) {
          const video = resource.source;
          video.currentTime = time / 1000; // Convert from milliseconds to seconds
        }
      }
    });
  }

  public clear(): void {
    this.deselectAll();
    
    // Remove all elements
    this.elements.forEach(element => {
      element.displayObject.destroy();
    });
    
    this.elements.clear();
    this.elementCounter = { text: 0, image: 0, video: 0, graphics: 0 };
    
    // Reset time state
    state.currentTime = 0;
    this.pauseTime = 0;
    this.startTime = 0;
  }

  public destroy(): void {
    this.clear();
    this.stopAnimationLoop();
    if (this.transformer) {
      this.transformer.destroy();
      this.transformer = null;
    }
    this.app.destroy(true);
  }
}
