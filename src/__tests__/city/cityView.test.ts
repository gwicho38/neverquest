import { CITY, CITY_BUILDINGS } from '../../consts/City';
import { CityCamera, CityDash, CityPicture, CitySkyline, CityWindow } from '../../consts/CityView';
import { buildingBoxes, facadeWindows, lampPosts, laneDashes, roadStrips } from '../../city/district';
import {
	aimOnGround,
	avenueX,
	cameraBehind,
	FOOT_AHEAD,
	lookAhead,
	travelFromHeading,
	yawForTravel,
} from '../../city/frame';
import { pixelScale } from '../../city/pixelScale';
import { NeverquestCitySimulation } from '../../plugins/NeverquestCitySimulation';

/** Three.js rotation.y applied to local -Z (0, -1). Independent of yawForTravel. */
function frontAfterYaw(yaw: number): { x: number; z: number } {
	return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

describe('pixel scale', () => {
	it('uses the largest whole scale that fits the picture', () => {
		expect(pixelScale(CityPicture.WIDTH * 2, CityPicture.HEIGHT * 3)).toBe(2);
	});

	it('stays at one pixel when the window is smaller than the picture', () => {
		expect(pixelScale(100, 80)).toBe(1);
	});
});

describe('district layout', () => {
	it('centers each block on the same rectangle the simulation uses', () => {
		const boxes = buildingBoxes();
		expect(boxes).toHaveLength(CITY_BUILDINGS.length);
		const source = CITY_BUILDINGS[0];
		expect(boxes[0].x).toBe(source.x + source.width / 2);
		expect(boxes[0].z).toBe(source.y + source.height / 2);
		expect(boxes[0].w).toBe(source.width);
		expect(boxes[0].d).toBe(source.height);
		expect(boxes[0].h).toBe(CitySkyline.BASE);
	});

	it('draws a street strip for every road', () => {
		const roads = roadStrips();
		expect(roads.streets).toHaveLength(CITY.roadsX.length + CITY.roadsY.length);
		expect(roads.streets[0].w).toBe(CITY.roadWidth);
	});

	it('puts panes on the wall, above the sidewalk, and under the roof', () => {
		const boxes = buildingBoxes();
		const panes = facadeWindows();
		expect(panes.length).toBeGreaterThan(boxes.length);
		const box = boxes[0];
		const own = panes.filter(
			(pane) =>
				Math.abs(pane.x - box.x) <= box.w / 2 + CityWindow.D &&
				Math.abs(pane.z - box.z) <= box.d / 2 + CityWindow.D
		);
		expect(own.length).toBeGreaterThan(0);
		for (const pane of own) {
			expect(pane.y).toBeGreaterThan(0);
			expect(pane.y).toBeLessThan(box.h);
			const outsideX = Math.abs(pane.x - box.x) >= box.w / 2;
			const outsideZ = Math.abs(pane.z - box.z) >= box.d / 2;
			expect(outsideX || outsideZ).toBe(true);
		}
	});

	it('paints lane dashes on a road center and keeps them out of the crossing', () => {
		const dashes = laneDashes();
		expect(dashes.length).toBeGreaterThan(0);
		const crossing = CITY.sidewalkWidth / 2;
		for (const dash of dashes) {
			const onX = CITY.roadsX.some((road) => Math.abs(dash.x - road) < CityDash.WIDTH);
			const onY = CITY.roadsY.some((road) => Math.abs(dash.z - road) < CityDash.WIDTH);
			expect(onX || onY).toBe(true);
			if (onX) expect(CITY.roadsY.every((road) => Math.abs(dash.z - road) >= crossing)).toBe(true);
		}
	});

	it('stands lamps off the asphalt', () => {
		const posts = lampPosts();
		expect(posts.length).toBeGreaterThan(0);
		for (const post of posts) {
			const clearX = CITY.roadsX.every((road) => Math.abs(post.x - road) > CITY.roadWidth / 2);
			const clearZ = CITY.roadsY.every((road) => Math.abs(post.z - road) > CITY.roadWidth / 2);
			expect(clearX && clearZ).toBe(true);
		}
	});
});

describe('sim frame', () => {
	it('points a -Z mesh nose along the sim heading', () => {
		for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
			const travel = travelFromHeading(heading);
			const nose = frontAfterYaw(yawForTravel(travel));
			expect(nose.x).toBeCloseTo(travel.x);
			expect(nose.z).toBeCloseTo(travel.z);
		}
	});

	it('keeps the walking camera south of the player so W moves away from it', () => {
		const sim = new NeverquestCitySimulation();
		const before = sim.pedestrian.y;
		sim.update(1, { x: 0, y: -1, run: false, brake: false });
		expect(sim.pedestrian.y).toBeLessThan(before);
		const camera = cameraBehind(sim.position, FOOT_AHEAD, 100, 40);
		expect(camera.z).toBeGreaterThan(sim.position.y);
		expect(camera.x).toBeCloseTo(sim.position.x);
	});

	it('puts the driving camera behind the heading, and D turns toward screen right', () => {
		const sim = new NeverquestCitySimulation();
		expect(sim.toggleVehicle()).toBe(true);
		const start = sim.car.heading;
		for (let i = 0; i < 20; i++) sim.update(0.05, { x: 1, y: -1, run: false, brake: false });
		expect(sim.car.heading).toBeGreaterThan(start);
		const travel = travelFromHeading(sim.car.heading);
		expect(travel.x).toBeGreaterThan(0);
		const camera = cameraBehind(sim.position, travel, 100, 40);
		const offsetX = camera.x - sim.position.x;
		const offsetZ = camera.z - sim.position.y;
		expect(offsetX * travel.x + offsetZ * travel.z).toBeLessThan(0);
	});

	it('looks down the street ahead of the body', () => {
		const gaze = lookAhead(
			{ x: CITY.spawn.x, y: CITY.spawn.y },
			FOOT_AHEAD,
			CityCamera.LOOK_AHEAD,
			CityCamera.LOOK_UP
		);
		expect(gaze.x).toBeCloseTo(CITY.spawn.x);
		expect(gaze.z).toBeLessThan(CITY.spawn.y);
		expect(gaze.y).toBe(CityCamera.LOOK_UP);
	});

	it('sets the spawn lens on the avenue and clear of the walls', () => {
		expect(avenueX(720, CITY.roadsX, CITY.sidewalkWidth)).toBe(720);
		const focus = {
			x: avenueX(CITY.spawn.x, CITY.roadsX, CITY.sidewalkWidth),
			y: CITY.spawn.y,
		};
		expect(focus.x).toBe(CITY.roadsX[0]);
		const cam = cameraBehind(focus, FOOT_AHEAD, CityCamera.FOOT_BACK, CityCamera.FOOT_UP);
		expect(cam.z).toBeGreaterThan(focus.y);
		expect(cam.y).toBeGreaterThan(CitySkyline.BASE);
		for (const box of buildingBoxes()) {
			const gapX = Math.abs(cam.x - box.x) - box.w / 2;
			const gapZ = Math.abs(cam.z - box.z) - box.d / 2;
			const dist = Math.hypot(Math.max(gapX, 0), Math.max(gapZ, 0));
			expect(dist > CityCamera.CLEAR || cam.y > box.h).toBe(true);
		}
	});

	it('maps a downward camera ray onto sim X and Y', () => {
		expect(aimOnGround({ x: 0, y: 100, z: 200 }, { x: 50, y: -100, z: -120 })).toEqual({ x: 50, y: 80 });
		expect(aimOnGround({ x: 0, y: 100, z: 0 }, { x: 0, y: 1, z: 0 })).toBeNull();
	});
});
