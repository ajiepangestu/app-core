import React from 'react';
export interface LoadingModalProps {
    message?: string;
    className?: string;
    overlay?: React.ReactNode;
}
export declare function LoadingModal({ message, className, overlay }: LoadingModalProps): React.JSX.Element | null;
export default LoadingModal;
