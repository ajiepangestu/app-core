export type AlertType = 'success' | 'error' | 'warning' | 'info';
export interface AlertItem {
    id: string;
    type: AlertType;
    title?: string;
    message: string;
    href?: string;
    duration?: number;
}
export type ShowAlertInput = Omit<AlertItem, 'id'>;
export declare class AlertState {
    alerts: AlertItem[];
    private timers;
    showAlert: (input: ShowAlertInput) => string;
    closeAlert: (id?: string) => void;
}
export declare function provideAlertContext(): AlertState;
export declare function useAlert(): AlertState;
