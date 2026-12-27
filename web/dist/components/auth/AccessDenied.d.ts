import React from 'react';
export interface AccessDeniedProps {
    message?: string;
    title?: string;
    hint?: string;
    className?: string;
    icon?: React.ReactNode;
}
export declare function AccessDenied({ message, title, hint, className, icon, }: AccessDeniedProps): React.JSX.Element;
export default AccessDenied;
