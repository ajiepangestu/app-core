export type ApiResponse = {
  data: unknown
  status: number
}

export function getApiData<TResponse extends ApiResponse, TStatus extends TResponse['status']>(
  response: TResponse,
  successStatus: TStatus,
): Extract<TResponse, { status: TStatus }>['data'] {
  if (response.status !== successStatus) {
    throw response.data
  }
  return response.data as Extract<TResponse, { status: TStatus }>['data']
}
