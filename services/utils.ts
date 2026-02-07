/**
 * Virtual Storage Helper
 * Generates a local Blob URL for immediate UI previews of uploaded files.
 */
export const uploadFile = (file: File): string => {
    if (!file) throw new Error("No file provided for upload");
    return URL.createObjectURL(file);
};

/**
 * Utility to revoke object URLs and prevent memory leaks.
 */
export const cleanupFile = (url: string): void => {
    if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
    }
};