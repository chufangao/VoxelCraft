
import { useState, useEffect, useCallback } from 'react';

// FIX: Define a type for the actions to be shared between the state and the key map.
interface Actions {
    moveForward: boolean;
    moveBackward: boolean;
    moveLeft: boolean;
    moveRight: boolean;
    flyUp: boolean;
    flyDown: boolean;
}

export const useKeyboard = () => {
    const [actions, setActions] = useState<Actions>({
        moveForward: false,
        moveBackward: false,
        moveLeft: false,
        moveRight: false,
        flyUp: false,
        flyDown: false,
    });

    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        const action = keyActionMap[e.code];
        if (action) {
            setActions(prev => ({ ...prev, [action]: true }));
        }
    }, []);

    const handleKeyUp = useCallback((e: KeyboardEvent) => {
        const action = keyActionMap[e.code];
        if (action) {
            setActions(prev => ({ ...prev, [action]: false }));
        }
    }, []);

    useEffect(() => {
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('keyup', handleKeyUp);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('keyup', handleKeyUp);
        };
    }, [handleKeyDown, handleKeyUp]);

    return actions;
};

// FIX: Use the 'Actions' interface to correctly type the key map.
const keyActionMap: { [key: string]: keyof Actions } = {
    KeyW: 'moveForward',
    KeyS: 'moveBackward',
    KeyA: 'moveLeft',
    KeyD: 'moveRight',
    Space: 'flyUp',
    ShiftLeft: 'flyDown',
};