import React from 'react';
import { useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { useStore, Cube as CubeType } from '../hooks/useStore';
import { Texture } from '../types';
import { transparentTextures, blockMaterials } from '../constants';

// FIX: Define component as any to bypass TypeScript errors with JSX intrinsics
const Mesh = 'mesh' as any;

// Helper to get the correct material for a specific face of a block
const faceToIndex = { px: 0, nx: 1, py: 2, ny: 3, pz: 4, nz: 5 };
const getMaterialForFace = (texture: Texture, face: keyof typeof faceToIndex): THREE.Material => {
    const material = blockMaterials[texture];
    if (Array.isArray(material)) {
        return material[faceToIndex[face]];
    }
    return material;
};

// A utility to merge multiple geometries into a single one for performance.
const mergeGeometries = (geometries: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    if (geometries.length === 0) return new THREE.BufferGeometry();

    let totalVertices = 0;
    geometries.forEach(geom => {
        totalVertices += geom.attributes.position.count;
    });

    const mergedPositions = new Float32Array(totalVertices * 3);
    const mergedNormals = new Float32Array(totalVertices * 3);
    const mergedUvs = new Float32Array(totalVertices * 2);
    const mergedIndices = new Uint32Array(geometries.reduce((acc, geom) => acc + (geom.index ? geom.index.count : 0), 0));

    let positionOffset = 0;
    let normalOffset = 0;
    let uvOffset = 0;
    let indexOffset = 0;
    let vertexOffset = 0;

    geometries.forEach(geom => {
        mergedPositions.set(geom.attributes.position.array, positionOffset);
        mergedNormals.set(geom.attributes.normal.array, normalOffset);
        mergedUvs.set(geom.attributes.uv.array, uvOffset);

        if (geom.index) {
            for (let i = 0; i < geom.index.count; i++) {
                mergedIndices[indexOffset + i] = geom.index.array[i] + vertexOffset;
            }
            indexOffset += geom.index.count;
        }

        positionOffset += geom.attributes.position.array.length;
        normalOffset += geom.attributes.normal.array.length;
        uvOffset += geom.attributes.uv.array.length;
        vertexOffset += geom.attributes.position.count;
    });

    const mergedGeometry = new THREE.BufferGeometry();
    mergedGeometry.setAttribute('position', new THREE.BufferAttribute(mergedPositions, 3));
    mergedGeometry.setAttribute('normal', new THREE.BufferAttribute(mergedNormals, 3));
    mergedGeometry.setAttribute('uv', new THREE.BufferAttribute(mergedUvs, 2));
    mergedGeometry.setIndex(new THREE.BufferAttribute(mergedIndices, 1));

    return mergedGeometry;
}

interface ChunkProps {
    chunkId: string;
    cubesInChunk: CubeType[];
    version: number;
}

const Chunk: React.FC<ChunkProps> = React.memo(({ chunkId, cubesInChunk, version }) => {
    const mergedMeshes = useMemo(() => {
        const { cubeMap } = useStore.getState();
        const geometriesByMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
        const basePlane = new THREE.PlaneGeometry(1, 1);

        for (const cube of cubesInChunk) {
            const { pos, texture } = cube;
            const [x, y, z] = pos;
            
            const isCurrentCubeTransparent = transparentTextures.has(texture);

            const isFaceVisible = (neighborId: string) => {
                const neighbor = cubeMap.get(neighborId);
                if (!neighbor) return true; // Face visible if next to air.
                const neighborTexture = neighbor.texture;
                const isNeighborTransparent = transparentTextures.has(neighborTexture);
                
                if (isCurrentCubeTransparent) {
                    if (isNeighborTransparent) {
                        if (neighborTexture === texture) return false;
                        return texture > neighborTexture;
                    }
                    return true;
                }
                return isNeighborTransparent;
            };

            const faces = {
                px: { visible: isFaceVisible(`${x + 1}-${y}-${z}`), rotation: [0, Math.PI / 2, 0], position: [x + 0.5, y, z] },
                nx: { visible: isFaceVisible(`${x - 1}-${y}-${z}`), rotation: [0, -Math.PI / 2, 0], position: [x - 0.5, y, z] },
                py: { visible: isFaceVisible(`${x}-${y + 1}-${z}`), rotation: [-Math.PI / 2, 0, 0], position: [x, y + 0.5, z] },
                ny: { visible: isFaceVisible(`${x}-${y - 1}-${z}`), rotation: [Math.PI / 2, 0, 0], position: [x, y - 0.5, z] },
                pz: { visible: isFaceVisible(`${x}-${y}-${z + 1}`), rotation: [0, 0, 0], position: [x, y, z + 0.5] },
                nz: { visible: isFaceVisible(`${x}-${y}-${z - 1}`), rotation: [0, Math.PI, 0], position: [x, y, z - 0.5] },
            };

            for (const [faceName, data] of Object.entries(faces)) {
                if (data.visible) {
                    const material = getMaterialForFace(texture, faceName as keyof typeof faceToIndex);
                    const geo = basePlane.clone();
                    const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...data.rotation as [number, number, number])).setPosition(new THREE.Vector3(...data.position as [number, number, number]));
                    geo.applyMatrix4(matrix);

                    if (!geometriesByMaterial.has(material)) {
                        geometriesByMaterial.set(material, []);
                    }
                    geometriesByMaterial.get(material)!.push(geo);
                }
            }
        }
        
        basePlane.dispose();

        return Array.from(geometriesByMaterial.entries()).map(([material, geometries], index) => ({
            key: `${material.uuid}-${index}`,
            geometry: mergeGeometries(geometries),
            material: material,
        }));

    }, [cubesInChunk, version]);

    const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!e.face || !e.point) return;

        // By placing getState() inside the callback, we ensure we always get the
        // latest version of the actions without needing to subscribe the component
        // or pass them as dependencies to useCallback.
        const { addCube, removeCube } = useStore.getState();

        const posToRemove = new THREE.Vector3().copy(e.point).addScaledVector(e.face.normal, -0.5).round();
        const posToAdd = posToRemove.clone().add(e.face.normal);

        if (e.button === 2) { // Right click to place
            addCube(posToAdd.x, posToAdd.y, posToAdd.z);
        } else if (e.button === 0) { // Left click to remove
            removeCube(posToRemove.x, posToRemove.y, posToRemove.z);
        }
    }, []);

    if (cubesInChunk.length === 0) return null;

    return (
        <>
            {mergedMeshes.map(({ key, geometry, material }) => (
                <Mesh
                    key={key}
                    geometry={geometry}
                    material={material}
                    onClick={handleClick}
                    renderOrder={material.userData.renderOrder || 0}
                />
            ))}
        </>
    );
});


export const Cubes = () => {
    const chunks = useStore((state) => state.chunks);
    const chunkVersions = useStore((state) => state.chunkVersions);

    return (
        <>
            {Array.from(chunks.entries()).map(([chunkId, cubes]) => (
                <Chunk key={chunkId} chunkId={chunkId} cubesInChunk={cubes} version={chunkVersions.get(chunkId) || 0} />
            ))}
        </>
    );
};