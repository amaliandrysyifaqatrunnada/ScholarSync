const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;
const TABLE = process.env.TABLE;

if (!SUPABASE_URL || !SUPABASE_KEY || !TABLE) {
  console.error('Environment variables SUPABASE_URL, SUPABASE_KEY, and TABLE are required.');
  process.exit(1);
}

const BASE_URL = `${SUPABASE_URL}/rest/v1/${TABLE}`;
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

function buildSupabaseHeaders(token) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
}

function parseSupabaseError(error) {
  if (error.response && error.response.data) {
    return error.response.data;
  }
  return { message: error.message || 'Unknown error' };
}

app.get('/', (req, res) => {
  const indexPath = path.join(__dirname, 'index.html');
  if (!fs.existsSync(indexPath)) {
    return res.status(500).send('index.html tidak ditemukan di folder proyek.');
  }
  res.sendFile(indexPath);
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ detail: 'Email dan password diperlukan' });
  }

  try {
    const response = await axios.post(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      { email, password },
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Login error:', error.response?.status, error.response?.data || error.message);
    const detail = parseSupabaseError(error);
    res.status(error.response?.status || 500).json(detail);
  }
});

app.get('/mahasiswa', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Token tidak ditemukan' });
  }

  const token = auth.split(' ')[1];

  try {
    const response = await axios.get(BASE_URL, {
      headers: buildSupabaseHeaders(token),
    });
    res.json(response.data);
  } catch (error) {
    const detail = parseSupabaseError(error);
    res.status(error.response?.status || 500).json(detail);
  }
});

app.post('/mahasiswa', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Token tidak ditemukan' });
  }

  const token = auth.split(' ')[1];
  const { nama, nim, jurusan } = req.body;

  if (!nama || !nim || !jurusan) {
    return res.status(400).json({ detail: 'Lengkapi semua field' });
  }

  try {
    const response = await axios.post(BASE_URL, { nama, nim, jurusan }, {
      headers: buildSupabaseHeaders(token),
    });
    res.json(response.data);
  } catch (error) {
    const detail = parseSupabaseError(error);
    res.status(error.response?.status || 500).json(detail);
  }
});

app.put('/mahasiswa/:id', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Token tidak ditemukan' });
  }

  const token = auth.split(' ')[1];
  const { id } = req.params;
  const { nama, nim, jurusan } = req.body;

  if (!nama || !nim || !jurusan) {
    return res.status(400).json({ detail: 'Lengkapi semua field' });
  }

  try {
    const response = await axios.patch(
      `${BASE_URL}?id=eq.${encodeURIComponent(id)}`,
      { nama, nim, jurusan },
      {
        headers: buildSupabaseHeaders(token),
      }
    );
    res.json(response.data);
  } catch (error) {
    const detail = parseSupabaseError(error);
    res.status(error.response?.status || 500).json(detail);
  }
});

app.delete('/mahasiswa/:id', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Token tidak ditemukan' });
  }

  const token = auth.split(' ')[1];
  const { id } = req.params;

  try {
    const response = await axios.delete(`${BASE_URL}?id=eq.${encodeURIComponent(id)}`, {
      headers: buildSupabaseHeaders(token),
    });
    res.json(response.data || { message: 'deleted' });
  } catch (error) {
    const detail = parseSupabaseError(error);
    res.status(error.response?.status || 500).json(detail);
  }
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://127.0.0.1:${PORT}`);
});
