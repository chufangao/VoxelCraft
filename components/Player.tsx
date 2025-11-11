import React, { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useKeyboard } from '../hooks/useKeyboard';
import { useStore } from '../hooks/useStore';
import { Texture } from '../types';
import { PLAYER_SPEED, WORLD_WIDTH, WORLD_HEIGHT_SCALE, WORLD_DEPTH } from '../constants';

// Reusable vectors for movement calculation to avoid creating new objects in the render loop.
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();
const forwardVector = new THREE.Vector3();
const rightVector = new THREE.Vector3();

// Define day and night colors for fog
const dayWaterColor = new THREE.Color(0x6DB9BE);
const nightWaterColor = new THREE.Color(0x0a2a2c); // Dark teal
const daySkyColor = new THREE.Color(0xADD8E6);
const nightSkyColor = new THREE.Color(0x050510); // Very dark blue

export const Player = () => {
    const { camera, scene } = useThree();
    const { moveForward, moveBackward, moveLeft, moveRight, flyUp, flyDown } = useKeyboard();
    const cubeMap = useStore(state => state.cubeMap);
    
    useEffect(() => {
        camera.position.set(WORLD_WIDTH / 2, WORLD_HEIGHT_SCALE + 5, WORLD_DEPTH / 2);
    }, []);
    
    useFrame((_, delta) => {
        // --- Calculate player's intended velocity ---
        camera.getWorldDirection(forwardVector);
        forwardVector.y = 0;
        forwardVector.normalize();

        rightVector.crossVectors(forwardVector, camera.up);
        
        const forwardSpeed = (moveForward ? 1 : 0) - (moveBackward ? 1 : 0);
        const sideSpeed = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        
        direction.set(0, 0, 0)
            .addScaledVector(forwardVector, forwardSpeed)
            .addScaledVector(rightVector, sideSpeed);
        
        if (forwardSpeed !== 0 || sideSpeed !== 0) {
            direction.normalize();
        }
        
        velocity.set(
            direction.x * PLAYER_SPEED * delta,
            ((flyUp ? 1 : 0) - (flyDown ? 1 : 0)) * PLAYER_SPEED * delta,
            direction.z * PLAYER_SPEED * delta
        );

        camera.position.add(velocity);

        // --- Dynamic Fog Effect ---
        if (scene.fog) {
            const sun = scene.getObjectByName('sun') as THREE.DirectionalLight | undefined;
            const lightIntensity = sun ? THREE.MathUtils.clamp(sun.intensity / 1.5, 0, 1) : 1;
            
            const currentSkyColor = new THREE.Color().lerpColors(nightSkyColor, daySkyColor, lightIntensity);
            const currentWaterColor = new THREE.Color().lerpColors(nightWaterColor, dayWaterColor, lightIntensity);
            
            const playerPos = camera.position;
            const blockId = `${Math.floor(playerPos.x)}-${Math.floor(playerPos.y)}-${Math.floor(playerPos.z)}`;
            const currentBlock = cubeMap.get(blockId);

            if (currentBlock?.texture === Texture.Water) {
                (scene.fog as THREE.FogExp2).color.set(currentWaterColor);
                (scene.fog as THREE.FogExp2).density = 0.1;
            } else {
                (scene.fog as THREE.FogExp2).color.set(currentSkyColor);
                (scene.fog as THREE.FogExp2).density = 0.005;
            }
        }
    });

    return null;
};
