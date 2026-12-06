declare let loadingCallbacks: {
    showLoading?: () => void;
    closeLoading?: () => void;
};
declare let alertCallbacks: {
    showAlert?: (alert: {
        type: 'success' | 'error' | 'warning' | 'info';
        message: string;
    }) => void;
    closeAlert?: () => void;
};
declare let authCallbacks: {
    onUnauthorized?: () => void;
};
export declare const registerLoadingCallbacks: (callbacks: typeof loadingCallbacks) => void;
export declare const showLoading: () => void;
export declare const closeLoading: () => void;
export declare const registerAlertCallbacks: (callbacks: typeof alertCallbacks) => void;
export declare const showAlert: (alert: {
    type: "success" | "error" | "warning" | "info";
    message: string;
}) => void;
export declare const closeAlert: () => void;
export declare const registerAuthCallbacks: (callbacks: typeof authCallbacks) => void;
export declare const notifyUnauthorized: () => void;
export {};
