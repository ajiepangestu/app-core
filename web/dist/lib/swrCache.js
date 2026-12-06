export function getApiKeyUrl(key) {
    if (typeof key === 'string')
        return key;
    if (Array.isArray(key) && typeof key[0] === 'string')
        return key[0];
    return null;
}
export async function revalidateApiPrefixes(mutate, prefixes) {
    await Promise.all(prefixes.map((prefix) => mutate((key) => {
        const url = getApiKeyUrl(key);
        return url !== null && url.startsWith(prefix);
    }, undefined, { revalidate: true })));
}
