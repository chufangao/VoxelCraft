import * as THREE from 'three';
import { Texture, BlockMaterials } from './types';
import { blockTextures } from './textures';

export const PLAYER_SPEED = 5;
export const PLAYER_JUMP_FORCE = 6;

export const CHUNK_SIZE = 16;

export const WORLD_WIDTH = 256;
export const WORLD_DEPTH = 256;
export const WORLD_HEIGHT_SCALE = 15;

// This object will hold all created materials to avoid duplication.
const materialsCache: { [key: string]: THREE.Material } = {};

const createMaterial = (texture: THREE.Texture, transparent = false, opacity = 1, renderOrder = 0): THREE.MeshLambertMaterial => {
    const key = `${texture.uuid}-${transparent}-${opacity}-${renderOrder}`;
    if (materialsCache[key]) {
        return materialsCache[key] as THREE.MeshLambertMaterial;
    }
    const material = new THREE.MeshLambertMaterial({
        map: texture,
        transparent,
        opacity: transparent ? opacity : 1,
    });

    if (transparent) {
        material.depthWrite = false;
        // FIX: Property 'renderOrder' does not exist on type 'MeshLambertMaterial'.
        // It's a property of Object3D (like a Mesh), not the material.
        // We store it in userData to be accessed and applied to the Mesh component later.
        material.userData.renderOrder = renderOrder;
    }

    materialsCache[key] = material;
    return material;
};

// A "giant dictionary" defining all properties for each block type.
interface BlockDefinition {
    textures: {
        top: THREE.Texture;
        bottom: THREE.Texture;
        side: THREE.Texture;
    };
    transparent?: boolean;
    opacity?: number;
    renderOrder?: number;
}

export const blockDefinitions: { [key in Texture]: BlockDefinition } = {
    [Texture.Dirt]: {
        textures: blockTextures[Texture.Dirt],
    },
    [Texture.Grass]: {
        textures: blockTextures[Texture.Grass],
    },
    [Texture.Glass]: {
        textures: blockTextures[Texture.Glass],
        transparent: true,
        opacity: 0.5,
        renderOrder: 1, // Render glass after other transparent objects
    },
    [Texture.Wood]: { // Wood Planks
        textures: blockTextures[Texture.Wood],
    },
    [Texture.Log]: {
        textures: blockTextures[Texture.Log],
    },
    [Texture.Stone]: {
        textures: blockTextures[Texture.Stone],
    },
    [Texture.Leaf]: {
        textures: blockTextures[Texture.Leaf],
        transparent: true,
        opacity: 0.8,
    },
    [Texture.Cobblestone]: {
        textures: blockTextures[Texture.Cobblestone],
    },
    [Texture.Bricks]: {
        textures: blockTextures[Texture.Bricks],
    },
    [Texture.Sand]: {
        textures: blockTextures[Texture.Sand],
    },
    [Texture.Water]: {
        textures: blockTextures[Texture.Water],
        transparent: true,
        opacity: 0.5,
    },
};

// Dynamically generate the final `blockMaterials` object from the definitions.
const generateBlockMaterials = (): BlockMaterials => {
    const materials: Partial<BlockMaterials> = {};

    for (const textureKey in blockDefinitions) {
        const key = textureKey as Texture;
        const def = blockDefinitions[key];

        const topMat = createMaterial(def.textures.top, def.transparent, def.opacity, def.renderOrder);
        const bottomMat = createMaterial(def.textures.bottom, def.transparent, def.opacity, def.renderOrder);
        const sideMat = createMaterial(def.textures.side, def.transparent, def.opacity, def.renderOrder);
        
        // If all faces use the same material, return a single material object for efficiency.
        if (topMat === bottomMat && topMat === sideMat) {
            materials[key] = topMat;
        } else {
            materials[key] = [
                sideMat,   // right
                sideMat,   // left
                topMat,    // top
                bottomMat, // bottom
                sideMat,   // front
                sideMat,   // back
            ];
        }
    }
    return materials as BlockMaterials;
};

export const blockMaterials = generateBlockMaterials();

// Export a set of transparent texture types for culling logic, derived from the definitions.
export const transparentTextures = new Set<Texture>(
    Object.entries(blockDefinitions)
        .filter(([, def]) => def.transparent)
        .map(([texture]) => texture as Texture)
);