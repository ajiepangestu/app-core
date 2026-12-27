import React from 'react';
export interface FormattedDateProps {
    date?: string | null;
    className?: string;
}
/**
 * Renders a short Indonesian date (e.g. "1 Des 2026", "29 Agu 2029") with fixed-width
 * day, month, and year columns so dates align vertically across table rows.
 */
export declare function FormattedDate({ date, className }: FormattedDateProps): React.JSX.Element;
export default FormattedDate;
