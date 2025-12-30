import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function HomePage({ user, onLogout }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showChallengeModal, setShowChallengeModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [incomingChallenges, setIncomingChallenges] = useState([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [showDifficultyModal, setShowDifficultyModal] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState("medium");

  useEffect(() => {
    fetchIncomingChallenges();
    const interval = setInterval(fetchIncomingChallenges, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const fetchIncomingChallenges = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/challenges/incoming", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await response.json();
      setIncomingChallenges(data);
    } catch (error) {
      console.error("Failed to fetch challenges:", error);
    }
  };

  const searchPlayers = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setLoadingSearch(true);
    try {
      const response = await fetch(
        `http://localhost:3000/api/users/search?q=${encodeURIComponent(query)}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      const data = await response.json();
      setSearchResults(data.filter((p) => p.id !== user.id));
    } catch (error) {
      console.error("Failed to search players:", error);
    } finally {
      setLoadingSearch(false);
    }
  };

  const challengePlayer = async (player) => {
    try {
      const response = await fetch("http://localhost:3000/api/challenges", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          challengedId: player.id,
          colorAssignment: "RANDOM",
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(`Error: ${error.error}`);
        return;
      }

      alert(`Challenge sent to ${player.username}!`);
      setShowChallengeModal(false);
      setSearchQuery("");
      setSearchResults([]);
    } catch (error) {
      console.error("Failed to challenge player:", error);
      alert("Failed to send challenge");
    }
  };

  const acceptChallenge = async (challengeId) => {
    try {
      const response = await fetch(
        `http://localhost:3000/api/challenges/${challengeId}/accept`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const data = await response.json();
      if (!response.ok) {
        alert(`Error: ${data.error}`);
        return;
      }

      navigate(`/game/${data.game.id}`);
    } catch (error) {
      console.error("Failed to accept challenge:", error);
      alert("Failed to accept challenge");
    }
  };

  const rejectChallenge = async (challengeId) => {
    try {
      await fetch(`http://localhost:3000/api/challenges/${challengeId}/reject`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      fetchIncomingChallenges();
    } catch (error) {
      console.error("Failed to reject challenge:", error);
    }
  };

  const createAIGame = async (difficulty) => {
    setLoading(true);
    setShowDifficultyModal(false);
    try {
      const response = await fetch("http://localhost:3000/api/games", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          opponentId: user.id, // Placeholder ID for AI opponent
          whiteEnablesAI: true,
          blackEnablesAI: false, // AI doesn't need suggestions
          isAIGame: true,
          aiDifficulty: difficulty,
        }),
      });

      const game = await response.json();

      if (!response.ok) {
        alert(`Error: ${game.error}`);
        return;
      }

      navigate(`/game/${game.id}`);
    } catch (error) {
      console.error("Failed to create game:", error);
      alert("Failed to create game");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        paddingBottom: "2rem",
      }}
    >
      <nav
        style={{
          background: "rgba(0,0,0,0.3)",
          color: "white",
          padding: "1rem 2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          backdropFilter: "blur(10px)",
          boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
        }}
      >
        <h1 style={{ margin: 0 }}>♟️ Chess Learning</h1>
        <button
          onClick={onLogout}
          style={{
            background: "rgba(255,255,255,0.2)",
            color: "white",
            border: "1px solid rgba(255,255,255,0.3)",
            padding: "0.5rem 1rem",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          Logout
        </button>
      </nav>

      <div
        style={{ maxWidth: "1200px", margin: "0 auto", padding: "3rem 2rem" }}
      >
        {/* Welcome Section */}
        <div
          style={{
            background: "white",
            padding: "2rem",
            borderRadius: "12px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            textAlign: "center",
            marginBottom: "2rem",
          }}
        >
          <h2 style={{ color: "#2c3e50", margin: "0 0 0.5rem 0" }}>
            Welcome, {user?.username}!
          </h2>
          <p style={{ color: "#7f8c8d", margin: "0 0 1rem 0" }}>
            Ready to improve your chess skills?
          </p>
          <div
            style={{
              display: "flex",
              gap: "2rem",
              justifyContent: "center",
              marginTop: "1rem",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "2rem",
                  fontWeight: "bold",
                  color: "#667eea",
                }}
              >
                {user?.rating}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem" }}>Rating</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "2rem",
                  fontWeight: "bold",
                  color: "#667eea",
                }}
              >
                {user?.level}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem" }}>Level</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "2rem",
                  fontWeight: "bold",
                  color: "#667eea",
                }}
              >
                {user?.totalGames || 0}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem" }}>Games</div>
            </div>
          </div>
        </div>

        {/* Incoming Challenges */}
        {incomingChallenges.length > 0 && (
          <div
            style={{
              background: "white",
              padding: "1.5rem",
              borderRadius: "12px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
              marginBottom: "2rem",
            }}
          >
            <h3 style={{ color: "#2c3e50", margin: "0 0 1rem 0" }}>
              ⚔️ Incoming Challenges ({incomingChallenges.length})
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {incomingChallenges.map((challenge) => (
                <div
                  key={challenge.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "1rem",
                    background: "#f8f9ff",
                    borderRadius: "8px",
                    border: "1px solid #e0e7ff",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: "bold", color: "#2c3e50" }}>
                      {challenge.challenger.username}
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "#7f8c8d" }}>
                      Rating: {Math.round(challenge.challenger.rating)}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      onClick={() => acceptChallenge(challenge.id)}
                      style={{
                        background: "#10b981",
                        color: "white",
                        border: "none",
                        padding: "0.5rem 1rem",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontWeight: "600",
                      }}
                    >
                      ✓ Accept
                    </button>
                    <button
                      onClick={() => rejectChallenge(challenge.id)}
                      style={{
                        background: "#ef4444",
                        color: "white",
                        border: "none",
                        padding: "0.5rem 1rem",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontWeight: "600",
                      }}
                    >
                      ✗ Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: "1.5rem",
            marginBottom: "2rem",
          }}
        >
          <button
            onClick={() => setShowChallengeModal(true)}
            style={{
              background: "#667eea",
              color: "white",
              border: "none",
              padding: "2rem",
              borderRadius: "12px",
              fontSize: "1.2rem",
              fontWeight: "bold",
              cursor: "pointer",
              boxShadow: "0 10px 30px rgba(102, 126, 234, 0.3)",
              transition: "all 0.3s",
            }}
            onMouseEnter={(e) =>
              (e.target.style.transform = "translateY(-4px)")
            }
            onMouseLeave={(e) =>
              (e.target.style.transform = "translateY(0)")
            }
          >
            ⚔️ Challenge Player
          </button>

          <button
            onClick={() => setShowDifficultyModal(true)}
            disabled={loading}
            style={{
              background: loading ? "#95a5a6" : "#10b981",
              color: "white",
              border: "none",
              padding: "2rem",
              borderRadius: "12px",
              fontSize: "1.2rem",
              fontWeight: "bold",
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 10px 30px rgba(16, 185, 129, 0.3)",
              transition: "all 0.3s",
            }}
            onMouseEnter={(e) =>
              !loading && (e.target.style.transform = "translateY(-4px)")
            }
            onMouseLeave={(e) =>
              !loading && (e.target.style.transform = "translateY(0)")
            }
          >
            🤖 {loading ? "Starting..." : "Play vs AI"}
          </button>

          <button
            onClick={() => navigate("/leaderboard")}
            style={{
              background: "#764ba2",
              color: "white",
              border: "none",
              padding: "2rem",
              borderRadius: "12px",
              fontSize: "1.2rem",
              fontWeight: "bold",
              cursor: "pointer",
              boxShadow: "0 10px 30px rgba(118, 75, 162, 0.3)",
              transition: "all 0.3s",
            }}
            onMouseEnter={(e) =>
              (e.target.style.transform = "translateY(-4px)")
            }
            onMouseLeave={(e) => (e.target.style.transform = "translateY(0)")}
          >
            🏆 Leaderboard
          </button>
        </div>

        {/* Stats Section */}
        <div
          style={{
            background: "white",
            padding: "2rem",
            borderRadius: "12px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
          }}
        >
          <h3 style={{ color: "#2c3e50", margin: "0 0 1.5rem 0" }}>
            📊 Your Statistics
          </h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "1rem",
            }}
          >
            <div
              style={{
                background: "#f0f4ff",
                padding: "1rem",
                borderRadius: "8px",
                textAlign: "center",
                borderLeft: "4px solid #667eea",
              }}
            >
              <div
                style={{
                  fontSize: "1.5rem",
                  fontWeight: "bold",
                  color: "#667eea",
                }}
              >
                {user?.wins || 0}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem" }}>Wins</div>
            </div>
            <div
              style={{
                background: "#fff0f4",
                padding: "1rem",
                borderRadius: "8px",
                textAlign: "center",
                borderLeft: "4px solid #e74c3c",
              }}
            >
              <div
                style={{
                  fontSize: "1.5rem",
                  fontWeight: "bold",
                  color: "#e74c3c",
                }}
              >
                {user?.losses || 0}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem" }}>Losses</div>
            </div>
            <div
              style={{
                background: "#f0f9ff",
                padding: "1rem",
                borderRadius: "8px",
                textAlign: "center",
                borderLeft: "4px solid #3b82f6",
              }}
            >
              <div
                style={{
                  fontSize: "1.5rem",
                  fontWeight: "bold",
                  color: "#3b82f6",
                }}
              >
                {user?.draws || 0}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem" }}>Draws</div>
            </div>
            <div
              style={{
                background: "#f0fdf4",
                padding: "1rem",
                borderRadius: "8px",
                textAlign: "center",
                borderLeft: "4px solid #10b981",
              }}
            >
              <div
                style={{
                  fontSize: "1.5rem",
                  fontWeight: "bold",
                  color: "#10b981",
                }}
              >
                {user?.totalGames > 0
                  ? ((user?.wins / user?.totalGames) * 100).toFixed(0)
                  : 0}
                %
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem" }}>
                Win Rate
              </div>
            </div>
          </div>
        </div>

        {/* Challenge Modal */}
        {showChallengeModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
            }}
            onClick={() => setShowChallengeModal(false)}
          >
            <div
              style={{
                background: "white",
                borderRadius: "12px",
                padding: "2rem",
                maxWidth: "500px",
                width: "90%",
                maxHeight: "80vh",
                overflow: "auto",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "1.5rem",
                }}
              >
                <h2 style={{ margin: 0, color: "#2c3e50" }}>
                  Challenge a Player
                </h2>
                <button
                  onClick={() => setShowChallengeModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: "1.5rem",
                    cursor: "pointer",
                    color: "#7f8c8d",
                  }}
                >
                  ✕
                </button>
              </div>

              <input
                type="text"
                placeholder="Search for players..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  searchPlayers(e.target.value);
                }}
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  borderRadius: "6px",
                  border: "2px solid #e0e7ff",
                  fontSize: "1rem",
                  marginBottom: "1rem",
                  boxSizing: "border-box",
                }}
              />

              {loadingSearch && (
                <div
                  style={{
                    textAlign: "center",
                    color: "#667eea",
                    padding: "1rem",
                  }}
                >
                  Searching...
                </div>
              )}

              {searchResults.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {searchResults.map((player) => (
                    <div
                      key={player.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "1rem",
                        background: "#f8f9ff",
                        borderRadius: "8px",
                        border: "1px solid #e0e7ff",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontWeight: "bold",
                            color: "#2c3e50",
                            marginBottom: "0.25rem",
                          }}
                        >
                          {player.username}
                        </div>
                        <div
                          style={{
                            fontSize: "0.85rem",
                            color: "#7f8c8d",
                          }}
                        >
                          Rating: {Math.round(player.rating)} • Level{" "}
                          {player.level}
                        </div>
                      </div>
                      <button
                        onClick={() => challengePlayer(player)}
                        style={{
                          background: "#667eea",
                          color: "white",
                          border: "none",
                          padding: "0.5rem 1rem",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontWeight: "600",
                          transition: "all 0.3s",
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = "#5568d3";
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = "#667eea";
                        }}
                      >
                        Challenge
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {!loadingSearch && searchQuery && searchResults.length === 0 && (
                <div
                  style={{
                    textAlign: "center",
                    color: "#7f8c8d",
                    padding: "2rem",
                  }}
                >
                  No players found matching "{searchQuery}"
                </div>
              )}

              {!searchQuery && (
                <div
                  style={{
                    textAlign: "center",
                    color: "#7f8c8d",
                    padding: "2rem",
                  }}
                >
                  Start typing to search for players
                </div>
              )}
            </div>
          </div>
        )}

        {/* Difficulty Selection Modal */}
        {showDifficultyModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
            }}
            onClick={() => setShowDifficultyModal(false)}
          >
            <div
              style={{
                background: "white",
                borderRadius: "12px",
                padding: "2rem",
                maxWidth: "500px",
                width: "90%",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "1.5rem",
                }}
              >
                <h2 style={{ margin: 0, color: "#2c3e50" }}>
                  Select AI Difficulty
                </h2>
                <button
                  onClick={() => setShowDifficultyModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: "1.5rem",
                    cursor: "pointer",
                    color: "#7f8c8d",
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {/* Easy */}
                <button
                  onClick={() => createAIGame("easy")}
                  disabled={loading}
                  style={{
                    background: loading ? "#e0e0e0" : "#d4edda",
                    color: loading ? "#999" : "#155724",
                    border: "2px solid #c3e6cb",
                    padding: "1.5rem",
                    borderRadius: "8px",
                    cursor: loading ? "not-allowed" : "pointer",
                    transition: "all 0.3s",
                    textAlign: "left",
                  }}
                  onMouseEnter={(e) =>
                    !loading && (e.target.style.transform = "scale(1.02)")
                  }
                  onMouseLeave={(e) =>
                    !loading && (e.target.style.transform = "scale(1)")
                  }
                >
                  <div style={{ fontSize: "1.3rem", fontWeight: "bold", marginBottom: "0.5rem" }}>
                    😊 Easy
                  </div>
                  <div style={{ fontSize: "0.9rem", opacity: 0.8 }}>
                    Perfect for beginners • Skill Level 5 • Depth 8
                  </div>
                </button>

                {/* Medium */}
                <button
                  onClick={() => createAIGame("medium")}
                  disabled={loading}
                  style={{
                    background: loading ? "#e0e0e0" : "#fff3cd",
                    color: loading ? "#999" : "#856404",
                    border: "2px solid #ffeeba",
                    padding: "1.5rem",
                    borderRadius: "8px",
                    cursor: loading ? "not-allowed" : "pointer",
                    transition: "all 0.3s",
                    textAlign: "left",
                  }}
                  onMouseEnter={(e) =>
                    !loading && (e.target.style.transform = "scale(1.02)")
                  }
                  onMouseLeave={(e) =>
                    !loading && (e.target.style.transform = "scale(1)")
                  }
                >
                  <div style={{ fontSize: "1.3rem", fontWeight: "bold", marginBottom: "0.5rem" }}>
                    🎯 Medium (Recommended)
                  </div>
                  <div style={{ fontSize: "0.9rem", opacity: 0.8 }}>
                    Good challenge for intermediate players • Skill Level 10 • Depth 15
                  </div>
                </button>

                {/* Hard */}
                <button
                  onClick={() => createAIGame("hard")}
                  disabled={loading}
                  style={{
                    background: loading ? "#e0e0e0" : "#f8d7da",
                    color: loading ? "#999" : "#721c24",
                    border: "2px solid #f5c6cb",
                    padding: "1.5rem",
                    borderRadius: "8px",
                    cursor: loading ? "not-allowed" : "pointer",
                    transition: "all 0.3s",
                    textAlign: "left",
                  }}
                  onMouseEnter={(e) =>
                    !loading && (e.target.style.transform = "scale(1.02)")
                  }
                  onMouseLeave={(e) =>
                    !loading && (e.target.style.transform = "scale(1)")
                  }
                >
                  <div style={{ fontSize: "1.3rem", fontWeight: "bold", marginBottom: "0.5rem" }}>
                    🔥 Hard
                  </div>
                  <div style={{ fontSize: "0.9rem", opacity: 0.8 }}>
                    Expert level • Skill Level 20 • Depth 20
                  </div>
                </button>
              </div>

              {loading && (
                <div
                  style={{
                    textAlign: "center",
                    marginTop: "1rem",
                    color: "#667eea",
                    fontSize: "0.9rem",
                  }}
                >
                  Creating game...
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
