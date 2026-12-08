/**
 * Meshes for the district already described by City.ts.
 * Centers use the same edges the simulation collides with.
 */

import { CITY, CITY_BUILDINGS } from '../consts/City';
import { CityLamp, CitySkyline } from '../consts/CityView';

export interface DistrictBox {
	name: string;
	color: number;
	x: number;
	z: number;
	w: number;
	d: number;
	h: number;
}

export interface RoadStrip {
	x: number;
	z: number;
	w: number;
	d: number;
}

export function buildingBoxes(): DistrictBox[] {
	return CITY_BUILDINGS.map((building, index) => ({
		name: building.name,
		color: building.color,
		x: building.x + building.width / 2,
		z: building.y + building.height / 2,
		w: building.width,
		d: building.height,
		h: CitySkyline.BASE + (index % CitySkyline.STEPS) * CitySkyline.RISE,
	}));
}

export function roadStrips(): { sidewalks: RoadStrip[]; streets: RoadStrip[] } {
	const sidewalks: RoadStrip[] = [];
	const streets: RoadStrip[] = [];
	const midX = CITY.width / 2;
	const midZ = CITY.height / 2;
	for (const x of CITY.roadsX) {
		sidewalks.push({ x, z: midZ, w: CITY.sidewalkWidth, d: CITY.height });
		streets.push({ x, z: midZ, w: CITY.roadWidth, d: CITY.height });
	}
	for (const y of CITY.roadsY) {
		sidewalks.push({ x: midX, z: y, w: CITY.width, d: CITY.sidewalkWidth });
		streets.push({ x: midX, z: y, w: CITY.width, d: CITY.roadWidth });
	}
	return { sidewalks, streets };
}

/** Sidewalk corners. Offset on both axes so a lamp is not standing in the asphalt. */
export function lampPosts(): Array<{ x: number; z: number }> {
	const out = CITY.roadWidth / 2 + CityLamp.CURB;
	const posts: Array<{ x: number; z: number }> = [];
	for (const x of CITY.roadsX) {
		for (const y of CITY.roadsY) {
			posts.push({ x: x + out, z: y + out });
			posts.push({ x: x - out, z: y - out });
		}
	}
	return posts;
}
