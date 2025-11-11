
import { create } from 'zustand';
import noisejs from 'noisejs';

import { Texture } from '../types';
import { WORLD_WIDTH, WORLD_DEPTH, WORLD_HEIGHT_SCALE, CHUNK_SIZE } from '../constants';

// FIX: The 'noisejs' library's default export is the Noise class constructor itself.
// The class should be instantiated directly with `new noisejs()` instead of `new noisejs.Noise()`.
const surfaceNoise = new noisejs.Noise(Math.random());
const mountainNoise = new noisejs.Noise(Math.random());
const detailNoise = new noisejs.Noise(Math.random());
const veinNoise = new noisejs.Noise(Math.random());

export interface Cube {
    id: string;
    pos: [number, number, number];
    texture: Texture;
}

interface State {
    texture: Texture;
    hotbar: Texture[];
    activeSlot: number;
    isMenuOpen: boolean;
    chunks: Map<string, Cube[]>;
    chunkVersions: Map<string, number>;
    cubeMap: Map<string, Cube>;
    selectedVoxel: [number, number, number] | null;
    addCube: (x: number, y: number, z: number) => void;
    removeCube: (x: number, y: number, z: number) => void;
    setTexture: (texture: Texture) => void;
    setActiveSlot: (slot: number) => void;
    setSelectedVoxel: (pos: [number, number, number] | null) => void;
    saveWorld: () => void;
    resetWorld: () => void;
    cycleHotbar: (direction: number) => void;
    toggleMenu: () => void;
}

const getChunkId = (x: number, z: number) => {
    const chunkX = Math.floor(x / CHUNK_SIZE);
    const chunkZ = Math.floor(z / CHUNK_SIZE);
    return `${chunkX}-${chunkZ}`;
};

const getInitialWorldData = (): { chunks: Map<string, Cube[]>, cubeMap: Map<string, Cube>, chunkVersions: Map<string, number> } => {
    const cubeMap = new Map<string, Cube>();
    const heightMap = new Map<string, number>();
    const seaLevel = 2; // Lowered sea level to reduce water

    // Terrain generation
    for (let x = 0; x < WORLD_WIDTH; x++) {
        for (let z = 0; z < WORLD_DEPTH; z++) {
            // Generate more complex terrain with multiple noise layers for more variation
            const baseHeight = surfaceNoise.perlin2(x / 80, z / 80) * 20;     // Large, smoother continents
            const mountainHeight = mountainNoise.perlin2(x / 35, z / 35) * 15; // Rugged mountains
            const detailHeight = detailNoise.perlin2(x / 15, z / 15) * 4;     // Finer details

            const y = 8 + Math.floor(baseHeight + mountainHeight + detailHeight); // Increased base height

            // Water and beaches
            if (y < seaLevel) {
                for (let wy = y + 1; wy <= seaLevel; wy++) {
                    cubeMap.set(`${x}-${wy}-${z}`, { id: `${x}-${wy}-${z}`, pos: [x, wy, z], texture: Texture.Water });
                }
                cubeMap.set(`${x}-${y}-${z}`, { id: `${x}-${y}-${z}`, pos: [x, y, z], texture: Texture.Sand });
                heightMap.set(`${x}-${z}`, seaLevel);
            } else { // Land
                cubeMap.set(`${x}-${y}-${z}`, { id: `${x}-${y}-${z}`, pos: [x, y, z], texture: Texture.Grass });
                heightMap.set(`${x}-${z}`, y);
            }
            
            // Dirt/Sand/Stone layers, now extending deeper with a stone base
            for (let underY = y - 1; underY >= -10; underY--) {
                if (cubeMap.has(`${x}-${underY}-${z}`)) continue;

                let blockType = Texture.Stone;
                if (underY >= 0) { // Keep varied layers at and above y=0
                    if (underY > y - 4) { // Top layers
                        blockType = y < seaLevel + 2 ? Texture.Sand : Texture.Dirt;
                    } else { // Deeper layers with veins
                        const veinValue = veinNoise.perlin3(x / 8, underY / 8, z / 8);
                        if (veinValue > 0.35) blockType = Texture.Cobblestone;
                    }
                }
                // For underY < 0, blockType remains the default Texture.Stone
                cubeMap.set(`${x}-${underY}-${z}`, { id: `${x}-${underY}-${z}`, pos: [x, underY, z], texture: blockType });
            }
        }
    }

    // House Generation Function
    const generateHouse = (x: number, y: number, z: number, map: Map<string, Cube>) => {
        const width = 5 + Math.floor(Math.random() * 2) * 2; // odd number for centered door
        const depth = 6 + Math.floor(Math.random() * 3);
        const height = 4;
        const floorY = y - 1;

        // Floor and foundation
        for (let ix = -Math.floor(width / 2); ix <= Math.floor(width / 2); ix++) {
            for (let iz = -Math.floor(depth / 2); iz <= Math.floor(depth / 2); iz++) {
                map.set(`${x + ix}-${floorY}-${z + iz}`, { id: `${x + ix}-${floorY}-${z + iz}`, pos: [x + ix, floorY, z + iz], texture: Texture.Wood });
                map.set(`${x + ix}-${floorY - 1}-${z + iz}`, { id: `${x + ix}-${floorY - 1}-${z + iz}`, pos: [x + ix, floorY - 1, z + iz], texture: Texture.Cobblestone });
            }
        }
        
        // Walls
        for (let iy = 0; iy < height; iy++) {
            for (let i = -Math.floor(width / 2); i <= Math.floor(width / 2); i++) {
                // Front and back walls
                map.set(`${x + i}-${floorY + iy}-${z - Math.floor(depth / 2)}`, { id: `${x + i}-${floorY + iy}-${z - Math.floor(depth / 2)}`, pos: [x + i, floorY + iy, z - Math.floor(depth / 2)], texture: Texture.Wood });
                map.set(`${x + i}-${floorY + iy}-${z + Math.floor(depth / 2)}`, { id: `${x + i}-${floorY + iy}-${z + Math.floor(depth / 2)}`, pos: [x + i, floorY + iy, z + Math.floor(depth / 2)], texture: Texture.Wood });
            }
            for (let i = -Math.floor(depth / 2) + 1; i < Math.floor(depth / 2); i++) {
                // Side walls
                map.set(`${x - Math.floor(width / 2)}-${floorY + iy}-${z + i}`, { id: `${x - Math.floor(width / 2)}-${floorY + iy}-${z + i}`, pos: [x - Math.floor(width / 2), floorY + iy, z + i], texture: Texture.Wood });
                map.set(`${x + Math.floor(width / 2)}-${floorY + iy}-${z + i}`, { id: `${x + Math.floor(width / 2)}-${floorY + iy}-${z + i}`, pos: [x + Math.floor(width / 2), floorY + iy, z + i], texture: Texture.Wood });
            }
        }

        // Door
        map.delete(`${x}-${floorY}-${z - Math.floor(depth / 2)}`);
        map.delete(`${x}-${floorY + 1}-${z - Math.floor(depth / 2)}`);

        // Windows
        if (width > 5) {
            map.set(`${x - 2}-${floorY + 1}-${z - Math.floor(depth / 2)}`, { id: `${x - 2}-${floorY + 1}-${z - Math.floor(depth / 2)}`, pos: [x - 2, floorY + 1, z - Math.floor(depth / 2)], texture: Texture.Glass });
            map.set(`${x + 2}-${floorY + 1}-${z - Math.floor(depth / 2)}`, { id: `${x + 2}-${floorY + 1}-${z - Math.floor(depth / 2)}`, pos: [x + 2, floorY + 1, z - Math.floor(depth / 2)], texture: Texture.Glass });
        }

        // Roof
        for (let i = 0; i <= Math.floor(width / 2); i++) {
            for (let iz = -Math.floor(depth / 2) - 1; iz <= Math.floor(depth / 2) + 1; iz++) {
                map.set(`${x - Math.floor(width / 2) + i}-${floorY + height + i}-${z + iz}`, { id: `${x - Math.floor(width / 2) + i}-${floorY + height + i}-${z + iz}`, pos: [x - Math.floor(width / 2) + i, floorY + height + i, z + iz], texture: Texture.Bricks });
                map.set(`${x + Math.floor(width / 2) - i}-${floorY + height + i}-${z + iz}`, { id: `${x + Math.floor(width / 2) - i}-${floorY + height + i}-${z + iz}`, pos: [x + Math.floor(width / 2) - i, floorY + height + i, z + iz], texture: Texture.Bricks });
            }
        }
    };

    // Village Generation
    const villageCenters: {x: number, y: number, z: number}[] = [];
    const maxVillages = 5;
    const minVillageDistanceSq = 60 * 60; // Using squared distance to avoid sqrt

    // --- START: Force a village at the spawn point ---
    const spawnX = Math.floor(WORLD_WIDTH / 2);
    const spawnZ = Math.floor(WORLD_DEPTH / 2);
    const flattenRadius = 15;

    // First, calculate the average height around the spawn area to determine the village's ground level.
    let totalHeight = 0;
    let sampleCount = 0;
    for (let ix = -flattenRadius; ix <= flattenRadius; ix++) {
        for (let iz = -flattenRadius; iz <= flattenRadius; iz++) {
            const h = heightMap.get(`${spawnX + ix}-${spawnZ + iz}`);
            if (h !== undefined) {
                totalHeight += h;
                sampleCount++;
            }
        }
    }

    // If the area is below sea level, build an island. Otherwise, use the average height.
    let targetHeight = Math.round(totalHeight / sampleCount);
    if (targetHeight <= seaLevel) {
        targetHeight = seaLevel + 1;
    }

    // Second, modify the terrain to create a flat area for the village.
    for (let ix = -flattenRadius; ix <= flattenRadius; ix++) {
        for (let iz = -flattenRadius; iz <= flattenRadius; iz++) {
            const currentX = spawnX + ix;
            const currentZ = spawnZ + iz;
            const oldHeight = heightMap.get(`${currentX}-${currentZ}`);
            
            if (oldHeight === undefined) continue;

            // Remove any blocks that are above the new target height.
            if (oldHeight > targetHeight) {
                for (let y = oldHeight; y > targetHeight; y--) {
                    cubeMap.delete(`${currentX}-${y}-${currentZ}`);
                }
            }
            
            // Add blocks to build the terrain up to the target height. This will also overwrite water.
            for (let y = oldHeight + 1; y <= targetHeight; y++) {
                cubeMap.set(`${currentX}-${y}-${currentZ}`, { id: `${currentX}-${y}-${currentZ}`, pos: [currentX, y, currentZ], texture: Texture.Dirt });
            }

            // Ensure the surface block is always grass.
            cubeMap.set(`${currentX}-${targetHeight}-${currentZ}`, { id: `${currentX}-${targetHeight}-${currentZ}`, pos: [currentX, targetHeight, currentZ], texture: Texture.Grass });
            
            // Update the height map with the new ground level.
            heightMap.set(`${currentX}-${currentZ}`, targetHeight);
        }
    }

    // Add the guaranteed spawn village center. The house generation logic will build around this point.
    villageCenters.push({ x: spawnX, y: targetHeight, z: spawnZ });
    // --- END: Force a village at the spawn point ---

    for (let i = 0; i < 400 && villageCenters.length < maxVillages; i++) {
        const cx = Math.floor(Math.random() * (WORLD_WIDTH - 40)) + 20;
        const cz = Math.floor(Math.random() * (WORLD_DEPTH - 40)) + 20;
        const cy = heightMap.get(`${cx}-${cz}`);
        if (!cy || cy <= seaLevel + 1) continue;

        // Check distance from other villages
        const tooClose = villageCenters.some(center => {
            const dx = center.x - cx;
            const dz = center.z - cz;
            return (dx * dx + dz * dz) < minVillageDistanceSq;
        });
        if (tooClose) continue;

        // Check for flatness by checking the min/max height in the area.
        // This is more robust than checking against a single center point.
        let minHeight = Infinity;
        let maxHeight = -Infinity;
        let isValidArea = true;
        for (let ix = -10; ix <= 10; ix++) {
            for (let iz = -10; iz <= 10; iz++) {
                const ny = heightMap.get(`${cx + ix}-${cz + iz}`);
                // Ensure the entire build area is on land
                if (!ny || ny <= seaLevel) {
                    isValidArea = false;
                    break;
                }
                minHeight = Math.min(minHeight, ny);
                maxHeight = Math.max(maxHeight, ny);
            }
            if (!isValidArea) break;
        }

        // A generally flat area is one where the total height variation is small.
        if (isValidArea && (maxHeight - minHeight) <= 3) {
            villageCenters.push({ x: cx, y: cy, z: cz });
        }
    }

    // Generate houses around each center
    for (const center of villageCenters) {
        const housesToBuild = 3 + Math.floor(Math.random() * 5); // 3-7 houses
        for (let i = 0; i < housesToBuild; i++) {
            const angle = Math.random() * 2 * Math.PI;
            const radius = 10 + Math.random() * 15;
            const hx = Math.round(center.x + Math.cos(angle) * radius);
            const hz = Math.round(center.z + Math.sin(angle) * radius);
            const hy = heightMap.get(`${hx}-${hz}`);

            if (hy && hy > seaLevel + 1) {
                generateHouse(hx, hy + 1, hz, cubeMap);
            }
        }
    }


    // Tree Generation
    for (let i = 0; i < 500; i++) {
        const x = Math.floor(Math.random() * WORLD_WIDTH);
        const z = Math.floor(Math.random() * WORLD_DEPTH);
        
        const y = heightMap.get(`${x}-${z}`);
        if (y === undefined) continue;

        const groundTexture = cubeMap.get(`${x}-${y}-${z}`)?.texture;
        
        if (groundTexture === Texture.Grass) {
            // Trunk
            for (let j = 1; j <= 5; j++) {
                cubeMap.set(`${x}-${y + j}-${z}`, { id: `${x}-${y + j}-${z}`, pos: [x, y + j, z], texture: Texture.Log });
            }
            // Leaves
            for (let ly = y + 4; ly <= y + 7; ly++) {
                for (let lx = x - 2; lx <= x + 2; lx++) {
                    for (let lz = z - 2; lz <= z + 2; lz++) {
                        if (Math.random() > 0.3 && !cubeMap.has(`${lx}-${ly}-${lz}`)) {
                            cubeMap.set(`${lx}-${ly}-${lz}`, { id: `${lx}-${ly}-${lz}`, pos: [lx, ly, lz], texture: Texture.Leaf });
                        }
                    }
                }
            }
        }
    }

    const chunks = new Map<string, Cube[]>();
    const chunkVersions = new Map<string, number>();
    for (const cube of cubeMap.values()) {
        const [x, , z] = cube.pos;
        const chunkId = getChunkId(x, z);
        if (!chunks.has(chunkId)) {
            chunks.set(chunkId, []);
            chunkVersions.set(chunkId, 0);
        }
        chunks.get(chunkId)!.push(cube);
    }

    return { chunks, cubeMap, chunkVersions };
};


export const useStore = create<State>((set, get) => {
    const loadedCubes = localStorage.getItem('world');
    let initialState;
    if (loadedCubes) {
        try {
            // FIX: Ensure that the data loaded from localStorage is an array before processing it.
            // This type guard prevents runtime errors and resolves TypeScript's 'unknown' type inference issues.
            const parsedData = JSON.parse(loadedCubes);
            if (!Array.isArray(parsedData)) {
                throw new Error('Loaded world is not an array.');
            }
            const cubesArray: Cube[] = parsedData;
            const cubeMap = new Map<string, Cube>(cubesArray.map(c => [c.id, c]));
            const chunks = new Map<string, Cube[]>();
            const chunkVersions = new Map<string, number>();
            for (const cube of cubesArray) {
                const [x, , z] = cube.pos;
                const chunkId = getChunkId(x, z);
                if (!chunks.has(chunkId)) {
                    chunks.set(chunkId, []);
                    chunkVersions.set(chunkId, 0);
                }
                chunks.get(chunkId)!.push(cube);
            }
            initialState = { cubeMap, chunks, chunkVersions };
        } catch (e) {
            console.error("Failed to parse world from localStorage", e);
            initialState = getInitialWorldData();
        }
    } else {
        initialState = getInitialWorldData();
    }

    return {
        texture: Texture.Dirt,
        hotbar: [Texture.Grass, Texture.Dirt, Texture.Log, Texture.Wood, Texture.Stone, Texture.Cobblestone, Texture.Bricks, Texture.Glass, Texture.Sand],
        activeSlot: 0,
        isMenuOpen: false,
        chunks: initialState.chunks,
        chunkVersions: initialState.chunkVersions,
        cubeMap: initialState.cubeMap,
        selectedVoxel: null,
        addCube: (x, y, z) => {
            const { hotbar, activeSlot, cubeMap, chunks, chunkVersions } = get();
            const id = `${x}-${y}-${z}`;
            if (cubeMap.has(id)) return;

            const newCube: Cube = { id, pos: [x, y, z], texture: hotbar[activeSlot] };
            const chunkId = getChunkId(x, z);

            const newCubeMap = new Map(cubeMap);
            newCubeMap.set(id, newCube);
            
            const newChunks = new Map(chunks);
            const chunk = newChunks.get(chunkId) || [];
            newChunks.set(chunkId, [...chunk, newCube]);

            const newChunkVersions = new Map(chunkVersions);
            const incrementVersion = (cId: string) => {
                if (newChunks.has(cId)) {
                    newChunkVersions.set(cId, (newChunkVersions.get(cId) || 0) + 1);
                }
            };
            incrementVersion(chunkId);

            const chunkX = Math.floor(x / CHUNK_SIZE);
            const chunkZ = Math.floor(z / CHUNK_SIZE);
            if (x % CHUNK_SIZE === 0) incrementVersion(`${chunkX - 1}-${chunkZ}`);
            if ((x + 1) % CHUNK_SIZE === 0) incrementVersion(`${chunkX + 1}-${chunkZ}`);
            if (z % CHUNK_SIZE === 0) incrementVersion(`${chunkX}-${chunkZ - 1}`);
            if ((z + 1) % CHUNK_SIZE === 0) incrementVersion(`${chunkX}-${chunkZ + 1}`);

            set({ cubeMap: newCubeMap, chunks: newChunks, chunkVersions: newChunkVersions });
        },
        removeCube: (x, y, z) => {
            const { cubeMap, chunks, chunkVersions } = get();
            const id = `${x}-${y}-${z}`;
            if (!cubeMap.has(id)) return;

            const newCubeMap = new Map(cubeMap);
            newCubeMap.delete(id);

            const chunkId = getChunkId(x, z);
            const newChunks = new Map(chunks);
            const chunk = newChunks.get(chunkId);
            if (chunk) {
                newChunks.set(chunkId, chunk.filter(c => c.id !== id));
            }

            const newChunkVersions = new Map(chunkVersions);
            const incrementVersion = (cId: string) => {
                if (newChunks.has(cId)) {
                    newChunkVersions.set(cId, (newChunkVersions.get(cId) || 0) + 1);
                }
            };
            incrementVersion(chunkId);
            
            const chunkX = Math.floor(x / CHUNK_SIZE);
            const chunkZ = Math.floor(z / CHUNK_SIZE);
            if (x % CHUNK_SIZE === 0) incrementVersion(`${chunkX - 1}-${chunkZ}`);
            if ((x + 1) % CHUNK_SIZE === 0) incrementVersion(`${chunkX + 1}-${chunkZ}`);
            if (z % CHUNK_SIZE === 0) incrementVersion(`${chunkX}-${chunkZ - 1}`);
            if ((z + 1) % CHUNK_SIZE === 0) incrementVersion(`${chunkX}-${chunkZ + 1}`);

            set({ cubeMap: newCubeMap, chunks: newChunks, chunkVersions: newChunkVersions });
        },
        setTexture: (texture) => {
            const { hotbar, activeSlot } = get();
            const newHotbar = [...hotbar];
            newHotbar[activeSlot] = texture;
            set({ hotbar: newHotbar });
        },
        setActiveSlot: (slot) => {
            set({ activeSlot: slot });
        },
        setSelectedVoxel: (pos) => {
            set({ selectedVoxel: pos });
        },
        saveWorld: () => {
            const cubes = Array.from(get().cubeMap.values());
            localStorage.setItem('world', JSON.stringify(cubes));
        },
        resetWorld: () => {
            localStorage.removeItem('world');
            const { chunks, cubeMap, chunkVersions } = getInitialWorldData();
            set({ chunks, cubeMap, chunkVersions });
        },
        cycleHotbar: (direction) => {
            const { activeSlot, hotbar } = get();
            const nextSlot = (activeSlot + direction + hotbar.length) % hotbar.length;
            set({ activeSlot: nextSlot });
        },
        toggleMenu: () => {
            set(state => ({ isMenuOpen: !state.isMenuOpen }));
        }
    };
});