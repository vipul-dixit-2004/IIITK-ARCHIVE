import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import contentRouter from './router/content.js';

dotenv.config();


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