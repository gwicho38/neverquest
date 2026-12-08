/**
 * One mapping from the city sim into Three.js.
 * Sim heading 0 faces +X. Sim Y is Three Z. A mesh front is local -Z.
 * Camera placement uses the same travel vector. Do not build a second yaw.
 */

export interface Planar {
	x: number;
	z: number;
}

export interface SimPoint {
	x: number;
	y: number;
}

/** On foot the camera looks toward -Z, which is the W key in the sim. */
export const FOOT_AHEAD: Planar = { x: 0, z: -1 };

export function travelFromHeading(heading: number): Planar {
	return { x: Math.cos(heading), z: Math.sin(heading) };
}

/** Yaw that turns local -Z onto `travel`. */
export function yawForTravel(travel: Planar): number {
	return Math.atan2(-travel.x, -travel.z);
}

/**
 * North-south road nearest to `x`, when it is inside `reach`.
 * Outside that reach the body stays put, so a mid-block walk does not jump avenues.
 */
export function avenueX(x: number, roads: readonly number[], reach: number): number {
	let nearest = x;
	let best = reach;
	for (const road of roads) {
		const gap = Math.abs(x - road);
		if (gap < best) {
			best = gap;
			nearest = road;
		}
	}
	return nearest;
}

/** Look target sits ahead of the body on the same travel vector. */
export function lookAhead(
	focus: SimPoint,
	travel: Planar,
	ahead: number,
	up: number
): { x: number; y: number; z: number } {
	return {
		x: focus.x + travel.x * ahead,
		y: up,
		z: focus.y + travel.z * ahead,
	};
}

/** Camera sits on the opposite of travel, so forward motion moves away from it. */
export function cameraBehind(
	focus: SimPoint,
	travel: Planar,
	back: number,
	up: number
): { x: number; y: number; z: number } {
	return {
		x: focus.x - travel.x * back,
		y: up,
		z: focus.y - travel.z * back,
	};
}

/**
 * Ground hit for a camera ray. Three Z comes back as sim Y.
 * A ray that does not point down misses the ground.
 */
export function aimOnGround(
	origin: { x: number; y: number; z: number },
	direction: { x: number; y: number; z: number }
): SimPoint | null {
	if (direction.y === 0) return null;
	const distance = -origin.y / direction.y;
	if (distance <= 0) return null;
	return {
		x: origin.x + direction.x * distance,
		y: origin.z + direction.z * distance,
	};
}
