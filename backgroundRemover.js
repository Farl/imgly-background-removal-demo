import { removeBackground } from "@imgly/background-removal";

/**
 * Processes an image source to remove the background using imgly/background-removal.
 * @param {string | Blob} imageSource The image source (Data URL or Blob).
 * @param {object} options Options for background removal, including progress callback.
 * @returns {Promise<Blob>} A promise that resolves with the resulting Blob containing the transparent image.
 * @throws {Error} If the background removal process fails.
 */
export async function processImageWithBackgroundRemoval(imageSource, options = {}) {
    try {
        // Pass the image source and options directly to the library function
        const resultBlob = await removeBackground(imageSource, options);
        return resultBlob;
    } catch (error) {
        console.error("Error during background removal in helper:", error);
        // Re-throw the error so the caller can handle it
        throw error;
    }
}