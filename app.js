import express from 'express'
import { PORT } from './configs/env.config.js'
const app = express ()

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})