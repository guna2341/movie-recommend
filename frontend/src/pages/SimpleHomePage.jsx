import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import HeroSection from '../components/HeroSection'
import MovieCard from '../components/movie/MovieCard'
import MovieGrid from '../components/movie/MovieGrid'
import MovieFilters from '../components/movie/MovieFilters'
import SearchBar from '../components/common/SearchBar'
import { Sparkles, FileQuestion, Bot } from 'lucide-react'
import movieService from '../services/movieService'
import { useMovies } from '../context/MovieContext'

const SimpleHomePage = () => {
  const { watchlist, addToWatchlist, removeFromWatchlist } = useMovies()
  const [movies, setMovies] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filters, setFilters] = useState({})
  const [showFilters, setShowFilters] = useState(false)
  const [usingFrontendFilter, setUsingFrontendFilter] = useState(false)

  // Frontend filtering function as fallback when backend is not available
  const applyFrontendFilters = (movies, filters) => {
    console.log('Applying frontend filters to', movies.length, 'movies')
    console.log('Filter parameters:', filters)
    
    let filteredMovies = [...movies]
    
    // Genre filter
    if (filters.genre) {
      const genreMap = {
        28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
        80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family',
        14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
        9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction',
        10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western'
      }
      const genreName = genreMap[filters.genre]
      console.log('Filtering by genre:', genreName, 'ID:', filters.genre)
      
      if (genreName) {
        const beforeCount = filteredMovies.length
        filteredMovies = filteredMovies.filter(movie => {
          const hasGenre = movie.genre?.toLowerCase().includes(genreName.toLowerCase()) ||
                          movie.genres?.some(g => g.name?.toLowerCase().includes(genreName.toLowerCase()))
          console.log(`Movie "${movie.title}" genre check:`, movie.genre, movie.genres, '→', hasGenre)
          return hasGenre
        })
        console.log(`Genre filter: ${beforeCount} → ${filteredMovies.length} movies`)
      }
    }
    
    // Rating filter
    if (filters.rating && filters.rating !== 'any') {
      const ratingMap = { 'average': 6.0, 'good': 7.0, 'high': 8.0 }
      const minRating = ratingMap[filters.rating]
      console.log('Filtering by rating:', filters.rating, 'min:', minRating)
      
      if (minRating) {
        const beforeCount = filteredMovies.length
        filteredMovies = filteredMovies.filter(movie => {
          const movieRating = movie.rating || movie.voteAverage || 0
          const passes = movieRating >= minRating
          console.log(`Movie "${movie.title}" rating check:`, movieRating, '>=', minRating, '→', passes)
          return passes
        })
        console.log(`Rating filter: ${beforeCount} → ${filteredMovies.length} movies`)
      }
    }
    
    // Language filter
    if (filters.language) {
      console.log('Filtering by language:', filters.language)
      const beforeCount = filteredMovies.length
      
      filteredMovies = filteredMovies.filter(movie => {
        // Check multiple possible language fields
        const movieLanguage = movie.originalLanguage || movie.language || movie.original_language || movie.lang
        const passes = movieLanguage === filters.language
        
        console.log(`Movie "${movie.title}" language check:`, {
          originalLanguage: movie.originalLanguage,
          language: movie.language,
          original_language: movie.original_language,
          lang: movie.lang,
          filterLanguage: filters.language,
          passes: passes
        })
        
        return passes
      })
      
      console.log(`Language filter: ${beforeCount} → ${filteredMovies.length} movies`)
    }
    
    // Runtime filter
    if (filters.runtime) {
      const runtimeMap = {
        'short': { min: 0, max: 90 },
        'medium': { min: 90, max: 120 },
        'long': { min: 120, max: 180 },
        'very-long': { min: 180, max: 999 }
      }
      const runtimeRange = runtimeMap[filters.runtime]
      if (runtimeRange) {
        filteredMovies = filteredMovies.filter(movie => {
          const runtime = movie.runtime || movie.duration
          return runtime >= runtimeRange.min && runtime <= runtimeRange.max
        })
      }
    }
    
    // Sort filter
    if (filters.sortBy) {
      switch (filters.sortBy) {
        case 'rating':
          filteredMovies.sort((a, b) => (b.rating || b.voteAverage || 0) - (a.rating || a.voteAverage || 0))
          break
        case 'newest':
          filteredMovies.sort((a, b) => new Date(b.releaseDate || b.year) - new Date(a.releaseDate || a.year))
          break
        case 'oldest':
          filteredMovies.sort((a, b) => new Date(a.releaseDate || a.year) - new Date(b.releaseDate || b.year))
          break
        case 'runtime':
          filteredMovies.sort((a, b) => (b.runtime || b.duration || 0) - (a.runtime || a.duration || 0))
          break
        default: // popularity
          filteredMovies.sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      }
    }
    
    console.log('Final filtered movies:', filteredMovies.length, 'out of', movies.length, 'original movies')
    return filteredMovies
  }

  const loadMovies = async (newFilters = filters) => {
    try {
      setLoading(true)
      setError(null)
      
      console.log('Loading movies with filters:', newFilters)
      
      let response
      
      // Check if any meaningful filters are applied
      const hasActiveFilters = Object.keys(newFilters).some(key => {
        const value = newFilters[key]
        return value && value !== '' && value !== 'popularity' && value !== 'any'
      })
      
      console.log('Has active filters:', hasActiveFilters, 'Filters:', newFilters)
      
      if (hasActiveFilters) {
        // Use filtered movies if filters are applied
        console.log('Using filtered movies API with filters:', newFilters)
        try {
          response = await movieService.getFilteredMovies(newFilters, 1)
          console.log('Filtered movies response:', response)
          setUsingFrontendFilter(false)
        } catch (filterError) {
          console.error('Filter API failed, falling back to popular movies:', filterError)
          // Fallback to popular movies and filter them on frontend
          const popularResponse = await movieService.getPopularMovies(1)
          console.log('Fallback popular movies response:', popularResponse)
          
          // Apply frontend filtering as fallback
          const filteredMovies = applyFrontendFilters(popularResponse.movies || [], newFilters)
          response = {
            movies: filteredMovies,
            totalPages: popularResponse.totalPages,
            totalResults: filteredMovies.length,
            page: popularResponse.page
          }
          console.log('Frontend filtered movies:', filteredMovies.length, 'movies')
          setUsingFrontendFilter(true)
        }
      } else {
        // Use popular movies if no filters
        console.log('Using popular movies API (no filters)')
        response = await movieService.getPopularMovies(1)
        console.log('Popular movies response:', response)
        setUsingFrontendFilter(false)
      }
      
      setMovies(response.movies || [])
      console.log('Movies set:', response.movies?.length, 'movies')
      console.log('Sample movie data:', response.movies?.[0])
      console.log('First few movie titles:', response.movies?.slice(0, 3).map(m => m.title))
      console.log('Language fields in sample movie:', {
        originalLanguage: response.movies?.[0]?.originalLanguage,
        language: response.movies?.[0]?.language,
        original_language: response.movies?.[0]?.original_language,
        lang: response.movies?.[0]?.lang
      })
      
      // Show all unique languages found in movies
      const allLanguages = new Set()
      response.movies?.forEach(movie => {
        const lang = movie.originalLanguage || movie.language || movie.original_language || movie.lang
        if (lang) allLanguages.add(lang)
      })
      console.log('All unique languages found:', Array.from(allLanguages).sort())
    } catch (err) {
      setError(err.message)
      console.error("Failed to fetch movies:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMovies()
  }, [])

  const handleFiltersChange = (newFilters) => {
    console.log('Filters changed:', newFilters)
    setFilters(newFilters)
    loadMovies(newFilters)
  }

  const isInWatchlist = (movieId) => {
    return watchlist.some(m => (m.id || m.tmdbId) === movieId)
  }

  const toggleWatchlist = (movie) => {
    if (isInWatchlist(movie.id || movie.tmdbId)) {
      removeFromWatchlist(movie.id || movie.tmdbId)
    } else {
      addToWatchlist(movie)
    }
  }

  return (
    <div className="bg-gray-900 relative">
      {/* Floating Action Buttons */}
      <div className="fixed bottom-8 right-4 z-50 flex flex-col items-end space-y-4">
        <div className="group relative">
          <Link to="/ai-recommendations" className="bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition-colors duration-300 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </Link>
          <div className="absolute right-full mr-2 top-1/2 -translate-y-1/2 bg-gray-800 text-white text-sm px-3 py-1 rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            AI Recommendations
          </div>
        </div>

        <div className="group relative">
          <Link to="/quiz" className="bg-purple-600 text-white p-3 rounded-full shadow-lg hover:bg-purple-700 transition-colors duration-300 flex items-center justify-center">
            <FileQuestion className="w-6 h-6" />
          </Link>
          <div className="absolute right-full mr-2 top-1/2 -translate-y-1/2 bg-gray-800 text-white text-sm px-3 py-1 rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            Movie Quiz
          </div>
        </div>
      </div>

      <main>
        <HeroSection />
        {/* On-page Search */}
        <div className="container mx-auto px-4 mt-8">
          <SearchBar
            placeholder="Search movies (all languages)"
            value={searchQuery}
            onChange={setSearchQuery}
            onClear={() => setSearchQuery('')}
          />

        </div>
        <div className="container mx-auto px-4 py-12">
          {/* Header with Filter Toggle */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {Object.keys(filters).some(key => {
                  const value = filters[key]
                  return value && value !== '' && value !== 'popularity' && value !== 'any'
                }) 
                  ? 'Filtered Movies' 
                  : 'New Releases'
                }
              </h2>
              {usingFrontendFilter && (
                <p className="text-sm text-yellow-400 mt-1">
                  ⚠️ Using frontend filtering (backend unavailable)
                </p>
              )}
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center space-x-2"
            >
              <span>🔍</span>
              <span>{showFilters ? 'Hide Filters' : 'Show Filters'}</span>
            </button>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="mb-8">
              <MovieFilters 
                onFiltersChange={handleFiltersChange}
                initialFilters={filters}
              />
            </div>
          )}

          {/* Movies */}
          {loading && (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500"></div>
            </div>
          )}
          {error && (
            <div className="text-center text-red-500 bg-red-900/20 p-4 rounded-lg">
              <p>Failed to load movies. Please try again later.</p>
              <p className="text-sm text-red-400 mt-1">Error: {error}</p>
            </div>
          )}
          {!loading && !error && (
            <MovieGrid 
              movies={movies}
              isInWatchlist={isInWatchlist}
              onToggleWatchlist={toggleWatchlist}
            />
          )}
        </div>
      </main>
    </div>
  )
}

export default SimpleHomePage
