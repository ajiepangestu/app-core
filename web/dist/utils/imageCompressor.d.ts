/**
 * Compresses an image file on the client side using HTML5 Canvas.
 * Resizes the image to a maximum dimension (default 1200px) and converts to JPEG at 75% quality.
 */
export declare const compressImageClient: (file: File, maxSize?: number, quality?: number) => Promise<File>;
