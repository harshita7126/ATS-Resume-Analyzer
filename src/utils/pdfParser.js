import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Configure the worker for pdf.js to run in the background
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

/**
 * Extracts all text from a given PDF File object.
 * 
 * @param {File} file - The uploaded PDF file.
 * @returns {Promise<string>} - The extracted text combined from all pages.
 */
export async function extractTextFromPDF(file) {
  try {
    // 1. Convert the File object to an ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();

    // 2. Load the PDF document
    const loadingTask = pdfjsLib.getDocument(new Uint8Array(arrayBuffer));
    const pdf = await loadingTask.promise;

    const numPages = pdf.numPages;
    let fullText = '';

    // 3. Iterate through each page to extract text
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      try {
        const page = await pdf.getPage(pageNum);
        
        // Get the text content from the page
        const textContent = await page.getTextContent();
        
        // Combine all text items into a single string for this page
        const pageText = textContent.items.map(item => item.str).join(' ');
        
        fullText += pageText + '\n';
      } catch (pageError) {
        console.warn(`Error extracting text from page ${pageNum}:`, pageError);
        // Continue to the next page instead of failing the whole document
      }
    }

    const trimmedText = fullText.trim();
    if (!trimmedText) {
      throw new Error('No readable text was found in this PDF. If this is a scanned document or contains only images, please make sure it has been OCRed or upload a text-based PDF resume.');
    }

    // 4. Return the combined text
    return trimmedText;
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    
    // If we threw the empty error, rethrow it so it shows up exactly
    if (error.message?.includes('No readable text')) {
      throw error;
    }

    // Check for specific PDF.js errors
    if (error.name === 'PasswordException') {
      throw new Error('This PDF is encrypted. Please upload an unlocked PDF.', { cause: error });
    }
    
    if (error.name === 'InvalidPDFException' || error.message?.includes('Invalid PDF')) {
      throw new Error('The PDF file appears to be corrupted or invalid.', { cause: error });
    }

    throw new Error('Failed to parse the PDF document. It may be corrupted or unsupported.', { cause: error });
  }
}
