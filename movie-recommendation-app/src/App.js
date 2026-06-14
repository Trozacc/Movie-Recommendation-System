import React, { useState, useEffect, useRef, useCallback } from "react";
import Papa from "papaparse";
import "./App.css";

function App() {
  const [movies, setMovies] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMovie, setSelectedMovie] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState("");
  const [vectors, setVectors] = useState(null);

  const searchRef = useRef(null);
  const suggestionsRef = useRef(null);

  // Load CSV and prepare recommendation data
  useEffect(() => {
    loadMovieData();
  }, []);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(e.target) &&
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadMovieData = async () => {
    setDataLoading(true);
    try {
      // Try backend first, fall back to public folder
      let moviesText, creditsText;

      try {
        const moviesResponse = await fetch(
          "http://localhost:5000/data/tmdb_5000_movies.csv"
        );
        if (!moviesResponse.ok) throw new Error("Backend unavailable");
        moviesText = await moviesResponse.text();

        const creditsResponse = await fetch(
          "http://localhost:5000/data/tmdb_5000_credits.csv"
        );
        creditsText = await creditsResponse.text();
      } catch {
        // Fall back to public directory served by React dev server
        const moviesResponse = await fetch("/tmdb_5000_movies.csv");
        moviesText = await moviesResponse.text();
        const creditsResponse = await fetch("/tmdb_5000_credits.csv");
        creditsText = await creditsResponse.text();
      }

      const moviesParsed = Papa.parse(moviesText, { header: true });
      const creditsParsed = Papa.parse(creditsText, { header: true });

      const processedMovies = processMovieData(
        moviesParsed.data,
        creditsParsed.data
      );

      setMovies(processedMovies.map((m) => m.title));

      const vectorData = calculateVectors(processedMovies);
      setVectors(vectorData);
    } catch (err) {
      setError("Failed to load movie data: " + err.message);
    } finally {
      setDataLoading(false);
    }
  };

  const processMovieData = (moviesData, creditsData) => {
    const merged = [];

    moviesData.forEach((movie) => {
      if (!movie.title || !movie.overview) return;

      const credit = creditsData.find((c) => c.title === movie.title);
      if (!credit) return;

      const genres = safeJsonParse(movie.genres).map((g) => g.name);
      const keywords = safeJsonParse(movie.keywords).map((k) => k.name);
      const cast = safeJsonParse(credit.cast)
        .slice(0, 3)
        .map((c) => c.name);
      const crew = safeJsonParse(credit.crew)
        .filter((c) => c.job === "Director")
        .map((c) => c.name);

      const tags = [
        ...genres.map((g) => g.replace(/\s/g, "")),
        ...keywords.map((k) => k.replace(/\s/g, "")),
        ...cast.map((c) => c.replace(/\s/g, "")),
        ...crew.map((c) => c.replace(/\s/g, "")),
        ...movie.overview.split(/\s+/).map((w) => w.toLowerCase()),
      ];

      merged.push({
        id: movie.id,
        title: movie.title,
        tags: tags.join(" ").toLowerCase(),
      });
    });

    return merged;
  };

  const safeJsonParse = (str) => {
    try {
      return str ? JSON.parse(str) : [];
    } catch {
      return [];
    }
  };

  const calculateVectors = (moviesData) => {
    const allWords = new Set();
    const tagsList = moviesData.map((m) => m.tags.split(" "));

    tagsList.forEach((tags) => {
      tags.forEach((tag) => {
        if (tag.length > 0) allWords.add(tag);
      });
    });

    const wordArray = Array.from(allWords).sort();
    const vectors = moviesData.map((movie) => {
      const movieWords = movie.tags.split(" ");
      return wordArray.map((word) =>
        movieWords.filter((w) => w === word).length
      );
    });

    return { vectors, wordArray, movies: moviesData };
  };

  const cosineSimilarity = (vecA, vecB) => {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    if (magnitudeA === 0 || magnitudeB === 0) return 0;
    return dotProduct / (magnitudeA * magnitudeB);
  };

  // Filter suggestions based on search query
  const handleSearchChange = useCallback(
    (e) => {
      const query = e.target.value;
      setSearchQuery(query);
      setSelectedMovie("");
      setRecommendations([]);
      setError("");
      setActiveSuggestion(-1);

      if (query.trim().length === 0) {
        setSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      const filtered = movies
        .filter((movie) =>
          movie.toLowerCase().includes(query.toLowerCase())
        )
        .slice(0, 8); // show max 8 suggestions

      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    },
    [movies]
  );

  // Handle keyboard navigation in suggestions
  const handleKeyDown = (e) => {
    if (!showSuggestions) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSuggestion((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestion((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeSuggestion >= 0 && suggestions[activeSuggestion]) {
        selectMovie(suggestions[activeSuggestion]);
      } else if (suggestions.length > 0) {
        selectMovie(suggestions[0]);
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const selectMovie = (movie) => {
    setSearchQuery(movie);
    setSelectedMovie(movie);
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestion(-1);
    generateRecommendations(movie);
  };

  const generateRecommendations = (movie) => {
    setRecommendations([]);
    setError("");
    setLoading(true);

    setTimeout(() => {
      try {
        if (!vectors) {
          setError("Recommendation system not ready yet. Please wait.");
          setLoading(false);
          return;
        }

        const movieIndex = vectors.movies.findIndex((m) => m.title === movie);
        if (movieIndex === -1) {
          setError("Movie not found in database.");
          setLoading(false);
          return;
        }

        const selectedVector = vectors.vectors[movieIndex];
        const similarities = vectors.vectors.map((vec, idx) => ({
          index: idx,
          title: vectors.movies[idx].title,
          similarity: cosineSimilarity(selectedVector, vec),
        }));

        const topRecommendations = similarities
          .filter((s) => s.index !== movieIndex)
          .sort((a, b) => b.similarity - a.similarity)
          .slice(0, 5)
          .map((s) => s.title);

        setRecommendations(topRecommendations);
      } catch (err) {
        setError("Error generating recommendations: " + err.message);
      }
      setLoading(false);
    }, 500);
  };

  const highlightMatch = (text, query) => {
    if (!query) return text;
    const idx = text.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.substring(0, idx)}
        <mark>{text.substring(idx, idx + query.length)}</mark>
        {text.substring(idx + query.length)}
      </>
    );
  };

  return (
    <div className="container">
      <div className="recommendation-card">
        {/* Header */}
        <div className="header">
          <div className="cinema-icon">🎬</div>
          <h1 className="title">Movie Recommendation System</h1>
          <p className="subtitle">
            Search for a movie and discover similar ones instantly
          </p>
        </div>

        {/* Search Box */}
        <div className="form-group">
          <label className="label" htmlFor="movie-search">
            🔍 Search for a Movie
          </label>
          <div className="search-wrapper">
            <input
              id="movie-search"
              ref={searchRef}
              type="text"
              className="search-input"
              placeholder={
                dataLoading
                  ? "Loading movies..."
                  : "Type a movie name (e.g. Avatar, Inception...)"
              }
              value={searchQuery}
              onChange={handleSearchChange}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                if (suggestions.length > 0) setShowSuggestions(true);
              }}
              disabled={dataLoading}
              autoComplete="off"
            />
            {searchQuery && (
              <button
                className="clear-btn"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedMovie("");
                  setSuggestions([]);
                  setShowSuggestions(false);
                  setRecommendations([]);
                  setError("");
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}

            {/* Autocomplete Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <ul className="suggestions-list" ref={suggestionsRef}>
                {suggestions.map((movie, idx) => (
                  <li
                    key={idx}
                    className={`suggestion-item ${
                      activeSuggestion === idx ? "active" : ""
                    }`}
                    onMouseDown={() => selectMovie(movie)}
                    onMouseEnter={() => setActiveSuggestion(idx)}
                  >
                    <span className="suggestion-icon">🎥</span>
                    <span className="suggestion-text">
                      {highlightMatch(movie, searchQuery)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {dataLoading && (
            <div className="data-loading">
              <span className="spinner"></span> Loading movie database...
            </div>
          )}
        </div>

        {/* Selected Movie Badge */}
        {selectedMovie && !loading && (
          <div className="selected-badge">
            <span className="selected-label">Selected:</span>
            <span className="selected-movie">🎞️ {selectedMovie}</span>
          </div>
        )}

        {/* Error */}
        {error && <div className="error">⚠️ {error}</div>}

        {/* Loading Recommendations */}
        {loading && (
          <div className="loading">
            <span className="spinner"></span>
            Generating recommendations...
          </div>
        )}

        {/* Recommendations */}
        {selectedMovie && !loading && recommendations.length > 0 && (
          <div className="recommendations">
            <h2 className="recommendations-title">
              ✨ Top 5 Movies Similar to <em>{selectedMovie}</em>
            </h2>
            <ul className="movie-list">
              {recommendations.map((movie, idx) => (
                <li
                  key={idx}
                  className="movie-item"
                  onClick={() => selectMovie(movie)}
                  title={`Find movies similar to ${movie}`}
                >
                  <span className="movie-number">{idx + 1}</span>
                  <span className="movie-title">{movie}</span>
                  <span className="movie-action">→</span>
                </li>
              ))}
            </ul>
            <p className="click-hint">
              💡 Click any recommendation to explore similar movies
            </p>
          </div>
        )}

        {/* No selection prompt */}
        {!selectedMovie && !loading && !dataLoading && movies.length > 0 && (
          <div className="no-selection">
            <div className="no-selection-icon">🍿</div>
            <p>Search and select a movie above to get recommendations</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
