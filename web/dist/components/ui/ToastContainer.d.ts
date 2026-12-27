import React from 'react';
export interface ToastLabels {
    success?: string;
    error?: string;
    warning?: string;
    info?: string;
    dismissAriaLabel?: string;
    regionAriaLabel?: string;
}
export interface ToastContainerProps {
    labels?: ToastLabels;
    onNavigate?: (href: string) => void;
}
export declare function ToastContainer({ labels, onNavigate }?: ToastContainerProps): React.JSX.Element | null;
export default ToastContainer;
