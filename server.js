

const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); //needed fix

const pool = new Pool({
  user: 'postgres',
  host: '127.0.0.1',
  database: 'music',
  password: 'music123',
  port: 5432
});

//get albums with artist and genre info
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
    res.status(500).json({ error: err.message }); //sends error; learned ts from claude
  }
});

//get all artists
app.get('/api/artists', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM artists'); //grab shit from artist table
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//post adds new album
app.post('/api/albums', async (req, res) => {
  try {
    const { title, artist_id, release_year, image_url, spotify_url } = req.body;
const result = await pool.query(
  'INSERT INTO albums (title, artist_id, release_year, image_url, spotify_url) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  [title, artist_id, release_year, image_url, spotify_url]
    );
  const newAlbum = result.rows[0];
      await pool.query(
        'INSERT INTO rankings (album_id) VALUES ($1)',
        [newAlbum.album_id]
      );
      res.json(newAlbum);  } catch (err) {
      res.status(500).json({ error: err.message });
    }
});

//put update album rating and status
app.put('/api/albums/:id', async (req, res) => {
  try {
    const { rating, listen_status } = req.body;
    const { id } = req.params; //get the ID from the URL

    const result = await pool.query(
      'UPDATE albums SET rating = $1, listen_status = $2 WHERE album_id = $3 RETURNING *',
      [rating, listen_status, id] //one single array with all variables
    );
    
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//delete album
app.delete('/api/albums/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM albums WHERE album_id = $1 RETURNING *',
      [id] //one array containing the ID
    );
    res.json({ message: 'Album deleted', album: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//paraphrasing from claude template cuz i dont know js at all
//all im doing is just spaming queryies
app.get('/api/rankings', async (req, res) => {
  try{
    //rankings (wins/losses) + albums + artists //only top 20
    //use wawait to pause async function
    const result = await pool.query(`
      SELECT rankings.*, albums.title, albums.image_url, artists.name as artist_name
      FROM rankings
      JOIN albums ON rankings.album_id = albums.album_id
      JOIN artists ON albums.artist_id = artists.artist_id
      ORDER BY wins DESC LIMIT 20
    `);
    //send results back as JSON to frontend
    res.json(result.rows);
  } catch (err){
    //edgecasing done by claude cuz wtf is a 500 error; appearently its a serverside error; i knew that
    res.status(500).json({ error: err.message });
  }
});
//reset rankings
app.put('/api/rankings/reset', async (req,res) =>{
  try{
   await pool.query('UPDATE rankings SET wins = 0, losses = 0, total_games = 0'); 
   res.json({success:true});
  } catch (err){ //claude edgecace
      res.status(500).json({ error: err.message });
  }
})
//PUT updates after every win/loss
app.put('/api/rankings/:album_id', async (req, res) => {
  try {
    //req.body.result is either win or loss
    const {result} = req.body;
    //dynmaically pick which colum to update based off of win or loss
    const column = result === 'win' ? 'wins' : 'losses';
    //update col by 1 and increment total games too
    //use $1 cuz it helps insert variable into SQL; stack overflow tip
    //albumid comes from url
    await pool.query(
      `UPDATE rankings SET ${column} = ${column} + 1, total_games = total_games + 1 WHERE album_id = $1`,
      [req.params.album_id]
    );
    //send back succes message
    res.json({success:true});
  } //same claude edgecacing template
   catch (err){
    res.status(500).json({ error: err.message });
  }
});
//gets album of the day// aotd is weighted by genre so u dont keep on seeing rap albums, it is suposed to update every day but i have it as every refresh cuz its easier to show in demonstration that it works// but i could change it
app.get('/api/album-of-the-day', async (req, res) => {
  try{
    //get album with genre info
    //query formed by claude cuz it takes me way to long to actually connect the 2 cuz im slow
    const result = await pool.query(`
      SELECT albums.*, artists.name as artist_name, genres.genre_name
      FROM albums
      JOIN artists ON albums.artist_id = artists.artist_id
      JOIN genres ON artists.genre_id = genres.genre_id
    `);
    const albums = result.rows;
    //count albums of each genre
    //how method weights the genres
    const genreCounts = {}; //const so genre counts dont change
    albums.forEach(a=>{
      genreCounts[a.genre_name] = (genreCounts[a.genre_name] || 0) +1;});
      
    const weighted=[];
    albums.forEach(a => {
      const weight = Math.round(100/genreCounts[a.genre_name]);
      for (let i = 0; i<weight;i++){
        weighted.push(a);
      }});  
    //pick album using weighted list
    const pick= weighted[Math.floor(Math.random()*weighted.length)]; //just a bunch of math shit i dont know; chatgpt? whats how to do random shijt injava scri[p]  
    res.json(pick);
  }catch(err){
    res.status(500).json({ error: err.message });
  }
  });
  

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
