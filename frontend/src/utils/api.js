import axios from 'axios';

const DEFAULT_BASE_URL = 'http://localhost:3000';

// Create a shared axios instance for API calls.
export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL
});


