import React from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../hooks/useStore';

// Memoize geometry and material to prevent re-creation on every render.
// This is more performant and avoids potential issues with the React reconciler,
// which was causing the "invalid hook call" error.
const boxGeo = new THREE.BoxGeometry(1.001, 1.001, 1.001);
const edges = new THREE.EdgesGeometry(boxGeo);
const lineMaterial = new THREE.LineBasicMaterial({ color: 'black', depthTest: true, linewidth: 2 });

// FIX: Define components as any to bypass TypeScript errors with JSX intrinsics
const LineSegments = 'lineSegments' as any;
const Primitive = 'primitive' as any;

// This component handles raycasting to find the voxel the player is looking at
// and renders an outline around it.
const screenCenter = new THREE.Vector2(0, 0);

export const VoxelSelector = () => {
    const { camera, scene } = useThree();
    // Zustand state for the currently selected voxel's position
    const selectedVoxel = useStore(state => state.selectedVoxel);
    const setSelectedVoxel = useStore(state => state.setSelectedVoxel);


    // Ref to keep track of the last selected voxel ID to avoid unnecessary state updates
    const lastSelectedId = React.useRef<string | null>(null);
    
    // Memoize the raycaster for performance
    const raycaster = React.useMemo(() => {
        const rc = new THREE.Raycaster();
        rc.far = 8; // Set player's reach distance
        return rc;
    }, []);

    useFrame(() => {
        // Raycast from the center of the camera
        // FIX: The raycaster requires a THREE.Vector2 object, not a plain object. A constant is used for performance.
        raycaster.setFromCamera(screenCenter, camera);
        
        // Intersect with mesh objects in the scene, ignoring other object types like lines
        const meshes = scene.children.filter(child => child.type === 'Mesh');
        const intersects = raycaster.intersectObjects(meshes, false);

        if (intersects.length > 0) {
            const intersect = intersects[0];
            // Ensure we have a valid intersection with face and point data
            if (intersect.face && intersect.point) {
                // Calculate the position of the voxel being targeted.
                // This logic is the same as in the click handler for breaking blocks.
                const pos = new THREE.Vector3()
                    .copy(intersect.point)
                    .addScaledVector(intersect.face.normal, -0.5)
                    .round();

                const voxelId = `${pos.x}-${pos.y}-${pos.z}`;
                
                // If the targeted voxel has changed, update the global state
                if (lastSelectedId.current !== voxelId) {
                    setSelectedVoxel([pos.x, pos.y, pos.z]);
                    lastSelectedId.current = voxelId;
                }
                return; // Exit early since we found a voxel
            }
        }

        // If no valid intersection is found, clear the selection
        if (lastSelectedId.current !== null) {
            setSelectedVoxel(null);
            lastSelectedId.current = null;
        }
    });

    // If no voxel is selected, render nothing
    if (!selectedVoxel) {
        return null;
    }

    return (
        // Use lineSegments to render the outline.
        // The `key` prop was removed to prevent re-mounting the component on every
        // position change, which was causing the React error #185. Updating the position
        // in-place is more performant and stable.
        <LineSegments position={selectedVoxel}>
            <Primitive object={edges} attach="geometry" />
            <Primitive object={lineMaterial} attach="material" />
        </LineSegments>
    );
};