/**
 * Presentation values for the Three.js night view.
 * Gameplay numbers stay in City.ts. This file is only the picture, lights, and mesh sizes.
 */

export const CityPicture = {
	WIDTH: 480,
	HEIGHT: 320,
} as const;

/**
 * Chase distances for a 1920 by 1440 district.
 * On foot the lens eases onto the avenue and stays on world +Z.
 * CLEAR is the open gap the lens keeps from a wall unless it is above the roof.
 */
export const CityCamera = {
	FOV: 46,
	FOOT_BACK: 130,
	FOOT_UP: 118,
	CAR_BACK: 168,
	CAR_UP: 78,
	LOOK_UP: 22,
	LOOK_AHEAD: 150,
	FOCUS_RATE: 6,
	CLEAR: 48,
	NEAR: 1,
	FAR: 4200,
} as const;

export const CityFog = {
	NEAR: 640,
	FAR: 2100,
} as const;

/** Sky dome. Fog does not paint it. The horizon is warmer than the zenith. */
export const CitySky = {
	RADIUS: 2400,
	TOP: '#101820',
	MID: '#1c3044',
	HORIZON: '#5a4038',
	MID_STOP: 0.42,
	HORIZON_STOP: 0.5,
} as const;

export const CityMoon = {
	R: 36,
	X: 640,
	Y: 420,
	Z: 180,
} as const;

export const CityLedge = {
	THICK: 2,
	PROUD: 2,
} as const;

/** Original night grade. Not the study-copy stylesheet. */
export const CityColors = {
	NIGHT: 0x101820,
	SKY: 0x1a2836,
	ASPHALT: 0x121820,
	LAMP: 0xffb15a,
	MOON: 0x9aafc4,
	AMBIENT: 0x243448,
	RAIN: 0xc5d4e0,
	GLASS: 0x1a3044,
	CAR: 0x8c3030,
	HEAD: 0xe6d2b5,
	COAT: 0x16303c,
} as const;

export const CityWindow = {
	GAP: 44,
	FLOOR: 40,
	SILL: 26,
	W: 16,
	H: 22,
	D: 3,
	LIT_EVERY: 3,
} as const;

export const CityNeon = {
	HEIGHT: 4,
	LIFT: 8,
	INSET: 22,
	DEPTH: 3,
} as const;

export const CityRoof = {
	INSET: 16,
	THICK: 8,
} as const;

export const CityDash = {
	WIDTH: 4,
	LENGTH: 28,
	GAP: 64,
	LIFT: 1.2,
	THICK: 0.4,
} as const;

export const CityRain = {
	COUNT: 320,
	SPREAD: 640,
	HEIGHT: 240,
	FALL: 340,
	LENGTH: 20,
	DRIFT: 10,
	OPACITY: 0.7,
} as const;

export const CityLamp = {
	CURB: 16,
	POLE: 1.4,
	POLE_HEIGHT: 58,
	BULB: 2,
	REACH: 220,
	INTENSITY: 22,
	DECAY: 1,
} as const;

export const CityLight = {
	AMBIENT: 1.15,
	MOON: 0.5,
	MOON_X: -180,
	MOON_Y: 320,
	MOON_Z: 80,
	WALL: 0.28,
	GROUND: 0.55,
	WINDOW: 1.6,
	NEON: 1.8,
} as const;

/** Mesh sizes in district units. The sim radii in City.ts still own collision. Feet sit at y = 0. */
export const CityActor = {
	FOOT_Y: 0,
	LEG_W: 5,
	LEG_H: 18,
	LEG_D: 5,
	LEG_GAP: 4,
	TORSO_W: 14,
	TORSO_H: 20,
	TORSO_D: 8,
	HEAD: 10,
	SHADOW: 10,
	NOSE: 3,
	CAR_W: 22,
	CAR_H: 10,
	CAR_L: 48,
	CAR_BODY_Y: 10,
	CABIN_W: 18,
	CABIN_H: 8,
	CABIN_L: 20,
	CABIN_Y: 16,
	CABIN_Z: -4,
	WHEEL_R: 4,
	WHEEL_W: 3,
	WHEEL_IN: 8,
	WHEEL_SIDES: 8,
	LAMP_W: 4,
	LAMP_H: 3,
	LAMP_D: 2,
	ENEMY_W: 12,
	ENEMY_H: 28,
	ENEMY_D: 7,
	ENEMY_Y: 14,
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
	BASE: 78,
	STEPS: 4,
	RISE: 22,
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
