export function cn(...inputs) {
    return inputs.filter((v) => typeof v === 'string' && v.trim().length > 0).join(' ');
}
