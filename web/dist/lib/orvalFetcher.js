export function createOrvalFetcher(fetchWithAuth) {
    return async (url, options) => {
        const { params, ...requestOptions } = options;
        const response = await fetchWithAuth({
            url,
            ...requestOptions,
            params,
        });
        if (!response.ok) {
            throw await response.json();
        }
        let dataBody = {};
        if (response.status !== 204) {
            const contentType = response.headers.get('Content-Type') || '';
            if (contentType.includes('application/json')) {
                dataBody = await response.json();
            }
            else if (contentType.includes('application/pdf') ||
                contentType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') ||
                contentType.includes('application/octet-stream')) {
                dataBody = await response.blob();
            }
            else {
                dataBody = await response.text();
            }
        }
        return {
            data: dataBody,
            status: response.status,
            headers: response.headers,
        };
    };
}
