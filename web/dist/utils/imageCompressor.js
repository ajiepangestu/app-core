/**
 * Compresses an image file on the client side using HTML5 Canvas.
 * Resizes the image to a maximum dimension (default 1200px) and converts to JPEG at 75% quality.
 */
export const compressImageClient = (file, maxSize = 1200, quality = 0.75) => {
    return new Promise((resolve) => {
        if (!file.type.startsWith('image/') || file.type.includes('svg') || file.type.includes('gif')) {
            resolve(file);
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                if (width > height) {
                    if (width > maxSize) {
                        height = Math.round((height * maxSize) / width);
                        width = maxSize;
                    }
                }
                else {
                    if (height > maxSize) {
                        width = Math.round((width * maxSize) / height);
                        height = maxSize;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, width, height);
                    canvas.toBlob((blob) => {
                        if (blob) {
                            const originalName = file.name;
                            const dotIndex = originalName.lastIndexOf('.');
                            const nameWithoutExt = dotIndex !== -1 ? originalName.substring(0, dotIndex) : originalName;
                            const compressedFile = new File([blob], `${nameWithoutExt}.jpg`, {
                                type: 'image/jpeg',
                                lastModified: Date.now(),
                            });
                            resolve(compressedFile);
                        }
                        else {
                            resolve(file);
                        }
                    }, 'image/jpeg', quality);
                }
                else {
                    resolve(file);
                }
            };
            img.onerror = () => resolve(file);
            img.src = e.target?.result;
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
    });
};
