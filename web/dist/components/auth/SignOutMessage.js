'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from 'react';
export function SignOutMessage({ onLogout, onDone, title = 'Keluar Sistem...', description = 'Anda telah berhasil keluar dari sistem. Terima kasih telah menggunakan aplikasi kami.', }) {
    const hasLoggedOut = useRef(false);
    useEffect(() => {
        if (hasLoggedOut.current)
            return;
        hasLoggedOut.current = true;
        void onLogout().finally(() => {
            onDone();
        });
    }, [onLogout, onDone]);
    return (_jsx("div", { className: "flex w-full flex-1 flex-col lg:w-1/2", children: _jsx("div", { className: "mx-auto flex w-full max-w-md flex-1 flex-col justify-center", children: _jsx("div", { children: _jsxs("div", { className: "mb-5 sm:mb-8", children: [_jsx("h1", { className: "text-title-sm sm:text-title-md mb-2 font-semibold text-gray-800", children: title }), _jsx("p", { className: "text-sm text-gray-500", children: description })] }) }) }) }));
}
export default SignOutMessage;
