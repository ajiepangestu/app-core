let loadingCallbacks = {};
let alertCallbacks = {};
let authCallbacks = {};
// Loading
export const registerLoadingCallbacks = (callbacks) => {
    loadingCallbacks = callbacks;
};
export const showLoading = () => {
    loadingCallbacks.showLoading?.();
};
export const closeLoading = () => {
    loadingCallbacks.closeLoading?.();
};
export const registerAlertCallbacks = (callbacks) => {
    alertCallbacks = callbacks;
};
export const showAlert = (alert) => {
    alertCallbacks.showAlert?.(alert);
};
export const closeAlert = () => {
    alertCallbacks.closeAlert?.();
};
export const registerAuthCallbacks = (callbacks) => {
    authCallbacks = callbacks;
};
export const notifyUnauthorized = () => {
    authCallbacks.onUnauthorized?.();
};
