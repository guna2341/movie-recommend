import {
  hasOmdbKey,
  omdbPopular,
  omdbSearch,
  omdbGetById,
  omdbSearchByGenre,
  mapOmdbToMovie,
  mapOmdbToDetails,
  mapOmdbSearchToMovie,
} from './omdbClient'

class MovieService {

  // Get popular movies using curated popular IMDb IDs
  async getPopularMovies(page = 1) {
    try {
      const data = await omdbPopular(page)
      const movies = (data.Search || []).map(mapOmdbToMovie).filter(Boolean)
      const totalResults = data.totalResults || movies.length
      const totalPages = Math.ceil(totalResults / 10)
      return { movies, totalPages, totalResults, page }
    } catch (error) {
      console.error('Error fetching popular movies:', error)
      throw error
    }
  }

  // Get all movies (alias for popular with OMDB)
  async getAllMovies(page = 1) {
    return this.getPopularMovies(page)
  }

  // Get trending movies (use popular as fallback for OMDB)
  async getTrendingMovies(page = 1) {
    try {
      const data = await omdbSearch('2024', page)
      const movies = (data.Search || []).map(mapOmdbSearchToMovie)
      const totalResults = parseInt(data.totalResults || '0')
      return { movies, totalPages: Math.ceil(totalResults / 10), totalResults, page }
    } catch (error) {
      console.error('Error fetching trending movies:', error)
      return this.getPopularMovies(page)
    }
  }

  // Get upcoming movies
  async getUpcomingMovies(page = 1) {
    try {
      const data = await omdbSearch('2025', page)
      const movies = (data.Search || []).map(mapOmdbSearchToMovie)
      const totalResults = parseInt(data.totalResults || '0')
      return { movies, totalPages: Math.ceil(totalResults / 10), totalResults, page }
    } catch (error) {
      console.error('Error fetching upcoming movies:', error)
      return this.getPopularMovies(page)
    }
  }

  // Search movies
  async searchMovies(query, page = 1) {
    try {
      console.log('Searching OMDB for:', query)
      const data = await omdbSearch(query, page)
      const movies = (data.Search || []).map(mapOmdbSearchToMovie)
      const totalResults = parseInt(data.totalResults || '0')
      return { movies, totalPages: Math.ceil(totalResults / 10), totalResults, page }
    } catch (error) {
      console.error('Error searching movies:', error)
      throw error
    }
  }

  // Get movies by genre (search genre name as keyword)
  async getMoviesByGenre(genre, page = 1) {
    try {
      const data = await omdbSearchByGenre(genre, page)
      const movies = (data.Search || []).map(mapOmdbSearchToMovie)
      const totalResults = parseInt(data.totalResults || '0')
      return { movies, totalPages: Math.ceil(totalResults / 10), totalResults, page }
    } catch (error) {
      console.error('Error fetching movies by genre:', error)
      return this.getPopularMovies(page)
    }
  }

  // Get genres (static list — OMDB has no genres endpoint)
  async getGenres() {
    return [
      { id: 'Action', name: 'Action' },
      { id: 'Adventure', name: 'Adventure' },
      { id: 'Animation', name: 'Animation' },
      { id: 'Biography', name: 'Biography' },
      { id: 'Comedy', name: 'Comedy' },
      { id: 'Crime', name: 'Crime' },
      { id: 'Documentary', name: 'Documentary' },
      { id: 'Drama', name: 'Drama' },
      { id: 'Family', name: 'Family' },
      { id: 'Fantasy', name: 'Fantasy' },
      { id: 'History', name: 'History' },
      { id: 'Horror', name: 'Horror' },
      { id: 'Music', name: 'Music' },
      { id: 'Mystery', name: 'Mystery' },
      { id: 'Romance', name: 'Romance' },
      { id: 'Sci-Fi', name: 'Sci-Fi' },
      { id: 'Sport', name: 'Sport' },
      { id: 'Thriller', name: 'Thriller' },
      { id: 'War', name: 'War' },
      { id: 'Western', name: 'Western' },
    ]
  }

  // Get filtered movies — search OMDB by genre name, then filter client-side
  async getFilteredMovies(filters = {}, page = 1) {
    // Determine search query — genre name works best with OMDB
    const query = filters.genre || filters.language || 'drama'
    let result = await this.searchMovies(query, page)

    let movies = result.movies || []

    // Client-side rating filter (OMDB search results have 0 rating, skip for those)
    if (filters.rating && filters.rating !== 'any') {
      const minRating = { average: 6.0, good: 7.0, high: 8.0 }[filters.rating]
      if (minRating) {
        const rated = movies.filter(m => (m.rating || m.voteAverage || 0) >= minRating)
        // Only apply if we have rated movies; otherwise keep all (search results lack ratings)
        if (rated.length > 0) movies = rated
      }
    }

    // Client-side sort
    if (filters.sortBy && filters.sortBy !== 'popularity') {
      movies = [...movies].sort((a, b) => {
        if (filters.sortBy === 'rating') return (b.rating || 0) - (a.rating || 0)
        if (filters.sortBy === 'newest') return (new Date(b.releaseDate || b.year || 0)) - (new Date(a.releaseDate || a.year || 0))
        if (filters.sortBy === 'oldest') return (new Date(a.releaseDate || a.year || 0)) - (new Date(b.releaseDate || b.year || 0))
        return 0
      })
    }

    return { movies, totalPages: result.totalPages, totalResults: result.totalResults, page }
  }

  // Get movie details by IMDb ID
  async getMovieDetails(id) {
    try {
      const data = await omdbGetById(id)
      return mapOmdbToDetails(data)
    } catch (error) {
      console.error('Error fetching movie details:', error)
      throw error
    }
  }

  // Get similar movies (search by same genre)
  async getSimilarMovies(id, limit = 4) {
    try {
      // Get the movie first to find its genre
      const movie = await omdbGetById(id)
      const genre = movie.Genre && movie.Genre !== 'N/A'
        ? movie.Genre.split(', ')[0]
        : 'drama'
      const data = await omdbSearch(genre, 1)
      const movies = (data.Search || [])
        .filter(m => m.imdbID !== id)
        .slice(0, limit)
        .map(mapOmdbSearchToMovie)
      return { movies }
    } catch (error) {
      console.error('Error fetching similar movies:', error)
      return { movies: [] }
    }
  }
}

export default new MovieService()
