import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import contentRouter from './router/content.js';
import { ensureVectorStoreDirectory } from './processor/langchainUtils.js';
import connectDB from './utils/connectToDb.js';
import { v2 as cloudinary } from 'cloudinary';
import { cloundConfig } from './utils/cloudinaryConfig.js';

dotenv.config();
connectDB();
cloudinary.config(cloundConfig);
ensureVectorStoreDirectory();


const app = express();
app.use(express.json());

app.use(cors(
    {
        origin: [process.env.CLIENT_URL],
        methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
));

app.use('/file', contentRouter);

const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.json({ status: 'success', message: 'welcome to the IIITK-Archive API' });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});