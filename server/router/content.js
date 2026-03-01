import express from 'express';
import { uploadMiddleware } from '../middleware/uploadMiddleware.js';
import { uploadFileController } from '../controller/uploadFile.js';

const contentRouter = express.Router();


contentRouter.post('/upload', uploadMiddleware.single('file'), uploadFileController);

export default contentRouter;
