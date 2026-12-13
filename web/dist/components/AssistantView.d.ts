import { type ReactNode } from 'react';
export interface AssistantFetcherParams {
    url: string;
    method?: string;
    body?: BodyInit | Record<string, unknown> | null;
}
export interface AssistantLabels {
    defaultTitle: string;
    defaultExcelTitle: string;
    newSession: string;
    scopeAll: string;
    scopeMine: string;
    emptyHistory: string;
    confirmDelete: string;
    deleteTitle: string;
    cancelDelete: string;
    deleteSession: string;
    sessionHistory: string;
    closeHistory: string;
    back: string;
    assignToUser: string;
    assignPlaceholder: string;
    statusChecking: string;
    statusActive: string;
    statusInactive: string;
    bannerDisabled: string;
    bannerInputDisabled: string;
    loadingSession: string;
    emptyMessages: string;
    resend: string;
    retry: string;
    preparingExcel: string;
    downloadExcelPrefix: string;
    downloadExcelSuffix: string;
    promptPlaceholder: string;
    send: string;
    emptyReply: string;
    loadSessionError: string;
    requestFailedError: string;
    networkError: string;
    loadingStep1: string;
    loadingStep2: string;
    loadingStep3: string;
    loadingStep4: string;
    elapsedSuffix: string;
    queueBusyBanner: string;
    queueBusyWaiting: string;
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
    labels?: Partial<AssistantLabels>;
}
export declare function AssistantView({ fetchWithAuth, isSuperuser, hasAccess, accessLoading, accessDenied, onBack, fallbackBackPath, defaultTitle, labels: labelOverrides, }: AssistantViewProps): import("react").JSX.Element;
