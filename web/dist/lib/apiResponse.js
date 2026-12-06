export function getApiData(response, successStatus) {
    if (response.status !== successStatus) {
        throw response.data;
    }
    return response.data;
}
