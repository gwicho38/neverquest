/**
 * Meshes for the district already described by City.ts.
 * Centers use the same edges the simulation collides with.
 */

import { CITY, CITY_BUILDINGS } from '../consts/City';
import { CityDash, CityLamp, CitySkyline, CityWindow } from '../consts/CityView';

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

export interface FacadeWindow {
	x: number;
	y: number;
	z: number;
	yaw: number;
	lit: boolean;
}

/** Panes sit on the wall face. Lit and dark panes share one grid. */
export function facadeWindows(): FacadeWindow[] {
	const windows: FacadeWindow[] = [];
	for (const box of buildingBoxes()) {
		const halfW = box.w / 2;
		const halfD = box.d / 2;
		const proud = CityWindow.D / 2;
		for (let floor = 0; CityWindow.SILL + floor * CityWindow.FLOOR + CityWindow.H < box.h; floor++) {
			const y = CityWindow.SILL + floor * CityWindow.FLOOR;
			let column = 0;
			for (const along of paneStops(box.w)) {
				const lit = (column + floor) % CityWindow.LIT_EVERY === 0;
				windows.push({ x: box.x + along, y, z: box.z + halfD + proud, yaw: 0, lit });
				windows.push({ x: box.x + along, y, z: box.z - halfD - proud, yaw: 0, lit });
				column += 1;
			}
			column = 0;
			for (const along of paneStops(box.d)) {
				const lit = (column + floor) % CityWindow.LIT_EVERY === 0;
				windows.push({ x: box.x + halfW + proud, y, z: box.z + along, yaw: Math.PI / 2, lit });
				windows.push({ x: box.x - halfW - proud, y, z: box.z + along, yaw: -Math.PI / 2, lit });
				column += 1;
			}
		}
	}
	return windows;
}

function paneStops(span: number): number[] {
	const stops: number[] = [];
	for (let cursor = -span / 2 + CityWindow.GAP; cursor <= span / 2 - CityWindow.GAP; cursor += CityWindow.GAP) {
		stops.push(cursor);
	}
	return stops;
}

/** Center dashes. They skip the sidewalk crossing at each intersection. */
export function laneDashes(): RoadStrip[] {
	const dashes: RoadStrip[] = [];
	const crossing = CITY.sidewalkWidth / 2;
	for (const x of CITY.roadsX) {
		for (let z = CityDash.LENGTH; z < CITY.height; z += CityDash.GAP) {
			if (CITY.roadsY.some((road) => Math.abs(road - z) < crossing)) continue;
			dashes.push({ x, z, w: CityDash.WIDTH, d: CityDash.LENGTH });
		}
	}
	for (const y of CITY.roadsY) {
		for (let x = CityDash.LENGTH; x < CITY.width; x += CityDash.GAP) {
			if (CITY.roadsX.some((road) => Math.abs(road - x) < crossing)) continue;
			dashes.push({ x, z: y, w: CityDash.LENGTH, d: CityDash.WIDTH });
		}
	}
	return dashes;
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
