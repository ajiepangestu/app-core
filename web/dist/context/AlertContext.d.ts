import React from 'react';
export type AlertType = 'success' | 'error' | 'warning' | 'info';
export interface Alert {
    isOpen: boolean;
    type: AlertType;
    message: string;
    title?: string;
    buttonText?: string;
    callback?: string;
    callbackArgs?: string;
}
export interface ToastItem {
    id: string;
    type: AlertType;
    message: string;
    title?: string;
    href?: string;
    duration: number;
    isClosing: boolean;
}
export interface AlertContextType {
    alert: Alert;
    toasts: ToastItem[];
    showAlert: (alert: Omit<Alert, 'isOpen'> & {
        duration?: number;
        href?: string;
    }) => void;
    closeAlert: () => void;
    dismissToast: (id: string) => void;
}
export interface AlertProviderProps {
    children: React.ReactNode;
    defaultDurations?: Partial<Record<AlertType, number>>;
    maxVisibleToasts?: number;
    exitAnimationMs?: number;
}
export declare function AlertProvider({ children, defaultDurations, maxVisibleToasts, exitAnimationMs, }: AlertProviderProps): React.JSX.Element;
export declare function useAlert(): AlertContextType;
