import { createWorker } from 'tesseract.js';
import { isAcademicDocument } from './isAcademicDocument.js';

export default async function handleImageFile(req, res) {

    const worker = await createWorker('eng');
    try {

        const { data: { text } } = await worker.recognize(req.file.path);
        return text;
    } catch (error) {
        console.error('OCR Error:', error);
        res.status(500).json({ error: 'Failed to process image' });
    } finally {
        await worker.terminate();
    }
}

