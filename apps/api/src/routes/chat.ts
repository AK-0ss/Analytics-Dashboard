import { Router } from 'express';
import axios from 'axios';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const vannaUrl = process.env.VANNA_API_URL || 'http://localhost:8004';
    const response = await axios.post(`${vannaUrl}/generate-sql`, {
      query,
    }, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000, // 30 second timeout
    });

    res.json(response.data);
  } catch (error: any) {
    console.error('Chat error:', error?.response?.data || error?.message);
    const status = error?.response?.status || 500;
    const payload = error?.response?.data;
    const message = payload?.detail || payload?.error || error?.message || 'Failed to process query';
    res.status(status).json({ error: message });
  }
});

export { router as chatRouter };
