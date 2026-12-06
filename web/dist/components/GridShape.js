import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
export function GridShape({ src = '/images/shape/grid-01.svg', className }) {
    const wrapperClass = className ?? 'absolute -z-1 w-full max-w-[250px] xl:max-w-[450px]';
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: `top-0 right-0 ${wrapperClass}`, children: _jsx("img", { width: 540, height: 254, src: src, alt: "grid" }) }), _jsx("div", { className: `bottom-0 left-0 rotate-180 ${wrapperClass}`, children: _jsx("img", { width: 540, height: 254, src: src, alt: "grid" }) })] }));
}
export default GridShape;
