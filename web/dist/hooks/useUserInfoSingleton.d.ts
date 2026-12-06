import { type AuthUserShape } from '../context/AuthContext.js';
export declare function useUserInfoSingleton<TUser extends AuthUserShape = AuthUserShape>(): {
    currentUser: TUser | null;
    isLoading: boolean;
};
export default useUserInfoSingleton;
