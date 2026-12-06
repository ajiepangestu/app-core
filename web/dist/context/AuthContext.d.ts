import React from 'react';
export interface AuthUserShape {
    role?: string;
    [key: string]: unknown;
}
export interface AuthState<TUser extends AuthUserShape = AuthUserShape> {
    isAuthenticated: boolean;
    isLoading: boolean;
    currentUser: TUser | null;
}
export interface AuthContextType<TUser extends AuthUserShape = AuthUserShape> extends AuthState<TUser> {
    clearSession: () => void;
    login: (credentials: {
        username: string;
        password: string;
    }) => Promise<void>;
    logout: () => Promise<void>;
    refreshSession: () => Promise<boolean>;
}
export interface AuthProviderProps<TUser extends AuthUserShape = AuthUserShape> {
    children: React.ReactNode;
    initialUser?: TUser | null;
    userInfoCookieName: string;
    storageKey: string;
    sessionEndpoint?: string;
    sessionRequest: (method: 'POST' | 'DELETE', body?: unknown) => Promise<Response>;
    probeIntervalMs?: number;
    isValidUser?: (user: unknown) => user is TUser;
}
export declare function AuthProvider<TUser extends AuthUserShape = AuthUserShape>({ children, initialUser, userInfoCookieName, storageKey, sessionEndpoint, sessionRequest, probeIntervalMs, isValidUser, }: AuthProviderProps<TUser>): React.JSX.Element;
export declare function useAuth<TUser extends AuthUserShape = AuthUserShape>(): AuthContextType<TUser>;
