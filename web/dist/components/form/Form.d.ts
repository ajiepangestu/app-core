import { FC, FormEvent, ReactNode } from 'react';
export interface FormProps {
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    children: ReactNode;
    className?: string;
    id?: string;
    noValidate?: boolean;
}
export declare const Form: FC<FormProps>;
export default Form;
