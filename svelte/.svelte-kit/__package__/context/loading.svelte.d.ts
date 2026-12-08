export declare class LoadingState {
    isLoading: boolean;
    message: string;
    private count;
    showLoading: (message?: string) => void;
    closeLoading: () => void;
    resetLoading: () => void;
}
export declare function provideLoadingContext(): LoadingState;
export declare function useLoading(): LoadingState;
