export enum ToastType {
    Success = 'success',
    Info = 'info',
    Warning = 'warning',
    Error = 'error',
}

export interface ToastOptions {
    title?: string | null;
    message: string;
    type?: ToastType;
    duration?: number;
    redirectTo?: string;
}
