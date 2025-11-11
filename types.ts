
import * as THREE from 'three';

export enum Texture {
    Dirt = 'dirt',
    Grass = 'grass',
    Glass = 'glass',
    Wood = 'wood',
    Log = 'log',
    Stone = 'stone',
    Leaf = 'leaf',
    Cobblestone = 'cobblestone',
    Bricks = 'bricks',
    Sand = 'sand',
    Water = 'water',
}

export type BlockMaterials = { [key in Texture]: THREE.Material | THREE.Material[] };