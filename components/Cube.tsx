
import React, { useCallback } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { Texture } from '../types';
import { useStore } from '../hooks/useStore';
import { blockMaterials } from '../constants';

// FIX: Define components as any to bypass TypeScript errors with JSX intrinsics
const Group = 'group' as any;
const Mesh = 'mesh' as any;

interface CubeProps {
    id: string;
    position: [number, number, number];
    texture: Texture;
    visibleFaces: {
        px: boolean;
        nx: boolean;
        py: boolean;
        ny: boolean;
        pz: boolean;
        nz: boolean;
    };
}

const planeGeometry = new THREE.PlaneGeometry(1, 1);
const faceToIndex = { px: 0, nx: 1, py: 2, ny: 3, pz: 4, nz: 5 };

const getMaterialForFace = (texture: Texture, face: keyof typeof faceToIndex) => {
    const material = blockMaterials[texture];
    if (Array.isArray(material)) {
        return material[faceToIndex[face]];
    }
    return material;
};

export const Cube: React.FC<CubeProps> = ({ id, position, texture, visibleFaces }) => {
    const addCube = useStore(state => state.addCube);
    const removeCube = useStore(state => state.removeCube);

    const hasVisibleFaces = Object.values(visibleFaces).some(v => v);
    if (!hasVisibleFaces) {
        return null;
    }

    const createClickHandler = useCallback((normal: [number, number, number]) => (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        const [x, y, z] = position;
        if (e.button === 2) { // Right click to place
            addCube(x + normal[0], y + normal[1], z + normal[2]);
        } else if (e.button === 0) { // Left click to remove
            removeCube(x, y, z);
        }
    }, [position, addCube, removeCube]);


    return (
        <Group position={position}>
            {visibleFaces.px && (
                <Mesh 
                    position={[0.5, 0, 0]} 
                    rotation={[0, Math.PI / 2, 0]} 
                    geometry={planeGeometry} 
                    material={getMaterialForFace(texture, 'px')}
                    onClick={createClickHandler([1, 0, 0])}
                />
            )}
            {visibleFaces.nx && (
                <Mesh 
                    position={[-0.5, 0, 0]} 
                    rotation={[0, -Math.PI / 2, 0]} 
                    geometry={planeGeometry} 
                    material={getMaterialForFace(texture, 'nx')}
                    onClick={createClickHandler([-1, 0, 0])}
                />
            )}
            {visibleFaces.py && (
                <Mesh 
                    position={[0, 0.5, 0]} 
                    rotation={[-Math.PI / 2, 0, 0]} 
                    geometry={planeGeometry} 
                    material={getMaterialForFace(texture, 'py')}
                    onClick={createClickHandler([0, 1, 0])}
                />
            )}
            {visibleFaces.ny && (
                <Mesh 
                    position={[0, -0.5, 0]} 
                    rotation={[Math.PI / 2, 0, 0]} 
                    geometry={planeGeometry} 
                    material={getMaterialForFace(texture, 'ny')}
                    onClick={createClickHandler([0, -1, 0])}
                />
            )}
            {visibleFaces.pz && (
                <Mesh 
                    position={[0, 0, 0.5]} 
                    rotation={[0, 0, 0]} 
                    geometry={planeGeometry} 
                    material={getMaterialForFace(texture, 'pz')}
                    onClick={createClickHandler([0, 0, 1])}
                />
            )}
            {visibleFaces.nz && (
                <Mesh 
                    position={[0, 0, -0.5]} 
                    rotation={[0, Math.PI, 0]} 
                    geometry={planeGeometry} 
                    material={getMaterialForFace(texture, 'nz')}
                    onClick={createClickHandler([0, 0, -1])}
                />
            )}
        </Group>
    );
};