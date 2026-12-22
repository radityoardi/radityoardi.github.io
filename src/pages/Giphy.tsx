import React, { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import GiphySearch from '../components/GiphySearch'

export default function Giphy() {
  const { query: pathQuery } = useParams()
  const initialQuery = pathQuery?.replace(/\+/g, ' ') || ''

  useEffect(() => {
    document.title = 'Radityo Ardi - Giphy'
  }, [])

  return (
    <section className="page">
      <h1>GIF Search</h1>
      <GiphySearch initialQuery={initialQuery} />
    </section>
  )
}
