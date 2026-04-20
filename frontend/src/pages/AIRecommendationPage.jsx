import React, { useState, useEffect } from 'react'
import { Sparkles, MessageCircle, Music, BookOpen, Search, Send, Bot, User, ArrowRight, TrendingUp } from 'lucide-react'
import geminiService from '../services/geminiService'
import movieService from '../services/movieService'
import MovieCard from '../components/movie/MovieCard'
import LoadingSpinner from '../components/common/LoadingSpinner'

const AIRecommendationPage = () => {
  const [userInput, setUserInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [aiResponse, setAiResponse] = useState(null)
  const [recommendedMovies, setRecommendedMovies] = useState([])
  const [loadingMovies, setLoadingMovies] = useState(false)
  const [initialMovies, setInitialMovies] = useState([])
  const [loadingInitial, setLoadingInitial] = useState(true)
  const [watchlist, setWatchlist] = useState([])

  // Load watchlist and initial movies
  useEffect(() => {
    const savedWatchlist = localStorage.getItem('watchlist')
    if (savedWatchlist) {
      setWatchlist(JSON.parse(savedWatchlist))
    }
    fetchInitialMovies()
  }, [])

  const fetchInitialMovies = async () => {
    try {
      setLoadingInitial(true)
      
      // Try to get user preferences from localStorage
      const personality = localStorage.getItem('personalityType')
      let movies = []
      
      if (personality) {
        console.log('Found user personality:', personality, '- fetching personalized movies')
        const personalityToGenre = {
          adventurous: 'Action',
          romantic: 'Romance',
          'thrill-seeker': 'Thriller',
          intellectual: 'Sci-Fi'
        }
        const genre = personalityToGenre[personality] || 'Drama'
        const response = await movieService.getMoviesByGenre(genre, 1)
        movies = response.movies || []
      }
      
      // Fallback or append popular movies
      if (movies.length < 4) {
        const popularResponse = await movieService.getPopularMovies(1)
        const popularMovies = popularResponse.movies || []
        // Blend them
        movies = [...movies, ...popularMovies.filter(pm => !movies.some(m => (m.id || m.imdbID) === (pm.id || pm.imdbID)))]
      }
      
      setInitialMovies(movies.slice(0, 12))
    } catch (error) {
      console.error('Error fetching initial movies:', error)
    } finally {
      setLoadingInitial(false)
    }
  }

  const addToWatchlist = (movie) => {
    const newWatchlist = [...watchlist, movie]
    setWatchlist(newWatchlist)
    localStorage.setItem('watchlist', JSON.stringify(newWatchlist))
  }

  const removeFromWatchlist = (movieId) => {
    const newWatchlist = watchlist.filter(m => (m.id || m.tmdbId) !== movieId)
    setWatchlist(newWatchlist)
    localStorage.setItem('watchlist', JSON.stringify(newWatchlist))
  }

  const isInWatchlist = (movieId) => {
    return watchlist.some(m => (m.id || m.tmdbId) === movieId)
  }

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault()
    if (!userInput.trim() || isTyping) return

    setIsTyping(true)
    setAiResponse(null)
    setRecommendedMovies([])
    
    try {
      const response = await geminiService.generateMovieRecommendations(userInput)
      setAiResponse(response)
      
      if (response.recommendations && response.recommendations.length > 0) {
        await fetchActualMovies(response.recommendations)
      }
    } catch (error) {
      console.error('Error getting AI recommendations:', error)
    } finally {
      setIsTyping(false)
    }
  }

  const fetchActualMovies = async (recommendations) => {
    setLoadingMovies(true)
    try {
      const moviePromises = recommendations.slice(0, 4).map(async (rec) => {
        try {
          const searchResults = await movieService.searchMovies(rec.title)
          if (searchResults.movies && searchResults.movies.length > 0) {
            return {
              ...searchResults.movies[0],
              aiReason: rec.reason,
              aiMood: rec.mood
            }
          }
          return null
        } catch (error) {
          return null
        }
      })

      const movies = await Promise.all(moviePromises)
      setRecommendedMovies(movies.filter(m => m !== null))
    } catch (error) {
      console.error('Error fetching movie data:', error)
    } finally {
      setLoadingMovies(false)
    }
  }

  const examplePrompts = [
    "A movie about a heist that goes wrong in a creative way",
    "Something with a similar mood to the song 'Interstellar' by Hans Zimmer",
    "Highly emotional dramas set during historical events",
    "Sci-fi movies that explore artificial intelligence and ethics"
  ]

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-20">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 py-12 mb-8">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center mb-4">
            <Sparkles className="w-10 h-10 text-yellow-400 mr-3" />
            <h1 className="text-4xl md:text-5xl font-bold">AI Movie Recommendations</h1>
          </div>
          <p className="text-xl text-indigo-200 max-w-2xl mx-auto">
            Tell me what you're in the mood for, a story you like, or even a song name, and I'll find the perfect movies for you.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 max-w-5xl">


        {/* Results Area */}
        <div className="animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold flex items-center">
              <TrendingUp className="w-6 h-6 text-pink-500 mr-2" />
              Recommendations for You
            </h2>
          </div>
          
          {loadingInitial ? (
            <div className="flex justify-center py-20">
              <LoadingSpinner size="lg" />
            </div>
          ) : initialMovies.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {initialMovies.map((movie) => (
                <MovieCard
                  key={movie.id || movie.tmdbId}
                  movie={movie}
                  onAddToWatchlist={addToWatchlist}
                  onRemoveFromWatchlist={removeFromWatchlist}
                  isInWatchlist={isInWatchlist(movie.id || movie.tmdbId)}
                />
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-400 py-12">No recommendations found. Try taking the personality quiz!</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default AIRecommendationPage
