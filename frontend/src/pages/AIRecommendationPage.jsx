import React from 'react'
import { Sparkles, Music, BookOpen, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const AIRecommendationPage = () => {
  const navigate = useNavigate()

  const features = [
    {
      icon: <BookOpen className="w-5 h-5" />,
      title: "Story-Based Discovery",
      description: "Browse movies by genre or theme",
      example: "A young wizard discovers they have magical powers and must save their world"
    },
    {
      icon: <Music className="w-5 h-5" />,
      title: "Mood-Based Browsing",
      description: "Find movies that match your mood",
      example: "Uplifting, feel-good movies that inspire"
    },
    {
      icon: <Search className="w-5 h-5" />,
      title: "Smart Search",
      description: "Search by title, cast, or keyword",
      example: "Search for directors, actors, or themes"
    }
  ]

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 py-16">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center mb-6">
            <Sparkles className="w-12 h-12 text-yellow-400 mr-4" />
            <h1 className="text-5xl font-bold">Movie Recommendations</h1>
          </div>
          <p className="text-xl text-blue-100 mb-8 max-w-3xl mx-auto">
            Discover movies tailored to your taste. Browse by genre, mood, or search for anything you have in mind.
          </p>
          <button
            onClick={() => navigate('/')}
            className="bg-white text-purple-600 px-8 py-4 rounded-full text-lg font-semibold hover:bg-gray-100 transition-colors flex items-center gap-2 mx-auto"
          >
            <Sparkles className="w-6 h-6" />
            Browse Popular Movies
          </button>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-16 bg-gray-800">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">How to Discover Movies</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="bg-gray-700 p-6 rounded-lg">
                <div className="flex items-center mb-4">
                  {feature.icon}
                  <h3 className="text-xl font-semibold ml-3">{feature.title}</h3>
                </div>
                <p className="text-gray-300 mb-4">{feature.description}</p>
                <div className="bg-gray-600 p-3 rounded text-sm">
                  <p className="text-gray-400 mb-1">Example:</p>
                  <p className="text-white">"{feature.example}"</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to Find Your Next Favorite Movie?</h2>
          <p className="text-xl text-gray-300 mb-8">
            Browse our curated collection and discover movies you'll love.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/discover')}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-4 rounded-full text-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all flex items-center gap-2 mx-auto"
            >
              <Search className="w-6 h-6" />
              Browse & Filter Movies
            </button>
            <button
              onClick={() => navigate('/trending')}
              className="bg-gradient-to-r from-pink-600 to-orange-600 text-white px-8 py-4 rounded-full text-lg font-semibold hover:from-pink-700 hover:to-orange-700 transition-all flex items-center gap-2 mx-auto"
            >
              <Sparkles className="w-6 h-6" />
              View Trending
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AIRecommendationPage
