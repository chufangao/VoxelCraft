
import * as THREE from 'three';
import { Texture } from './types';

const TEXTURE_WIDTH = 4;
const TEXTURE_HEIGHT = 4;
const TEXTURE_SIZE = TEXTURE_WIDTH * TEXTURE_HEIGHT;

// Helper to convert a 4x4 color grid to a Uint8Array for a DataTexture.
// It now supports a special '#00000000' string for full transparency.
const createTextureData = (colors: string[][]): Uint8Array => {
    const data = new Uint8Array(4 * TEXTURE_SIZE);
    for (let i = 0; i < TEXTURE_SIZE; i++) {
        const row = Math.floor(i / TEXTURE_WIDTH);
        const col = i % TEXTURE_WIDTH;
        const colorStr = colors[row][col];
        const stride = i * 4;
        
        if (colorStr === '#00000000') { // Handle full transparency
            data[stride] = 0;
            data[stride + 1] = 0;
            data[stride + 2] = 0;
            data[stride + 3] = 0;
        } else {
            const color = new THREE.Color(colorStr);
            data[stride] = Math.floor(color.r * 255);
            data[stride + 1] = Math.floor(color.g * 255);
            data[stride + 2] = Math.floor(color.b * 255);
            data[stride + 3] = 255; // Alpha channel (fully opaque)
        }
    }
    return data;
};


// --- Define Texture Color Palettes ---

// Even brighter stone/cobblestone
const stoneColors = [
    ['#DCDCDC', '#D3D3D3', '#C8C8C8', '#DCDCDC'],
    ['#D3D3D3', '#E0E0E0', '#DCDCDC', '#D3D3D3'],
    ['#C8C8C8', '#DCDCDC', '#D3D3D3', '#E0E0E0'],
    ['#DCDCDC', '#C8C8C8', '#E0E0E0', '#D3D3D3'],
];
const cobblestoneColors = [
    ['#C0C0C0', '#D3D3D3', '#B0B0B0', '#D3D3D3'],
    ['#D3D3D3', '#B0B0B0', '#C0C0C0', '#B0B0B0'],
    ['#B0B0B0', '#D3D3D3', '#B0B0B0', '#C0C0C0'],
    ['#C0C0C0', '#B0B0B0', '#D3D3D3', '#D3D3D3'],
];

// Much lighter, warmer, sandy dirt
const dirtColors = [
    ['#EADCB9', '#CDBA93', '#EADCB9', '#D9C9A8'],
    ['#D9C9A8', '#EADCB9', '#CDBA93', '#EADCB9'],
    ['#CDBA93', '#D9C9A8', '#EADCB9', '#CDBA93'],
    ['#EADCB9', '#CDBA93', '#D9C9A8', '#EADCB9'],
];

// Vibrant, sunny grass
const grassTopColors = [
    ['#9ACD32', '#7CFC00', '#ADFF2F', '#90EE90'],
    ['#7CFC00', '#ADFF2F', '#90EE90', '#7CFC00'],
    ['#ADFF2F', '#90EE90', '#7CFC00', '#9ACD32'],
    ['#90EE90', '#7CFC00', '#9ACD32', '#ADFF2F'],
];

// Flipped grass side texture to have grass on top
const grassSideColors = [
    ['#EADCB9', '#CDBA93', '#D9C9A8', '#EADCB9'], // Dirt
    ['#D9C9A8', '#EADCB9', '#CDBA93', '#D9C9A8'], // Dirt
    ['#CDBA93', '#D9C9A8', '#EADCB9', '#CDBA93'], // Dirt
    ['#9ACD32', '#7CFC00', '#ADFF2F', '#90EE90'], // Top layer of grass
];

// Lighter, sun-bleached wood planks and even lighter log colors
const woodPlankColors = [
    ['#F0DBC1', '#F0DBC1', '#F0DBC1', '#F0DBC1'],
    ['#E6CCA8', '#E6CCA8', '#E6CCA8', '#E6CCA8'],
    ['#F0DBC1', '#F0DBC1', '#F0DBC1', '#F0DBC1'],
    ['#D9B992', '#D9B992', '#D9B992', '#D9B992'],
];
const logSideColors = [
    ['#B9936C', '#D2B48C', '#B9936C', '#D2B48C'],
    ['#B9936C', '#D2B48C', '#B9936C', '#D2B48C'],
    ['#B9936C', '#D2B48C', '#B9936C', '#D2B48C'],
    ['#B9936C', '#D2B48C', '#B9936C', '#D2B48C'],
];
const logTopColors = [
    ['#F5DEB3', '#F5DEB3', '#F5DEB3', '#F5DEB3'],
    ['#F5DEB3', '#B9936C', '#B9936C', '#F5DEB3'],
    ['#F5DEB3', '#B9936C', '#B9936C', '#F5DEB3'],
    ['#F5DEB3', '#F5DEB3', '#F5DEB3', '#F5DEB3'],
];

// Brighter bricks
const bricksColors = [
    ['#CD5C5C', '#CD5C5C', '#BC5353', '#CD5C5C'],
    ['#F08080', '#F08080', '#F08080', '#F08080'],
    ['#BC5353', '#CD5C5C', '#BC5353', '#BC5353'],
    ['#F08080', '#F08080', '#F08080', '#F08080'],
];

// Brighter sand
const sandColors = [
    ['#FAFAD2', '#FFFACD', '#FAFAD2', '#FFFACD'],
    ['#FFFACD', '#FAFAD2', '#FFFACD', '#FAFAD2'],
    ['#FAFAD2', '#FFFACD', '#FAFAD2', '#FFFACD'],
    ['#FFFACD', '#FAFAD2', '#FFFACD', '#FAFAD2'],
];

// Lighter leaves with more transparency
const leafColors = [
    ['#32CD32', '#228B22', '#32CD32', '#00000000'],
    ['#228B22', '#00000000', '#32CD32', '#228B22'],
    ['#32CD32', '#00000000', '#00000000', '#32CD32'],
    ['#00000000', '#32CD32', '#228B22', '#32CD32'],
];

// New Glass Texture with transparency and highlights
const glassColors = [
    ['#00000000', '#FFFFFF', '#00000000', '#00000000'],
    ['#FFFFFF', '#00000000', '#00000000', '#FFFFFF'],
    ['#00000000', '#00000000', '#FFFFFF', '#00000000'],
    ['#00000000', '#FFFFFF', '#00000000', '#00000000'],
];

// Calmer, lighter water texture
const waterColors = [
    ['#6DB9BE', '#85C5C9', '#6DB9BE', '#99D5D9'],
    ['#85C5C9', '#99D5D9', '#85C5C9', '#6DB9BE'],
    ['#6DB9BE', '#85C5C9', '#99D5D9', '#85C5C9'],
    ['#99D5D9', '#6DB9BE', '#85C5C9', '#99D5D9'],
];


// --- Create Data Arrays from Palettes ---

const stoneData = createTextureData(stoneColors);
const dirtData = createTextureData(dirtColors);
const grassTopData = createTextureData(grassTopColors);
const grassSideData = createTextureData(grassSideColors);
const woodPlankData = createTextureData(woodPlankColors);
const logSideData = createTextureData(logSideColors);
const logTopData = createTextureData(logTopColors);
const cobblestoneData = createTextureData(cobblestoneColors);
const bricksData = createTextureData(bricksColors);
const sandData = createTextureData(sandColors);
const leafData = createTextureData(leafColors);
const glassData = createTextureData(glassColors);
const waterData = createTextureData(waterColors);


// --- Create and Configure Texture Objects ---

// Helper to configure a DataTexture for a pixelated look
const createTextureObject = (data: Uint8Array): THREE.DataTexture => {
    const texture = new THREE.DataTexture(data, TEXTURE_WIDTH, TEXTURE_HEIGHT, THREE.RGBAFormat);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    return texture;
};


// The single, scalable dictionary of all block textures.
export const blockTextures = {
    [Texture.Stone]: {
        top: createTextureObject(stoneData),
        bottom: createTextureObject(stoneData),
        side: createTextureObject(stoneData),
    },
    [Texture.Dirt]: {
        top: createTextureObject(dirtData),
        bottom: createTextureObject(dirtData),
        side: createTextureObject(dirtData),
    },
    [Texture.Grass]: {
        top: createTextureObject(grassTopData),
        bottom: createTextureObject(dirtData),
        side: createTextureObject(grassSideData),
    },
    [Texture.Wood]: { // Wood Planks
        top: createTextureObject(woodPlankData),
        bottom: createTextureObject(woodPlankData),
        side: createTextureObject(woodPlankData),
    },
    [Texture.Log]: {
        top: createTextureObject(logTopData),
        bottom: createTextureObject(logTopData),
        side: createTextureObject(logSideData),
    },
    [Texture.Cobblestone]: {
        top: createTextureObject(cobblestoneData),
        bottom: createTextureObject(cobblestoneData),
        side: createTextureObject(cobblestoneData),
    },
    [Texture.Bricks]: {
        top: createTextureObject(bricksData),
        bottom: createTextureObject(bricksData),
        side: createTextureObject(bricksData),
    },
    [Texture.Sand]: {
        top: createTextureObject(sandData),
        bottom: createTextureObject(sandData),
        side: createTextureObject(sandData),
    },
    [Texture.Leaf]: {
        top: createTextureObject(leafData),
        bottom: createTextureObject(leafData),
        side: createTextureObject(leafData),
    },
    [Texture.Glass]: {
        top: createTextureObject(glassData),
        bottom: createTextureObject(glassData),
        side: createTextureObject(glassData),
    },
    [Texture.Water]: {
        top: createTextureObject(waterData),
        bottom: createTextureObject(waterData),
        side: createTextureObject(waterData),
    },
};
