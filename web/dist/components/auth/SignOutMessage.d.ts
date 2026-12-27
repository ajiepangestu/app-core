import React from 'react';
export interface SignOutMessageProps {
    onLogout: () => Promise<void>;
    onDone: () => void;
    title?: string;
    description?: string;
}
export declare function SignOutMessage({ onLogout, onDone, title, description, }: SignOutMessageProps): React.JSX.Element;
export default SignOutMessage;
