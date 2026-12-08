import { CityPicture } from '../consts/CityView';

/** Whole-pixel scale that fits the internal picture on this window. */
export function pixelScale(viewWidth: number, viewHeight: number): number {
	const widthFit = Math.floor(viewWidth / CityPicture.WIDTH);
	const heightFit = Math.floor(viewHeight / CityPicture.HEIGHT);
	return Math.max(1, Math.min(widthFit, heightFit));
}
