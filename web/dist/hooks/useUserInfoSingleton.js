'use client';
import { useAuth } from '../context/AuthContext.js';
export function useUserInfoSingleton() {
    const { currentUser, isLoading } = useAuth();
    return {
        currentUser,
        isLoading,
    };
}
export default useUserInfoSingleton;
