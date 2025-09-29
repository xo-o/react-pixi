import * as PIXI from "pixi.js";

export class ImageManager extends Map<
  string,
  { sprite: PIXI.Sprite; transformer: Transformer }
> {

}