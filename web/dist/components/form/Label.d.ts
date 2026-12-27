import React from 'react';
export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
    children: React.ReactNode;
    htmlFor?: string;
    className?: string;
}
export declare function Label({ children, htmlFor, className, ...props }: LabelProps): React.JSX.Element;
export default Label;
