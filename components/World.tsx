import React, { useRef } from 'react';
import { Sky, Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// FIX: Define components as any to bypass TypeScript errors with JSX intrinsics
const AmbientLight = 'ambientLight' as any;
const DirectionalLight = 'directionalLight' as any;
// FIX: Changed from linear Fog to exponential FogExp2 to match the fog logic in Player.tsx
const FogExp2 = 'fogExp2' as any;

const CYCLE_DURATION_SECONDS = 60 * 5; // 5 minutes for a full day-night cycle

export const World = () => {
    // FIX: The Sky component from drei uses a BoxGeometry. The ref type must be specific
    // enough to be compatible with it, resolving the type error.
    // FIX: The ref for the Sky component requires a more specific material type. The component
    // uses a ShaderMaterial, which is now reflected in the Mesh's generic type argument.
    const skyRef = useRef<THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>>(null!);
    const ambientLightRef = useRef<THREE.AmbientLight>(null!);
    const directionalLightRef = useRef<THREE.DirectionalLight>(null!);
    const starsRef = useRef<THREE.Points>(null!);

    useFrame(() => {
        const timeOfDay = (performance.now() / 1000 / CYCLE_DURATION_SECONDS) % 1;
        const angle = timeOfDay * Math.PI * 2;

        const sunPosition = new THREE.Vector3(
            Math.cos(angle) * 120, // East-West movement
            Math.sin(angle) * 120, // Up-Down movement
            50 // Keep it slightly to one side
        );

        if (skyRef.current) {
            const material = skyRef.current.material as THREE.ShaderMaterial;
            material.uniforms.sunPosition.value.copy(sunPosition);
        }

        if (directionalLightRef.current) {
            directionalLightRef.current.position.copy(sunPosition);
            // Sun is visible when y > 0
            const lightIntensity = Math.max(0, Math.sin(angle));
            directionalLightRef.current.intensity = lightIntensity * 1.5;
        }

        if (ambientLightRef.current) {
            // Increased the minimum ambient light from 0.1 to 0.25 to make night less dark
            const ambientIntensity = Math.max(0.25, Math.sin(angle) * 0.5);
            ambientLightRef.current.intensity = ambientIntensity;
        }
        
        if (starsRef.current) {
            const material = starsRef.current.material as THREE.PointsMaterial;
             // Stars are visible when y < 0
            const starsOpacity = Math.max(0, -Math.sin(angle) * 2);
            material.opacity = Math.min(1, starsOpacity);
            material.transparent = true;
        }
    });

    return (
        <>
            <Sky ref={skyRef} sunPosition={[0, 50, 100]} />
            <Stars ref={starsRef} radius={300} depth={50} count={5000} factor={6} saturation={0} fade speed={1} />
            <AmbientLight ref={ambientLightRef} intensity={0.6} />
            <DirectionalLight ref={directionalLightRef} intensity={1.0} castShadow name="sun" />
            {/* FIX: Use exponential fog to allow density changes for underwater effect */}
            <FogExp2 attach="fog" args={['#ADD8E6', 0.005]} />
        </>
    );
};
