import React from 'react';
export interface LoadingContextType {
    isLoading: boolean;
    showLoading: () => void;
    closeLoading: () => void;
}
export declare function LoadingProvider({ children }: {
    children: React.ReactNode;
}): React.JSX.Element;
export declare function useLoading(): LoadingContextType;
