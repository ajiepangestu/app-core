import { createElement } from 'react';
export default function AlertMessage({ message }) {
    return createElement('div', { className: 'whitespace-pre-wrap' }, message);
}
