import express from 'express'
import { PORT } from './configs/env.config.js'
import connectToDatabase from './database/mongodb.database.js'
const app = express ()

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`)
  await connectToDatabase()
})