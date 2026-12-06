export type ApiResponse = {
    data: unknown;
    status: number;
};
export declare function getApiData<TResponse extends ApiResponse, TStatus extends TResponse['status']>(response: TResponse, successStatus: TStatus): Extract<TResponse, {
    status: TStatus;
}>['data'];
