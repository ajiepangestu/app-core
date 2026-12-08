export interface AuthUser {
    id: number;
    username: string;
    full_name?: string;
    email?: string;
    role: string;
    branch_id?: number | null;
    branch_name?: string | null;
    is_superuser?: boolean;
}
export declare class AuthState {
    currentUser: AuthUser | null;
    constructor(initialUser?: AuthUser | null);
    setCurrentUser: (user: AuthUser | null) => void;
    clearSession: () => void;
}
export declare function provideAuthContext(initialUser?: AuthUser | null): AuthState;
export declare function useAuth(): AuthState;
