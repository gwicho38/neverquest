/**
 * Night view of the existing city simulation.
 * Three.js only draws. NeverquestCitySimulation owns movement, combat, and the job.
 */

import {
	AmbientLight,
	BackSide,
	BoxGeometry,
	BufferGeometry,
	CanvasTexture,
	CircleGeometry,
	Clock,
	Color,
	CylinderGeometry,
	DirectionalLight,
	DoubleSide,
	Fog,
	Float32BufferAttribute,
	Group,
	InstancedMesh,
	LinearFilter,
	LineBasicMaterial,
	LineSegments,
	Mesh,
	MeshBasicMaterial,
	MeshLambertMaterial,
	NoToneMapping,
	Object3D,
	PerspectiveCamera,
	PlaneGeometry,
	PointLight,
	Raycaster,
	Scene,
	SphereGeometry,
	SRGBColorSpace,
	TorusGeometry,
	Vector2,
	WebGLRenderer,
} from 'three';
import { CITY, CITY_COMBAT as C, CITY_STYLE as S, CITY_TEXT as T } from '../consts/City';
import {
	CityActor,
	CityAim,
	CityCamera,
	CityColors,
	CityCopy,
	CityDash,
	CityFog,
	CityHud,
	CityLamp,
	CityLayer,
	CityLedge,
	CityLight,
	CityMoon,
	CitySky,
	CityMarker,
	CityNeon,
	CityPicture,
	CityRain,
	CityRoof,
	CityWindow,
} from '../consts/CityView';
import { buildingBoxes, DistrictBox, FacadeWindow, facadeWindows, lampPosts, laneDashes, roadStrips } from './district';
import {
	aimOnGround,
	avenueX,
	cameraBehind,
	FOOT_AHEAD,
	lookAhead,
	Planar,
	travelFromHeading,
	yawForTravel,
} from './frame';
import { pixelScale } from './pixelScale';
import { NeverquestCitySimulation } from '../plugins/NeverquestCitySimulation';

interface HudNodes {
	mode: HTMLElement | null;
	hint: HTMLElement | null;
}

export class CityGame {
	private readonly sim = new NeverquestCitySimulation();
	private readonly keys = new Set<string>();
	private readonly clock = new Clock();
	private readonly scene = new Scene();
	private readonly camera: PerspectiveCamera;
	private readonly renderer: WebGLRenderer;
	private readonly raycaster = new Raycaster();
	private readonly ndc = new Vector2();
	private readonly walker = new Group();
	private readonly car = new Group();
	private readonly enemy = new Group();
	private readonly marker: Mesh;
	private readonly aimMark: Mesh;
	private readonly traceLine: LineSegments;
	private readonly rainPositions = new Float32Array(CityRain.COUNT * 6);
	private readonly rain: LineSegments;
	private focusX = avenueX(CITY.spawn.x, CITY.roadsX, CITY.sidewalkWidth);
	private footTravel: Planar = { x: FOOT_AHEAD.x, z: FOOT_AHEAD.z };
	private pointer = { x: 0, y: 0, over: false, held: false };
	private notice = '';
	private noticeTime = 0;
	private running = false;
	private frame = 0;

	constructor(
		canvas: HTMLCanvasElement,
		private readonly hud: HudNodes
	) {
		this.camera = new PerspectiveCamera(
			CityCamera.FOV,
			CityPicture.WIDTH / CityPicture.HEIGHT,
			CityCamera.NEAR,
			CityCamera.FAR
		);
		this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false });
		this.renderer.setPixelRatio(1);
		this.renderer.outputColorSpace = SRGBColorSpace;
		this.renderer.toneMapping = NoToneMapping;
		this.renderer.setClearColor(CityColors.SKY);
		this.scene.background = new Color(CityColors.SKY);
		this.scene.fog = new Fog(CityColors.SKY, CityFog.NEAR, CityFog.FAR);
		this.buildDistrict();
		this.buildActors();
		this.marker = this.ring(S.markerRadius, S.cyan);
		this.aimMark = this.ring(CityMarker.AIM, S.white);
		this.scene.add(this.marker, this.aimMark);
		this.traceLine = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ vertexColors: true }));
		this.scene.add(this.traceLine);
		this.rain = this.buildRain();
		this.scene.add(this.rain);
		this.fit();
	}

	start(): void {
		if (this.running) return;
		this.running = true;
		window.addEventListener('keydown', this.onKeyDown);
		window.addEventListener('keyup', this.onKeyUp);
		window.addEventListener('blur', this.onBlur);
		window.addEventListener('resize', this.onResize);
		const canvas = this.renderer.domElement;
		canvas.addEventListener('pointerdown', this.onPointerDown);
		canvas.addEventListener('pointerup', this.onPointerUp);
		canvas.addEventListener('pointerleave', this.onPointerLeave);
		canvas.addEventListener('pointermove', this.onPointerMove);
		this.clock.start();
		this.frame = window.requestAnimationFrame(this.tick);
	}

	stop(): void {
		this.running = false;
		window.cancelAnimationFrame(this.frame);
		window.removeEventListener('keydown', this.onKeyDown);
		window.removeEventListener('keyup', this.onKeyUp);
		window.removeEventListener('blur', this.onBlur);
		window.removeEventListener('resize', this.onResize);
		const canvas = this.renderer.domElement;
		canvas.removeEventListener('pointerdown', this.onPointerDown);
		canvas.removeEventListener('pointerup', this.onPointerUp);
		canvas.removeEventListener('pointerleave', this.onPointerLeave);
		canvas.removeEventListener('pointermove', this.onPointerMove);
		this.renderer.dispose();
	}

	/** Read-only view for a smoke check. The simulation stays the authority. */
	readout(): { x: number; y: number; driving: boolean; cash: number; health: number } {
		const position = this.sim.position;
		return {
			x: position.x,
			y: position.y,
			driving: this.sim.driving,
			cash: this.sim.cash,
			health: this.sim.combat.health,
		};
	}

	private tick = (): void => {
		if (!this.running) return;
		const dt = this.clock.getDelta();
		const x = this.axis('KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight');
		const y = this.axis('KeyW', 'KeyS', 'ArrowUp', 'ArrowDown');
		this.sim.update(dt, {
			x,
			y,
			run: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
			brake: this.keys.has('Space'),
		});
		const aim = this.aimFromPointer();
		if (this.pointer.held && aim) this.sim.fireAt(aim);
		this.updateFacing(x, y, aim);
		this.syncActors(aim);
		this.easeFocus(dt);
		this.syncCamera();
		this.stepRain(dt);
		this.paintHud(dt);
		this.renderer.render(this.scene, this.camera);
		this.frame = window.requestAnimationFrame(this.tick);
	};

	private axis(negative: string, positive: string, negativeAlt: string, positiveAlt: string): number {
		const pos = this.keys.has(positive) || this.keys.has(positiveAlt) ? 1 : 0;
		const neg = this.keys.has(negative) || this.keys.has(negativeAlt) ? 1 : 0;
		return pos - neg;
	}

	private updateFacing(x: number, y: number, aim: { x: number; y: number } | null): void {
		if (!this.sim.driving && aim) {
			const dx = aim.x - this.sim.pedestrian.x;
			const dz = aim.y - this.sim.pedestrian.y;
			const length = Math.hypot(dx, dz);
			if (length >= CityAim.MIN) {
				this.footTravel = { x: dx / length, z: dz / length };
				return;
			}
		}
		const length = Math.hypot(x, y);
		if (length > 0) this.footTravel = { x: x / length, z: y / length };
	}

	private syncActors(aim: { x: number; y: number } | null): void {
		const city = this.sim;
		this.place(this.walker, city.pedestrian.x, city.pedestrian.y, this.footTravel, CityActor.FOOT_Y);
		this.walker.visible = !city.driving;
		this.place(this.car, city.car.x, city.car.y, travelFromHeading(city.car.heading), CityActor.FOOT_Y);
		const enemy = city.combat.enemy;
		const focus = enemy.aim ?? city.pedestrian;
		this.place(this.enemy, enemy.x, enemy.y, this.direction(enemy.x, enemy.y, focus.x, focus.y), CityActor.ENEMY_Y);
		this.enemy.visible = enemy.health > 0;
		const destination = city.destination;
		this.marker.position.set(destination.x, CityLayer.MARKER, destination.y);
		(this.marker.material as MeshLambertMaterial).color.set(city.job === 'carrying' ? S.gold : S.cyan);
		if (aim && !city.driving && !city.combat.defeated) {
			this.aimMark.position.set(aim.x, CityLayer.AIM, aim.y);
			this.aimMark.visible = true;
		} else {
			this.aimMark.visible = false;
		}
		this.syncTraces();
	}

	private direction(fromX: number, fromY: number, toX: number, toY: number): Planar {
		const dx = toX - fromX;
		const dz = toY - fromY;
		const length = Math.hypot(dx, dz);
		if (length < CityAim.MIN) return { x: FOOT_AHEAD.x, z: FOOT_AHEAD.z };
		return { x: dx / length, z: dz / length };
	}

	private place(group: Group, x: number, z: number, travel: Planar, lift: number): void {
		group.position.set(x, lift, z);
		group.rotation.y = yawForTravel(travel);
	}

	/** Slide the lens toward the avenue. Driving stays on the car. */
	private easeFocus(dt: number): void {
		const body = this.sim.position;
		const target = this.sim.driving ? body.x : avenueX(body.x, CITY.roadsX, CITY.sidewalkWidth);
		const blend = 1 - Math.exp(-CityCamera.FOCUS_RATE * dt);
		this.focusX += (target - this.focusX) * blend;
	}

	/** On foot, W is world -Z and the camera stays south of the avenue. In the car, both follow the heading. */
	private syncCamera(): void {
		const driving = this.sim.driving;
		const travel = driving ? travelFromHeading(this.sim.car.heading) : FOOT_AHEAD;
		const back = driving ? CityCamera.CAR_BACK : CityCamera.FOOT_BACK;
		const up = driving ? CityCamera.CAR_UP : CityCamera.FOOT_UP;
		const focus = { x: this.focusX, y: this.sim.position.y };
		const placed = cameraBehind(focus, travel, back, up);
		this.camera.position.set(placed.x, placed.y, placed.z);
		const gaze = lookAhead(focus, travel, CityCamera.LOOK_AHEAD, CityCamera.LOOK_UP);
		this.camera.lookAt(gaze.x, gaze.y, gaze.z);
	}

	private syncTraces(): void {
		const positions: number[] = [];
		const colors: number[] = [];
		const gold = new Color(S.gold);
		const danger = new Color(S.danger);
		for (const trace of this.sim.combat.traces) {
			positions.push(trace.start.x, CityLayer.TRACE, trace.start.y, trace.end.x, CityLayer.TRACE, trace.end.y);
			const color = trace.owner === 'player' ? gold : danger;
			colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
		}
		const geometry = this.traceLine.geometry;
		geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
		geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
		geometry.computeBoundingSphere();
		this.traceLine.visible = positions.length > 0;
	}

	private stepRain(dt: number): void {
		const focus = this.sim.position;
		for (let i = 0; i < CityRain.COUNT; i++) {
			const offset = i * 6;
			const top = this.rainPositions[offset + 1] - CityRain.FALL * dt;
			if (top > CityRain.LENGTH) {
				this.rainPositions[offset + 1] = top;
				this.rainPositions[offset + 3] = this.rainPositions[offset] + CityRain.DRIFT;
				this.rainPositions[offset + 4] = top - CityRain.LENGTH;
				continue;
			}
			this.seedDrop(
				i,
				focus.x + (Math.random() - 0.5) * CityRain.SPREAD,
				focus.y + (Math.random() - 0.5) * CityRain.SPREAD,
				CityRain.HEIGHT
			);
		}
		const attribute = this.rain.geometry.getAttribute('position');
		attribute.needsUpdate = true;
	}

	private paintHud(dt: number): void {
		if (this.noticeTime > 0) this.noticeTime = Math.max(0, this.noticeTime - dt);
		const city = this.sim;
		const combat = city.combat;
		const parts = [
			`$${city.cash}`,
			city.driving ? T.driving : T.onFoot,
			`${T.health} ${combat.health}/${C.playerHealth}`,
			`${T.pistol} ${combat.ammo}/${C.magazineSize}`,
		];
		if (combat.reloadRemaining > 0) parts.push(T.reloading);
		if (this.hud.mode) this.hud.mode.textContent = parts.join(CityCopy.SEPARATOR);
		if (!this.hud.hint) return;
		if (this.noticeTime > 0 && this.notice) {
			this.hud.hint.textContent = this.notice;
			return;
		}
		if (combat.defeated) {
			this.hud.hint.textContent = T.defeated;
			return;
		}
		const job = city.job === 'carrying' ? T.deliver : city.job === 'complete' ? T.complete : T.pickup;
		const look = combat.enemy.health > 0 ? T.lookoutHint : T.lookoutCleared;
		const controls = city.driving ? T.drivingControls : T.controls;
		this.hud.hint.textContent = `${job}\n${look}\n${controls}`;
	}

	private aimFromPointer(): { x: number; y: number } | null {
		if (!this.pointer.over) return null;
		const rect = this.renderer.domElement.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) return null;
		this.ndc.x = ((this.pointer.x - rect.left) / rect.width) * 2 - 1;
		this.ndc.y = -(((this.pointer.y - rect.top) / rect.height) * 2 - 1);
		this.raycaster.setFromCamera(this.ndc, this.camera);
		const origin = this.raycaster.ray.origin;
		const direction = this.raycaster.ray.direction;
		return aimOnGround(
			{ x: origin.x, y: origin.y, z: origin.z },
			{ x: direction.x, y: direction.y, z: direction.z }
		);
	}

	private flash(text: string): void {
		this.notice = text;
		this.noticeTime = text ? CityHud.NOTICE : 0;
	}

	private onKeyDown = (event: KeyboardEvent): void => {
		this.keys.add(event.code);
		if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
		if (event.repeat) return;
		if (event.code === 'KeyF') {
			const message = this.sim.driving ? T.blockedExit : T.noCar;
			this.flash(this.sim.toggleVehicle() ? '' : message);
		} else if (event.code === 'KeyE') {
			this.flash(this.sim.interact() ? '' : T.noInteraction);
		} else if (event.code === 'KeyR') {
			this.sim.reloadOrRetry();
			this.flash('');
		} else if (event.code === 'Escape') {
			this.flash(CityCopy.RPG_HINT);
		}
	};

	private onKeyUp = (event: KeyboardEvent): void => {
		this.keys.delete(event.code);
	};

	private onBlur = (): void => {
		this.keys.clear();
		this.pointer.held = false;
	};

	private onResize = (): void => {
		this.fit();
	};

	private onPointerDown = (event: PointerEvent): void => {
		if (event.button !== 0) return;
		this.pointer.held = true;
		this.pointer.over = true;
		this.pointer.x = event.clientX;
		this.pointer.y = event.clientY;
		const aim = this.aimFromPointer();
		if (aim) this.sim.fireAt(aim);
	};

	private onPointerUp = (): void => {
		this.pointer.held = false;
	};

	private onPointerLeave = (): void => {
		this.pointer.over = false;
		this.pointer.held = false;
	};

	private onPointerMove = (event: PointerEvent): void => {
		this.pointer.over = true;
		this.pointer.x = event.clientX;
		this.pointer.y = event.clientY;
	};

	private fit(): void {
		const scale = pixelScale(window.innerWidth, window.innerHeight);
		this.renderer.setSize(CityPicture.WIDTH, CityPicture.HEIGHT, false);
		const canvas = this.renderer.domElement;
		canvas.style.width = `${CityPicture.WIDTH * scale}px`;
		canvas.style.height = `${CityPicture.HEIGHT * scale}px`;
		canvas.style.imageRendering = 'pixelated';
		this.camera.aspect = CityPicture.WIDTH / CityPicture.HEIGHT;
		this.camera.updateProjectionMatrix();
	}

	private buildDistrict(): void {
		this.scene.add(new AmbientLight(CityColors.AMBIENT, CityLight.AMBIENT));
		const moon = new DirectionalLight(CityColors.MOON, CityLight.MOON);
		moon.position.set(CityLight.MOON_X, CityLight.MOON_Y, CityLight.MOON_Z);
		this.scene.add(moon);
		const ground = new Mesh(
			new PlaneGeometry(CITY.width, CITY.height),
			new MeshLambertMaterial({ color: CityColors.ASPHALT, side: DoubleSide })
		);
		ground.rotation.x = -Math.PI / 2;
		ground.position.set(CITY.width / 2, CityLayer.GROUND, CITY.height / 2);
		this.scene.add(ground, this.skyDome(), this.moonDisc());
		const roads = roadStrips();
		for (const strip of roads.sidewalks) this.scene.add(this.strip(strip, S.sidewalk, CityLayer.WALK));
		for (const strip of roads.streets) this.scene.add(this.strip(strip, S.street, CityLayer.ROAD));
		this.addDashes();
		for (const [index, box] of buildingBoxes().entries()) {
			const wall = new Mesh(
				new BoxGeometry(box.w, box.h, box.d),
				new MeshLambertMaterial({
					color: box.color,
					emissive: box.color,
					emissiveIntensity: CityLight.WALL,
				})
			);
			wall.position.set(box.x, box.h / 2, box.z);
			this.scene.add(wall, this.roof(box));
			this.addLedges(box);
			this.addNeon(box, index % 2 === 0 ? S.cyan : S.pink);
		}
		this.addWindows();
		const poleGeo = new CylinderGeometry(CityLamp.POLE, CityLamp.POLE, CityLamp.POLE_HEIGHT);
		const bulbGeo = new BoxGeometry(CityLamp.BULB, CityLamp.BULB, CityLamp.BULB);
		const poleMat = new MeshLambertMaterial({ color: S.ink });
		const bulbMat = new MeshLambertMaterial({
			color: CityColors.LAMP,
			emissive: CityColors.LAMP,
			emissiveIntensity: CityLight.NEON,
		});
		for (const post of lampPosts()) {
			const pole = new Mesh(poleGeo, poleMat);
			pole.position.set(post.x, CityLamp.POLE_HEIGHT / 2, post.z);
			const bulb = new Mesh(bulbGeo, bulbMat);
			bulb.position.set(post.x, CityLamp.POLE_HEIGHT, post.z);
			const light = new PointLight(CityColors.LAMP, CityLamp.INTENSITY, CityLamp.REACH, CityLamp.DECAY);
			light.position.set(post.x, CityLamp.POLE_HEIGHT, post.z);
			this.scene.add(pole, bulb, light);
		}
	}

	private roof(box: DistrictBox): Mesh {
		const mesh = new Mesh(
			new BoxGeometry(box.w - CityRoof.INSET, CityRoof.THICK, box.d - CityRoof.INSET),
			new MeshLambertMaterial({ color: S.roofEdge })
		);
		mesh.position.set(box.x, box.h + CityRoof.THICK / 2, box.z);
		return mesh;
	}

	private addLedges(box: DistrictBox): void {
		const mat = new MeshLambertMaterial({ color: S.shadow });
		const wide = box.w + CityLedge.PROUD;
		const deep = box.d + CityLedge.PROUD;
		for (let y = CityWindow.FLOOR; y < box.h; y += CityWindow.FLOOR) {
			const faceZ = new BoxGeometry(wide, CityLedge.THICK, CityLedge.PROUD);
			const faceX = new BoxGeometry(CityLedge.PROUD, CityLedge.THICK, deep);
			const proudZ = box.d / 2;
			const proudX = box.w / 2;
			const north = new Mesh(faceZ, mat);
			north.position.set(box.x, y, box.z + proudZ);
			const south = new Mesh(faceZ, mat);
			south.position.set(box.x, y, box.z - proudZ);
			const east = new Mesh(faceX, mat);
			east.position.set(box.x + proudX, y, box.z);
			const west = new Mesh(faceX, mat);
			west.position.set(box.x - proudX, y, box.z);
			this.scene.add(north, south, east, west);
		}
	}

	private skyDome(): Mesh {
		const canvas = document.createElement('canvas');
		canvas.width = 2;
		canvas.height = CityPicture.HEIGHT;
		const context = canvas.getContext('2d');
		if (!context) throw new Error(CityCopy.WEBGL);
		const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
		gradient.addColorStop(0, CitySky.TOP);
		gradient.addColorStop(CitySky.MID_STOP, CitySky.MID);
		gradient.addColorStop(CitySky.HORIZON_STOP, CitySky.HORIZON);
		gradient.addColorStop(1, CitySky.TOP);
		context.fillStyle = gradient;
		context.fillRect(0, 0, canvas.width, canvas.height);
		const texture = new CanvasTexture(canvas);
		texture.colorSpace = SRGBColorSpace;
		texture.magFilter = LinearFilter;
		texture.minFilter = LinearFilter;
		const dome = new Mesh(
			new SphereGeometry(CitySky.RADIUS, CityMarker.TUBULAR, CityMarker.RADIAL),
			new MeshBasicMaterial({ map: texture, side: BackSide, fog: false, depthWrite: false })
		);
		dome.position.set(CITY.width / 2, 0, CITY.height / 2);
		return dome;
	}

	private moonDisc(): Mesh {
		const moon = new Mesh(
			new SphereGeometry(CityMoon.R, CityMarker.RADIAL, CityMarker.RADIAL),
			new MeshBasicMaterial({ color: CityColors.MOON, fog: false })
		);
		moon.position.set(CityMoon.X, CityMoon.Y, CityMoon.Z);
		return moon;
	}

	private addNeon(box: DistrictBox, color: number): void {
		const wide = Math.max(box.w - CityNeon.INSET * 2, CityNeon.HEIGHT);
		const deep = Math.max(box.d - CityNeon.INSET * 2, CityNeon.HEIGHT);
		const mat = new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: CityLight.NEON });
		const faceZ = new BoxGeometry(wide, CityNeon.HEIGHT, CityNeon.DEPTH);
		const faceX = new BoxGeometry(CityNeon.DEPTH, CityNeon.HEIGHT, deep);
		const y = CityNeon.LIFT;
		const proudZ = box.d / 2 + CityNeon.DEPTH / 2;
		const proudX = box.w / 2 + CityNeon.DEPTH / 2;
		const north = new Mesh(faceZ, mat);
		north.position.set(box.x, y, box.z + proudZ);
		const south = new Mesh(faceZ, mat);
		south.position.set(box.x, y, box.z - proudZ);
		const east = new Mesh(faceX, mat);
		east.position.set(box.x + proudX, y, box.z);
		const west = new Mesh(faceX, mat);
		west.position.set(box.x - proudX, y, box.z);
		this.scene.add(north, south, east, west);
	}

	private addWindows(): void {
		const lit: FacadeWindow[] = [];
		const dark: FacadeWindow[] = [];
		for (const pane of facadeWindows()) {
			if (pane.lit) lit.push(pane);
			else dark.push(pane);
		}
		const litMesh = this.windowMesh(lit, CityColors.LAMP, CityLight.WINDOW);
		const darkMesh = this.windowMesh(dark, CityColors.GLASS, 0);
		if (litMesh) this.scene.add(litMesh);
		if (darkMesh) this.scene.add(darkMesh);
	}

	private windowMesh(panes: FacadeWindow[], color: number, glow: number): InstancedMesh | null {
		if (panes.length === 0) return null;
		const mesh = new InstancedMesh(
			new BoxGeometry(CityWindow.W, CityWindow.H, CityWindow.D),
			new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow }),
			panes.length
		);
		const dummy = new Object3D();
		for (let index = 0; index < panes.length; index++) {
			const pane = panes[index];
			dummy.position.set(pane.x, pane.y, pane.z);
			dummy.rotation.set(0, pane.yaw, 0);
			dummy.updateMatrix();
			mesh.setMatrixAt(index, dummy.matrix);
		}
		mesh.instanceMatrix.needsUpdate = true;
		return mesh;
	}

	private addDashes(): void {
		const dashes = laneDashes();
		if (dashes.length === 0) return;
		const mesh = new InstancedMesh(
			new BoxGeometry(1, CityDash.THICK, 1),
			new MeshLambertMaterial({ color: S.marking }),
			dashes.length
		);
		const dummy = new Object3D();
		for (let index = 0; index < dashes.length; index++) {
			const dash = dashes[index];
			dummy.position.set(dash.x, CityDash.LIFT, dash.z);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(dash.w, 1, dash.d);
			dummy.updateMatrix();
			mesh.setMatrixAt(index, dummy.matrix);
		}
		mesh.instanceMatrix.needsUpdate = true;
		this.scene.add(mesh);
	}

	private strip(strip: { x: number; z: number; w: number; d: number }, color: number, lift: number): Mesh {
		const mesh = new Mesh(
			new PlaneGeometry(strip.w, strip.d),
			new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: CityLight.GROUND, side: DoubleSide })
		);
		mesh.rotation.x = -Math.PI / 2;
		mesh.position.set(strip.x, lift, strip.z);
		return mesh;
	}

	private buildActors(): void {
		const legY = CityActor.LEG_H / 2;
		const torsoY = CityActor.LEG_H + CityActor.TORSO_H / 2;
		const headY = CityActor.LEG_H + CityActor.TORSO_H + CityActor.HEAD / 2;
		const noseZ = -(CityActor.HEAD / 2 + CityActor.NOSE / 2);
		this.walker.add(
			this.box(CityActor.LEG_W, CityActor.LEG_H, CityActor.LEG_D, -CityActor.LEG_GAP, legY, 0, S.ink),
			this.box(CityActor.LEG_W, CityActor.LEG_H, CityActor.LEG_D, CityActor.LEG_GAP, legY, 0, S.ink),
			this.box(CityActor.TORSO_W, CityActor.TORSO_H, CityActor.TORSO_D, 0, torsoY, 0, S.cyan),
			this.box(CityActor.HEAD, CityActor.HEAD, CityActor.HEAD, 0, headY, 0, CityColors.HEAD),
			this.box(CityActor.NOSE, CityActor.NOSE, CityActor.NOSE, 0, headY, noseZ, S.gold),
			this.shadow(CityActor.SHADOW)
		);
		const track = CityActor.CAR_W / 2 - CityActor.WHEEL_W;
		const axle = CityActor.CAR_L / 2 - CityActor.WHEEL_IN;
		const lampX = CityActor.CAR_W / 2 - CityActor.LAMP_W;
		const frontZ = -(CityActor.CAR_L / 2 + CityActor.LAMP_D / 2);
		const tailZ = CityActor.CAR_L / 2 + CityActor.LAMP_D / 2;
		this.car.add(
			this.box(CityActor.CAR_W, CityActor.CAR_H, CityActor.CAR_L, 0, CityActor.CAR_BODY_Y, 0, CityColors.CAR),
			this.box(
				CityActor.CABIN_W,
				CityActor.CABIN_H,
				CityActor.CABIN_L,
				0,
				CityActor.CABIN_Y,
				CityActor.CABIN_Z,
				S.ink
			),
			this.wheel(-track, -axle),
			this.wheel(track, -axle),
			this.wheel(-track, axle),
			this.wheel(track, axle),
			this.glow(
				CityActor.LAMP_W,
				CityActor.LAMP_H,
				CityActor.LAMP_D,
				-lampX,
				CityActor.CAR_BODY_Y,
				frontZ,
				CityColors.LAMP
			),
			this.glow(
				CityActor.LAMP_W,
				CityActor.LAMP_H,
				CityActor.LAMP_D,
				lampX,
				CityActor.CAR_BODY_Y,
				frontZ,
				CityColors.LAMP
			),
			this.glow(
				CityActor.LAMP_W,
				CityActor.LAMP_H,
				CityActor.LAMP_D,
				-lampX,
				CityActor.CAR_BODY_Y,
				tailZ,
				S.danger
			),
			this.glow(
				CityActor.LAMP_W,
				CityActor.LAMP_H,
				CityActor.LAMP_D,
				lampX,
				CityActor.CAR_BODY_Y,
				tailZ,
				S.danger
			)
		);
		this.enemy.add(this.box(CityActor.ENEMY_W, CityActor.ENEMY_H, CityActor.ENEMY_D, 0, 0, 0, S.danger));
		this.scene.add(this.walker, this.car, this.enemy);
	}

	private shadow(radius: number): Mesh {
		const mesh = new Mesh(
			new CircleGeometry(radius, CityMarker.RADIAL),
			new MeshBasicMaterial({ color: S.shadow, transparent: true, opacity: 0.5 })
		);
		mesh.rotation.x = -Math.PI / 2;
		mesh.position.y = CityLayer.WALK;
		return mesh;
	}

	/** Axle is local X. The car front stays on local -Z. */
	private wheel(x: number, z: number): Mesh {
		const mesh = new Mesh(
			new CylinderGeometry(CityActor.WHEEL_R, CityActor.WHEEL_R, CityActor.WHEEL_W, CityActor.WHEEL_SIDES),
			new MeshLambertMaterial({ color: S.ink })
		);
		mesh.rotation.z = Math.PI / 2;
		mesh.position.set(x, CityActor.WHEEL_R, z);
		return mesh;
	}

	private glow(w: number, h: number, d: number, x: number, y: number, z: number, color: number): Mesh {
		const mesh = this.box(w, h, d, x, y, z, color);
		const material = mesh.material as MeshLambertMaterial;
		material.emissive.set(color);
		material.emissiveIntensity = CityLight.NEON;
		return mesh;
	}

	private box(w: number, h: number, d: number, x: number, y: number, z: number, color: number): Mesh {
		const mesh = new Mesh(new BoxGeometry(w, h, d), new MeshLambertMaterial({ color }));
		mesh.position.set(x, y, z);
		return mesh;
	}

	private ring(radius: number, color: number): Mesh {
		const mesh = new Mesh(
			new TorusGeometry(radius, CityMarker.TUBE, CityMarker.RADIAL, CityMarker.TUBULAR),
			new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: CityLight.WINDOW })
		);
		mesh.rotation.x = Math.PI / 2;
		return mesh;
	}

	private buildRain(): LineSegments {
		const spawn = this.sim.position;
		for (let i = 0; i < CityRain.COUNT; i++) {
			this.seedDrop(
				i,
				spawn.x + (Math.random() - 0.5) * CityRain.SPREAD,
				spawn.y + (Math.random() - 0.5) * CityRain.SPREAD,
				Math.random() * CityRain.HEIGHT
			);
		}
		const geometry = new BufferGeometry();
		geometry.setAttribute('position', new Float32BufferAttribute(this.rainPositions, 3));
		return new LineSegments(
			geometry,
			new LineBasicMaterial({
				color: CityColors.RAIN,
				transparent: true,
				opacity: CityRain.OPACITY,
				depthWrite: false,
			})
		);
	}

	private seedDrop(index: number, x: number, z: number, top: number): void {
		const offset = index * 6;
		this.rainPositions[offset] = x;
		this.rainPositions[offset + 1] = top;
		this.rainPositions[offset + 2] = z;
		this.rainPositions[offset + 3] = x + CityRain.DRIFT;
		this.rainPositions[offset + 4] = top - CityRain.LENGTH;
		this.rainPositions[offset + 5] = z;
	}
}
