import { type ReactNode } from 'react';
export interface AssistantFetcherParams {
    url: string;
    method?: string;
    body?: BodyInit | Record<string, unknown> | null;
}
export interface AssistantViewProps {
    fetchWithAuth: (params: AssistantFetcherParams) => Promise<Response>;
    isSuperuser: boolean;
    hasAccess: boolean;
    accessLoading: boolean;
    accessDenied?: ReactNode;
    onBack?: () => void;
    fallbackBackPath?: string;
    defaultTitle?: string;
}
export declare function AssistantView({ fetchWithAuth, isSuperuser, hasAccess, accessLoading, accessDenied, onBack, fallbackBackPath, defaultTitle, }: AssistantViewProps): import("react").JSX.Element;
