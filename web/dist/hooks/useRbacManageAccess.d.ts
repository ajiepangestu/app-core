export interface RbacManageAccessDeps {
    useAuth: () => {
        isAuthenticated: boolean;
        isLoading: boolean;
    };
    fetchWithAuth: (options: {
        url: string;
    }) => Promise<Response>;
    useSWR: <Data = boolean>(key: string | null, fetcher: (url: string) => Promise<Data>) => {
        data?: Data;
        isLoading: boolean;
    };
}
export declare function createUseRbacManageAccess({ useAuth, fetchWithAuth, useSWR }: RbacManageAccessDeps): () => {
    canManageRbac: boolean;
    isLoading: boolean;
};
