/**
 * Boots the night-street view.
 * The Phaser RPG stays available at ?rpg=1.
 */

import { CityCopy } from './consts/CityView';

const useRPG = new URLSearchParams(window.location.search).get(CityCopy.RPG_QUERY) === '1';

if (useRPG) {
	void import('./phaserApp');
} else {
	void import('./city/boot');
}
