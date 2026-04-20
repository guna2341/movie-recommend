import { GoogleGenerativeAI } from '@google/generative-ai'

class GeminiService {
  constructor() {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || ''
    if (!apiKey) {
      console.warn('⚠️ VITE_GEMINI_API_KEY is not set. AI recommendations will not work.')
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
        response: "⚠️ AI feature is not configured. Please add a valid VITE_GEMINI_API_KEY to frontend/.env and restart the dev server."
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
      return {
        recommendations: [],
        response: `I'm having trouble connecting to the AI service. Please try again or check your internet connection.`
      }
    }
  }

  async analyzeStoryForMovies(storyDescription) {
    if (!this.isAvailable()) return { recommendations: [], analysis: "AI not configured" }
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
      const text = await result.response.text()
      const parsed = this.extractJson(text)
      if (parsed) return parsed
      
      return {
        recommendations: [],
        analysis: "I'd be happy to suggest movies based on your story!"
      }
    } catch (error) {
      console.error('Error analyzing story:', error)
      return { recommendations: [], analysis: "Error connecting to AI service" }
    }
  }

  async getMoviesFromSong(songName) {
    if (!this.isAvailable()) return { recommendations: [], response: "AI not configured" }
    try {
      const prompt = `
        Based on the song "${songName}", suggest movies that have similar themes, mood, or atmosphere.
        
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
      const text = await result.response.text()
      const parsed = this.extractJson(text)
      if (parsed) return parsed
      
      return { recommendations: [], response: "I'd love to suggest movies based on that song!" }
    } catch (error) {
      console.error('Error getting movies from song:', error)
      return { recommendations: [], response: "Error connecting to AI service" }
    }
  }
}

export default new GeminiService()
