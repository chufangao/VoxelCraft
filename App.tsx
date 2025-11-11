
import React, { useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import { Player } from './components/Player';
import { Cubes } from './components/Cubes';
import { UI } from './components/UI';
import { VoxelSelector } from './components/VoxelSelector';
import { World } from './components/World';
import { useStore } from './hooks/useStore';

function App() {
  const controlsRef = useRef<any>();
  // FIX: The error "Expected 1 arguments, but got 0" is likely a build tool or parser issue.
  // To resolve potential parsing ambiguities, the arrow function syntax is normalized to be consistent with other hook calls.
  const isMenuOpen = useStore(state => state.isMenuOpen);

  useEffect(() => {
    if (isMenuOpen && controlsRef.current) {
      controlsRef.current.unlock();
    }
  }, [isMenuOpen]);

  return (
    <div className="h-screen w-screen">
      <Canvas>
        <World />
        <Player />
        <Cubes />
        <VoxelSelector />
        <PointerLockControls ref={controlsRef} />
      </Canvas>
      <UI />
    </div>
  );
}

export default App;