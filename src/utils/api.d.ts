export interface ApiResponse<T = any> {
    success: boolean;
    message?: string;
    data?: T;
    error?: string;
}
export declare function apiFetch<T>(endpoint: string, options?: RequestInit): Promise<T>;
export declare const api: {
    get: <T>(endpoint: string) => Promise<T>;
    post: <T>(endpoint: string, body: any) => Promise<T>;
    put: <T>(endpoint: string, body: any) => Promise<T>;
    patch: <T>(endpoint: string, body: any) => Promise<T>;
    delete: <T>(endpoint: string) => Promise<T>;
};
