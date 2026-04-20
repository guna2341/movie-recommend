import { GoogleGenerativeAI } from '@google/generative-ai'

class GeminiService {
  constructor() {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || ''
    if (!apiKey) {
      console.warn('⚠️ VITE_GEMINI_API_KEY is not set. AI chat will not work.')
      this.model = null
      return
    }
    this.genAI = new GoogleGenerativeAI(apiKey)
    // gemini-1.5-flash is the fastest free-tier model
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
    console.log('✅ Gemini service initialized with gemini-1.5-flash')
  }

  isAvailable() {
    return Boolean(this.model)
  }

  async testConnection() {
    if (!this.isAvailable()) return false
    try {
      const result = await this.model.generateContent('Hello')
      const text = await result.response.text()
      console.log('✅ Gemini connection OK:', text.slice(0, 30))
      return true
    } catch (error) {
      console.error('Gemini API test failed:', error)
      return false
    }
  }

  // Attempt to extract JSON from model output, supporting fenced code blocks
  extractJson(text) {
    if (!text) return null
    // ```json ... ```
    const fenced = text.match(/```json[\s\S]*?```/i)
    const fencedAlt = text.match(/```[\s\S]*?```/)
    const candidate = fenced?.[0]
      ?.replace(/```json/i, '')
      ?.replace(/```/g, '')
      ?.trim() ||
      fencedAlt?.[0]
        ?.replace(/```/g, '')
        ?.trim() ||
      (text.match(/\{[\s\S]*\}/)?.[0] || null)

    if (!candidate) return null
    try {
      return JSON.parse(candidate)
    } catch (_) {
      // Try to fix common trailing comma issues
      try {
        const cleaned = candidate
          .replace(/,\s*([}\]])/g, '$1')
          .replace(/\s+:/g, ':')
        return JSON.parse(cleaned)
      } catch (_) {
        return null
      }
    }
  }

  async generateMovieRecommendations(userInput) {
    if (!this.isAvailable()) {
      return {
        recommendations: [],
        response: "⚠️ AI chat is not configured. Please add a valid VITE_GEMINI_API_KEY to frontend/.env and restart the dev server. Get a free key at https://aistudio.google.com/app/apikey"
      }
    }
    try {
      const prompt = `
        You are a movie recommendation AI assistant. Based on the user's input, suggest 3-5 movies that match their request.
        
        User input: "${userInput}"
        
        Please provide movie recommendations in the following JSON format:
        {
          "recommendations": [
            {
              "title": "Movie Title",
              "year": 2023,
              "genre": "Action, Thriller",
              "reason": "Brief explanation why this movie matches the request",
              "mood": "exciting, intense"
            }
          ],
          "response": "A friendly response explaining the recommendations"
        }
        
        If the user mentions a song name, suggest movies that have similar themes, mood, or atmosphere to that song.
        If the user describes a story or scenario, suggest movies that match that narrative style or theme.
        Keep recommendations diverse and include both recent and classic films.
      `

      console.log('Sending request to Gemini API...')
      const result = await this.model.generateContent(prompt)
      const response = await result.response
      const text = response.text()
      
      console.log('Raw Gemini response:', text)
      
      const parsed = this.extractJson(text)
      if (parsed) {
        console.log('Successfully parsed JSON:', parsed)
        return parsed
      }
      
      console.log('Failed to parse JSON, using fallback')
      // Fallback response if JSON parsing fails
      return {
        recommendations: [
          {
            title: "The Matrix",
            year: 1999,
            genre: "Action, Sci-Fi",
            reason: "A classic that matches most requests",
            mood: "mind-bending, action-packed"
          }
        ],
        response: "Here are some great movie recommendations based on your request!"
      }
    } catch (error) {
      console.error('Error generating recommendations:', error)
      console.error('Error details:', error.message)
      console.error('Error stack:', error.stack)
      
      // Return a more specific error message based on the error type
      if (error.message.includes('API_KEY')) {
        return {
          recommendations: [],
          response: "API key issue detected. Please check the Gemini API key configuration."
        }
      }
      
      if (error.message.includes('quota') || error.message.includes('limit')) {
        return {
          recommendations: [],
          response: "API quota exceeded. Please try again later."
        }
      }
      
      return {
        recommendations: [],
        response: `I'm having trouble connecting to the AI service. Error: ${error.message}. Please try again or check your internet connection.`
      }
    }
  }

  async analyzeStoryForMovies(storyDescription) {
    try {
      const prompt = `
        Analyze this story description and suggest movies that have similar themes, narrative structure, or emotional tone:
        
        Story: "${storyDescription}"
        
        Provide 3-5 movie recommendations in JSON format:
        {
          "recommendations": [
            {
              "title": "Movie Title",
              "year": 2023,
              "genre": "Drama, Romance",
              "similarity": "Why this movie is similar to the story",
              "themes": ["theme1", "theme2"],
              "mood": "emotional, uplifting"
            }
          ],
          "analysis": "Brief analysis of the story's themes and how the movies relate"
        }
      `

      const result = await this.model.generateContent(prompt)
      const response = await result.response
      const text = response.text()
      
      const parsed = this.extractJson(text)
      if (parsed) return parsed
      
      return {
        recommendations: [],
        analysis: "I'd be happy to suggest movies based on your story!"
      }
    } catch (error) {
      console.error('Error analyzing story:', error)
      return {
        recommendations: [],
        analysis: "I couldn't analyze that right now. Could you share the key themes, mood, or similar movies you like?"
      }
    }
  }

  async getMoviesFromSong(songName) {
    try {
      const prompt = `
        Based on the song "${songName}", suggest movies that have similar themes, mood, or atmosphere.
        
        Consider:
        - The song's genre and emotional tone
        - Common themes in movies that use similar music
        - Movies that might have featured this song or similar music
        - Movies that capture the same feeling or atmosphere
        
        Provide 3-5 movie recommendations in JSON format:
        {
          "recommendations": [
            {
              "title": "Movie Title",
              "year": 2023,
              "genre": "Drama, Musical",
              "connection": "How this movie connects to the song",
              "mood": "melancholic, hopeful"
            }
          ],
          "response": "Explanation of the connection between the song and movies"
        }
      `

      const result = await this.model.generateContent(prompt)
      const response = await result.response
      const text = response.text()
      
      const parsed = this.extractJson(text)
      if (parsed) return parsed
      
      return {
        recommendations: [],
        response: "I'd love to suggest movies based on that song!"
      }
    } catch (error) {
      console.error('Error getting movies from song:', error)
      return {
        recommendations: [],
        response: "I couldn't connect the song right now. Tell me its mood or themes (e.g., energetic, nostalgic), and I'll suggest movies that match."
      }
    }
  }
}

export default new GeminiService()
