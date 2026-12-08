/**
 * Presentation values for the Three.js night view.
 * Gameplay numbers stay in City.ts. This file is only the picture, lights, and mesh sizes.
 */

export const CityPicture = {
	WIDTH: 480,
	HEIGHT: 320,
} as const;

/** Chase distances for a 1920 by 1440 district. On foot the camera stays on world +Z. */
export const CityCamera = {
	FOV: 48,
	FOOT_BACK: 220,
	FOOT_UP: 110,
	CAR_BACK: 280,
	CAR_UP: 120,
	LOOK_UP: 24,
	NEAR: 1,
	FAR: 4200,
} as const;

export const CityFog = {
	NEAR: 180,
	FAR: 1100,
} as const;

/** Original night grade. Not the study-copy stylesheet. */
export const CityColors = {
	NIGHT: 0x071018,
	SKY: 0x101820,
	ASPHALT: 0x121820,
	LAMP: 0xffb15a,
	MOON: 0x8ea4b8,
	AMBIENT: 0x1a2838,
	RAIN: 0xb7c9d6,
	WALL: '#d5dde6',
	MORTAR: '#0c1218',
	WINDOW: '#e7c48a',
	CAR: 0x8c3030,
	HEAD: 0xe6d2b5,
} as const;

export const CityFacade = {
	SIZE: 64,
	CELL: 8,
	PAD: 1,
	LIT_EVERY: 5,
	WORLD: 40,
} as const;

export const CityRain = {
	COUNT: 380,
	SPREAD: 140,
	HEIGHT: 80,
	FALL: 140,
	SIZE: 2,
	OPACITY: 0.7,
} as const;

export const CityLamp = {
	CURB: 16,
	POLE: 1.4,
	POLE_HEIGHT: 32,
	BULB: 2,
	REACH: 280,
	INTENSITY: 420,
	DECAY: 2,
} as const;

export const CityLight = {
	AMBIENT: 0.85,
	MOON: 0.5,
	MOON_X: -120,
	MOON_Y: 180,
	MOON_Z: 60,
	WINDOW: 0.9,
} as const;

/** Mesh sizes in district units. The sim radii in City.ts still own collision. */
export const CityActor = {
	FOOT_Y: 9,
	BODY_W: 8,
	BODY_H: 16,
	BODY_D: 5,
	HEAD: 6,
	HEAD_Y: 12,
	NOSE_W: 2,
	NOSE_H: 2,
	NOSE_D: 3,
	NOSE_Z: -4,
	CAR_Y: 7,
	CAR_W: 20,
	CAR_H: 12,
	CAR_L: 46,
	CABIN_W: 16,
	CABIN_H: 8,
	CABIN_L: 18,
	CABIN_Y: 8,
	CABIN_Z: -6,
	ENEMY_W: 10,
	ENEMY_H: 18,
	ENEMY_D: 6,
	ENEMY_Y: 9,
} as const;

export const CityLayer = {
	GROUND: 0,
	WALK: 0.35,
	ROAD: 0.7,
	TRACE: 2,
	MARKER: 1.5,
	AIM: 2,
} as const;

export const CityMarker = {
	TUBE: 1.5,
	AIM: 8,
	RADIAL: 8,
	TUBULAR: 24,
} as const;

export const CitySkyline = {
	BASE: 96,
	STEPS: 4,
	RISE: 28,
} as const;

export const CityAim = {
	MIN: 1,
} as const;

export const CityHud = {
	NOTICE: 2.5,
} as const;

export const CityCopy = {
	WEBGL: 'This browser has no WebGL, so the street view cannot start.',
	RPG_QUERY: 'rpg',
	RPG_HINT: 'The role-playing scenes stay on the rpg=1 page.',
	SEPARATOR: '  /  ',
} as const;
