import express from 'express';
import { uploadMiddleware } from '../middleware/uploadMiddleware.js';
import { uploadFileController } from '../controller/uploadFile.js';
import { searchFileController } from '../controller/searchFile.js';
import { getFile, getFiles, fileSearch } from '../controller/files.js';

const contentRouter = express.Router();


contentRouter.post('/upload', uploadMiddleware.single('file'), uploadFileController);
contentRouter.post('/search', searchFileController);
contentRouter.get('/', getFiles);
contentRouter.get('/fileSearch', fileSearch);
contentRouter.get('/:objId', getFile);
export default contentRouter;
