import { CITY, CITY_BUILDINGS } from '../../consts/City';
import { CityPicture, CitySkyline } from '../../consts/CityView';
import { buildingBoxes, lampPosts, roadStrips } from '../../city/district';
import { aimOnGround, cameraBehind, FOOT_AHEAD, travelFromHeading, yawForTravel } from '../../city/frame';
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

	it('maps a downward camera ray onto sim X and Y', () => {
		expect(aimOnGround({ x: 0, y: 100, z: 200 }, { x: 50, y: -100, z: -120 })).toEqual({ x: 50, y: 80 });
		expect(aimOnGround({ x: 0, y: 100, z: 0 }, { x: 0, y: 1, z: 0 })).toBeNull();
	});
});
