import React from 'react';
export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    closeable?: boolean;
    className?: string;
    children: React.ReactNode;
    showCloseButton?: boolean;
    closeButtonVariant?: 'default' | 'red';
    isFullscreen?: boolean;
    backdropBlur?: number;
    zIndex?: number;
    title?: string;
    subtitle?: string;
    headerIcon?: React.ReactNode;
    footer?: React.ReactNode;
    maxHeight?: string;
    compact?: boolean;
    size?: ModalSize;
    renderInPortal?: (content: React.ReactNode) => React.ReactNode;
}
export declare const Modal: React.FC<ModalProps>;
export default Modal;
