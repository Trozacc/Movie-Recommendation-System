# Movie Recommendation System - React Web App

A simple and elegant React web application that recommends movies based on cosine similarity of movie tags, genres, keywords, cast, and crew.

## Features

✨ **Features:**

- 🎬 Select any movie from a dropdown menu
- 🤖 Get top 5 similar movie recommendations
- 📊 Based on cosine similarity algorithm
- 🎨 Clean, responsive UI with modern design
- ⚡ Fast and lightweight recommendation engine

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Navigate to project directory:**

   ```bash
   cd movie-recommendation-app
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Add CSV files:**
   Copy the CSV files to the public folder:
   - `tmdb_5000_movies.csv`
   - `tmdb_5000_credits.csv`

   Place them in: `public/` directory

4. **Start the development server:**

   ```bash
   npm start
   ```

   The app will open at `http://localhost:3000`

## How to Use

1. **Select a Movie**: Choose any movie from the dropdown menu
2. **View Recommendations**: The system will instantly calculate and display the top 5 similar movies
3. **Explore**: Select different movies to discover similar recommendations

## How It Works

The recommendation engine:

- Combines movie genres, keywords, cast members, directors, and overview text
- Creates word frequency vectors for each movie
- Calculates cosine similarity between the selected movie and all other movies
- Returns the 5 most similar movies based on similarity score

## Technologies Used

- **React 18**: UI framework
- **PapaParse**: CSV parsing
- **CSS3**: Modern styling with gradients and animations
- **Cosine Similarity**: Recommendation algorithm

## Project Structure

```
movie-recommendation-app/
├── public/
│   ├── index.html
│   ├── tmdb_5000_movies.csv
│   └── tmdb_5000_credits.csv
├── src/
│   ├── App.js
│   ├── App.css
│   ├── index.js
│   └── index.css
├── package.json
└── README.md
```

## Algorithm Details

The similarity calculation uses:

1. **Feature Extraction**: Genres, keywords, top 3 cast members, director
2. **Text Processing**: Lowercase and space removal for consistency
3. **Vectorization**: Word frequency vectors for each movie
4. **Cosine Similarity**: Measures angle between vectors (0-1 scale)
5. **Ranking**: Top 5 movies with highest similarity scores

## Performance

- Initial data load: ~2-3 seconds
- Recommendation generation: ~0.5 seconds
- Supports 4,800+ movies

## Build for Production

```bash
npm run build
```

This creates an optimized production build in the `build/` folder.

## Troubleshooting

- **"Failed to load movie data"**: Ensure CSV files are in the `public/` folder
- **"No recommendations available"**: Movie data might not be processing correctly
- **App not loading**: Check browser console for errors and ensure Node.js dependencies are installed

## Future Enhancements

- Filter recommendations by year/genre
- Save favorite movies
- Dark mode toggle
- Movie details view (ratings, synopsis)
- Advanced filtering options

---

Built with ❤️ for movie enthusiasts
