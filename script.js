import { processImageWithBackgroundRemoval } from "./backgroundRemover.js"; // Import the new function

const imageUpload = document.getElementById('imageUpload');
const originalImage = document.getElementById('originalImage');
const resultCanvas = document.getElementById('resultCanvas');
const removeBackgroundBtn = document.getElementById('removeBackgroundBtn');
const statusDiv = document.getElementById('status');
const originalPlaceholder = document.getElementById('originalPlaceholder');
const resultPlaceholder = document.getElementById('resultPlaceholder');
const downloadResultBtn = document.getElementById('downloadResultBtn');

const progressBarContainer = document.getElementById('progressBarContainer');
const progressBarFill = document.getElementById('progressBarFill');
const progressBarText = document.getElementById('progressBarText');

let currentImageSrc = null;
let isProcessing = false;
let resultBlob = null;

imageUpload.addEventListener('change', handleImageUpload);
removeBackgroundBtn.addEventListener('click', processImage);
downloadResultBtn.addEventListener('click', handleDownload);

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) {
        resetUI();
        return;
    }

    if (!file.type.startsWith('image/')) {
        setStatus('Please select an image file.');
        resetUI();
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        currentImageSrc = e.target.result;
        originalImage.src = currentImageSrc;
        originalImage.style.display = 'block';
        originalPlaceholder.style.display = 'none';
        removeBackgroundBtn.disabled = false; // Enable button when image is loaded
        clearCanvas();
        resultPlaceholder.style.display = 'flex';
        setStatus('Image loaded. Click "Remove Background".');
        hideProgressBar();
        hideDownloadButton();
        resultBlob = null; // Clear previous result
    }
    reader.onerror = () => {
        setStatus('Error reading file.');
        resetUI();
    }
    reader.readAsDataURL(file);
}

async function processImage() {
    if (!currentImageSrc || isProcessing) {
        return;
    }

    isProcessing = true;
    removeBackgroundBtn.disabled = true; // Disable button while processing
    hideDownloadButton();
    setStatus('Processing... please wait (this may take a moment).');
    showProgressBar();
    clearCanvas();
    resultPlaceholder.style.display = 'flex';

    try {
        // Use the separated function to perform background removal
        const blob = await processImageWithBackgroundRemoval(currentImageSrc, {
             progress: (key, current, total) => {
                 const percent = (total && !isNaN(total) && total > 0) ? Math.round((current / total) * 100) : 0;
                 updateProgressBar(percent, key);
             }
        });

        resultBlob = blob;
        // Create object URL for drawing on canvas
        const objectUrl = URL.createObjectURL(blob);
        // Draw the result on the canvas
        drawImageOnCanvas(objectUrl, objectUrl); // Pass objectUrl to be revoked

        setStatus('Background removal complete. Download the transparent image below.');
        resultPlaceholder.style.display = 'none';
        showDownloadButton();

    } catch (error) {
        console.error("Background removal failed in UI script:", error);
        // Handle the error thrown by processImageWithBackgroundRemoval
        setStatus(`Error: ${error.message || 'Background removal failed.'}`);
        clearCanvas();
        resultPlaceholder.style.display = 'flex';
        hideDownloadButton();
        resultBlob = null; // Clear the result blob on error
    } finally {
        isProcessing = false;
        hideProgressBar(); // Ensure progress bar is hidden
        // Keep the removeBackgroundBtn disabled until a new file is loaded by handleImageUpload
    }
}

function drawImageOnCanvas(imageUrl, objectUrlToRevoke) {
    const ctx = resultCanvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
        resultCanvas.width = img.naturalWidth;
        resultCanvas.height = img.naturalHeight;

        // Clear canvas before drawing the new image
        ctx.clearRect(0, 0, resultCanvas.width, resultCanvas.height);

        // Draw the image onto the canvas
        // The checkerboard background is now handled by CSS on the container
        ctx.drawImage(img, 0, 0, resultCanvas.width, resultCanvas.height);

        resultCanvas.style.display = 'block';
        // Revoke the object URL as soon as the image is loaded into the canvas
        if (objectUrlToRevoke) {
            URL.revokeObjectURL(objectUrlToRevoke);
        }
    }
    img.onerror = () => {
        setStatus('Error loading processed image onto canvas.');
        clearCanvas();
        resultPlaceholder.style.display = 'flex';
        hideDownloadButton();
        resultBlob = null;
        if (objectUrlToRevoke) {
            URL.revokeObjectURL(objectUrlToRevoke);
        }
    }
    img.src = imageUrl;
}

function setStatus(message) {
    statusDiv.textContent = message;
}

function clearCanvas() {
    const ctx = resultCanvas.getContext('2d');
    // Set canvas dimensions to 0 to hide it properly and clear content
    ctx.clearRect(0, 0, resultCanvas.width, resultCanvas.height);
    resultCanvas.width = 0;
    resultCanvas.height = 0;
    resultCanvas.style.display = 'none';
}

function resetUI() {
    currentImageSrc = null;
    originalImage.src = '#';
    originalImage.style.display = 'none';
    originalPlaceholder.style.display = 'flex';
    removeBackgroundBtn.disabled = true;
    clearCanvas(); // This now correctly hides the canvas and clears content
    resultPlaceholder.style.display = 'flex';
    imageUpload.value = ''; // Clear the file input
    setStatus('Select an image file.');
    hideProgressBar();
    hideDownloadButton();
    resultBlob = null; // Clear the result blob
    isProcessing = false; // Ensure processing flag is reset
}

function showProgressBar() {
    progressBarContainer.style.display = 'block';
    progressBarFill.style.width = '0%';
    progressBarText.textContent = 'Loading... 0%';
}

function hideProgressBar() {
    progressBarContainer.style.display = 'none';
    progressBarFill.style.width = '0%';
    progressBarText.textContent = '0%';
}

function updateProgressBar(percent, key) {
    const safePercent = Math.max(0, Math.min(100, percent));
    progressBarFill.style.width = `${safePercent}%`;

    let keyMessage = '';
    switch(key) {
        case 'download': keyMessage = 'Downloading Model'; break;
        case 'instantiate': keyMessage = 'Initializing'; break;
        case 'compute': keyMessage = 'Processing Image'; break;
        default: keyMessage = 'Processing';
    }
    progressBarText.textContent = `${keyMessage}: ${safePercent}%`;
}

function showDownloadButton() {
    downloadResultBtn.style.display = 'block';
    downloadResultBtn.disabled = false;
}

function hideDownloadButton() {
    downloadResultBtn.style.display = 'none';
    downloadResultBtn.disabled = true;
}

function handleDownload() {
    if (!resultBlob) {
        console.error("No result blob available for download.");
        return;
    }

    // Create an object URL for the blob (which is the transparent image data)
    const url = URL.createObjectURL(resultBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transparent_image.png'; // Suggested filename
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Clean up the object URL
    URL.revokeObjectURL(url);

    setStatus('Download initiated.');
}

// Initial UI reset
resetUI();