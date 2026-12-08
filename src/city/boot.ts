import { CityCopy } from '../consts/CityView';
import { CityGame } from './CityGame';

const canvas = document.getElementById('neverquest-rpg') as HTMLCanvasElement | null;
const hud = document.getElementById('city-hud');
const mode = document.getElementById('city-mode');
const hint = document.getElementById('city-hint');

if (hud) {
	hud.hidden = false;
}

if (!canvas) {
	if (mode) {
		mode.textContent = CityCopy.WEBGL;
	}
} else {
	try {
		const game = new CityGame(canvas, { mode, hint });
		game.start();
		window.cityGame = game;
	} catch (error) {
		console.error(error);
		if (mode) {
			mode.textContent = CityCopy.WEBGL;
		}
	}
}
