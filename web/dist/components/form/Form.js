import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from '../ui/cn.js';
export const Form = ({ onSubmit, children, className, id, noValidate = true }) => {
    return (_jsx("form", { id: id, noValidate: noValidate, onSubmit: (event) => {
            event.preventDefault();
            onSubmit(event);
        }, className: cn(className), children: children }));
};
export default Form;
