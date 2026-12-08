export function requireEnv(name, env = process.env) {
    const value = env[name]?.trim();
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}
export function optionalEnv(name, fallback = '', env = process.env) {
    const value = env[name]?.trim();
    return value || fallback;
}
