

const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  user: 'postgres',
  host: '127.0.0.1',
  database: 'music',
  password: 'music123',
  port: 5432
});

// GET all albums with artist and genre info
app.get('/api/albums', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT albums.*, artists.name as artist_name, genres.genre_name
      FROM albums
      JOIN artists ON albums.artist_id = artists.artist_id
      JOIN genres ON artists.genre_id = genres.genre_id
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all artists
app.get('/api/artists', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM artists');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add a new album
app.post('/api/albums', async (req, res) => {
  try {
    const { title, artist_id, release_year } = req.body;
    const result = await pool.query(
      'INSERT INTO albums (title, artist_id, release_year) VALUES ($1, $2, $3) RETURNING *',
      [title, artist_id, release_year]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update album rating and status
app.put('/api/albums/:id', async (req, res) => {
  try {
    const { rating, listen_status } = req.body;
    const result = await pool.query(
      'UPDATE albums SET rating = $1, listen_status = $2 WHERE album_id = $3 RETURNING *',
      [rating, listen_status, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE an album
app.delete('/api/albums/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM albums WHERE album_id = $1 RETURNING *',
      [req.params.id]
    );
    res.json({ message: 'Album deleted', album: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
