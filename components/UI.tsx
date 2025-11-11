

import React, { useEffect } from 'react';
import * as THREE from 'three';
import { useStore } from '../hooks/useStore';
import { Texture } from '../types';
import { blockDefinitions } from '../constants';

const Crosshair = () => (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white text-4xl pointer-events-none">
        +
    </div>
);

// --- Helper to generate data URL from a texture ---
const textureUrlCache = new Map<string, string>();
const getTextureUrl = (texture: THREE.DataTexture): string => {
    if (textureUrlCache.has(texture.uuid)) {
        return textureUrlCache.get(texture.uuid)!;
    }

    const { data, width, height } = texture.image;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
        const bytesPerRow = width * 4;
        const flippedData = new Uint8Array(data.length);

        for (let row = 0; row < height; row++) {
            const sourceRow = height - 1 - row;
            const sourceOffset = sourceRow * bytesPerRow;
            const destOffset = row * bytesPerRow;
            const rowData = data.subarray(sourceOffset, sourceOffset + bytesPerRow);
            flippedData.set(rowData, destOffset);
        }
        
        const clampedData = new Uint8ClampedArray(flippedData.buffer);
        const imageData = new ImageData(clampedData, width, height);
        ctx.putImageData(imageData, 0, 0);
        
        const dataUrl = canvas.toDataURL();
        textureUrlCache.set(texture.uuid, dataUrl);
        return dataUrl;
    }
    return ''; // fallback
};


// --- Reusable 3D block preview for UI ---
const BlockPreview = ({ textureType }: { textureType: Texture }) => {
    const def = blockDefinitions[textureType];
    const topTexture = def.textures.top as THREE.DataTexture;
    const sideTexture = def.textures.side as THREE.DataTexture;
    const topTextureUrl = getTextureUrl(topTexture);
    const sideTextureUrl = getTextureUrl(sideTexture);
    
    const faceStyle: React.CSSProperties = {
        position: 'absolute',
        width: '100%',
        height: '100%',
        backgroundSize: '100% 100%',
        imageRendering: 'pixelated',
        opacity: def.opacity,
        backfaceVisibility: 'hidden',
    };

    return (
        <div 
            className="relative w-10 h-10"
            style={{
                transformStyle: 'preserve-3d',
                transform: 'rotateX(-25deg) rotateY(45deg)',
            }}
        >
            {/* Front */}
            <div style={{ ...faceStyle, backgroundImage: `url(${sideTextureUrl})`, transform: 'rotateY(0deg) translateZ(20px) scale(1.15)' }}></div>
            {/* Left */}
            <div style={{ ...faceStyle, backgroundImage: `url(${sideTextureUrl})`, transform: 'rotateY(-90deg) translateZ(20px) scale(1.15)' }}></div>
            {/* Top */}
            <div style={{ ...faceStyle, backgroundImage: `url(${topTextureUrl})`, transform: 'rotateX(90deg) translateZ(20px) scale(1.15)' }}></div>
        </div>
    );
};


// --- Hotbar Item Component (3D Cube) ---
// FIX: The component's inline prop type was causing a conflict with React's special 'key' prop.
// Extracted props to a separate interface to resolve the TypeScript error.
interface HotbarItemProps {
    textureType: Texture;
    isActive: boolean;
    label: number;
    onClick: () => void;
}
// FIX: Explicitly typed the component with React.FC to allow React's special 'key' prop.
const HotbarItem: React.FC<HotbarItemProps> = ({ textureType, isActive, label, onClick }) => {
    return (
        <div
            onClick={onClick}
            className={`w-16 h-16 border-2 flex items-center justify-center cursor-pointer 
                        ${isActive ? 'border-white' : 'border-gray-500'}`}
            style={{ perspective: '120px' }}
        >
            <BlockPreview textureType={textureType} />
            <div className="absolute bottom-0 right-1 text-white font-bold text-sm bg-black/50 px-1 rounded">
                {label}
            </div>
        </div>
    );
};


const TextureSelector = () => {
    const hotbar = useStore(state => state.hotbar);
    const activeSlot = useStore(state => state.activeSlot);
    const cycleHotbar = useStore(state => state.cycleHotbar);
    const setActiveSlot = useStore(state => state.setActiveSlot);

    useEffect(() => {
        const handleWheel = (e: WheelEvent) => {
            cycleHotbar(e.deltaY > 0 ? 1 : -1);
        };
        document.addEventListener('wheel', handleWheel);
        return () => {
            document.removeEventListener('wheel', handleWheel);
        };
    }, [cycleHotbar]);

    return (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 p-2 bg-black/50 rounded-lg">
            {hotbar.map((tex, index) => (
                <HotbarItem
                    key={`${tex}-${index}`}
                    textureType={tex}
                    isActive={index === activeSlot}
                    label={index + 1}
                    onClick={() => setActiveSlot(index)}
                />
            ))}
        </div>
    );
};

const Menu = () => {
    const saveWorld = useStore(state => state.saveWorld);
    const resetWorld = useStore(state => state.resetWorld);
    return (
        <div className="absolute top-4 left-4 text-white bg-black/50 p-4 rounded-lg text-sm">
            <h2 className="font-bold text-lg mb-2">Controls</h2>
            <p><span className="font-bold">W, A, S, D:</span> Move</p>
            <p><span className="font-bold">Space:</span> Fly Up</p>
            <p><span className="font-bold">Shift:</span> Fly Down</p>
            <p><span className="font-bold">Mouse:</span> Look</p>
            <p><span className="font-bold">Scroll Wheel:</span> Cycle Blocks</p>
            <p><span className="font-bold">E:</span> Open Block Menu</p>
            <p><span className="font-bold">Left Click:</span> Break Block</p>
            <p><span className="font-bold">Right Click:</span> Place Block</p>
            <div className="mt-4 flex gap-2">
                <button onClick={saveWorld} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded">Save World</button>
                <button onClick={resetWorld} className="px-3 py-1 bg-red-600 hover:red-bg-700 rounded">Reset World</button>
            </div>
        </div>
    );
};

const BlockSelectionMenu = () => {
    const setTexture = useStore(state => state.setTexture);
    const toggleMenu = useStore(state => state.toggleMenu);
    const hotbar = useStore(state => state.hotbar);

    const handleBlockClick = (texture: Texture) => {
        setTexture(texture);
        toggleMenu();
    };

    return (
        <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center pointer-events-auto">
             <div className="bg-gray-800/90 p-6 rounded-lg border border-gray-600 max-w-2xl w-full">
                <h2 className="text-white text-2xl font-bold mb-4 text-center">Select a Block</h2>
                <div className="grid grid-cols-8 gap-4 max-h-[60vh] overflow-y-auto pr-2">
                    {Object.values(Texture).map(tex => (
                        <div 
                            key={tex} 
                            onClick={() => handleBlockClick(tex)} 
                            className={`aspect-square border-2 p-1 flex items-center justify-center cursor-pointer bg-black/30
                                ${hotbar.includes(tex) ? 'border-yellow-400' : 'border-gray-500 hover:border-white'}`}
                             style={{ perspective: '120px' }}>
                             <BlockPreview textureType={tex} />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export const UI = () => {
    const isMenuOpen = useStore(state => state.isMenuOpen);
    const toggleMenu = useStore(state => state.toggleMenu);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'KeyE') {
                toggleMenu();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [toggleMenu]);

    return (
        <div className="absolute inset-0 pointer-events-none">
            {isMenuOpen ? (
                <BlockSelectionMenu />
            ) : (
                <>
                    <Crosshair />
                    <TextureSelector />
                    <Menu />
                </>
            )}
        </div>
    );
};