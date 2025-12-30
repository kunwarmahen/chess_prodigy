import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function LeaderboardPage({ token, user, onChallengePlayer }) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const response = await fetch(
        "http://localhost:3000/api/users/leaderboard",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      setPlayers(data);
    } catch (error) {
      console.error("Failed to fetch leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRankBadge = (rank) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `#${rank}`;
  };

  const getRankColor = (rank) => {
    if (rank === 1) return "#ffd700";
    if (rank === 2) return "#c0c0c0";
    if (rank === 3) return "#cd7f32";
    return "#667eea";
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        paddingBottom: "2rem",
      }}
    >
      {/* Header */}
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
        <h1 style={{ margin: 0, fontSize: "1.5rem" }}>🏆 Leaderboard</h1>
        <button
          onClick={() => navigate("/")}
          style={{
            background: "rgba(255,255,255,0.2)",
            color: "white",
            border: "1px solid rgba(255,255,255,0.3)",
            padding: "0.5rem 1rem",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "bold",
            transition: "all 0.3s",
          }}
          onMouseEnter={(e) => {
            e.target.style.background = "rgba(255,255,255,0.3)";
          }}
          onMouseLeave={(e) => {
            e.target.style.background = "rgba(255,255,255,0.2)";
          }}
        >
          ← Back to Home
        </button>
      </nav>

      <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "3rem 2rem" }}>
        <div
          style={{
            background: "white",
            borderRadius: "12px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            overflow: "hidden",
          }}
        >
          {loading ? (
            <div
              style={{
                padding: "3rem",
                textAlign: "center",
                color: "#667eea",
                fontSize: "1.1rem",
              }}
            >
              <div
                style={{
                  display: "inline-block",
                  animation: "pulse 1.5s infinite",
                }}
              >
                ⏳ Loading leaderboard...
              </div>
            </div>
          ) : players.length === 0 ? (
            <div
              style={{
                padding: "3rem",
                textAlign: "center",
                color: "#999",
              }}
            >
              <p style={{ fontSize: "1.1rem", margin: 0 }}>
                No players on the leaderboard yet. Be the first to play!
              </p>
            </div>
          ) : (
            <div>
              {/* Header Row */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "80px 1fr 120px 100px 150px 120px",
                  padding: "1rem 1.5rem",
                  background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  color: "white",
                  fontWeight: "bold",
                  fontSize: "0.9rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                <div>Rank</div>
                <div>Player</div>
                <div>Rating</div>
                <div>Level</div>
                <div>Record</div>
                <div style={{ textAlign: "center" }}>Action</div>
              </div>

              {/* Player Rows */}
              {players.map((player, index) => {
                const rank = index + 1;
                const isCurrentUser = player.id === user?.id;
                const winRate =
                  player.totalGames > 0
                    ? ((player.wins / player.totalGames) * 100).toFixed(0)
                    : 0;

                return (
                  <div
                    key={player.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "80px 1fr 120px 100px 150px 120px",
                      padding: "1.25rem 1.5rem",
                      alignItems: "center",
                      background: isCurrentUser
                        ? "linear-gradient(90deg, #f0f4ff 0%, #e0e7ff 100%)"
                        : index % 2 === 0
                        ? "#fafafa"
                        : "white",
                      borderBottom: "1px solid #f0f0f0",
                      transition: "all 0.3s",
                      position: "relative",
                    }}
                    onMouseEnter={(e) => {
                      if (!isCurrentUser) {
                        e.currentTarget.style.background = "#f8f9ff";
                        e.currentTarget.style.transform = "translateX(4px)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isCurrentUser) {
                        e.currentTarget.style.background =
                          index % 2 === 0 ? "#fafafa" : "white";
                        e.currentTarget.style.transform = "translateX(0)";
                      }
                    }}
                  >
                    {/* Rank */}
                    <div
                      style={{
                        fontSize: rank <= 3 ? "1.8rem" : "1.2rem",
                        fontWeight: "bold",
                        color: getRankColor(rank),
                      }}
                    >
                      {getRankBadge(rank)}
                    </div>

                    {/* Player Name */}
                    <div>
                      <div
                        style={{
                          fontWeight: "600",
                          color: "#2c3e50",
                          fontSize: "1rem",
                        }}
                      >
                        {player.username}
                        {isCurrentUser && (
                          <span
                            style={{
                              marginLeft: "0.5rem",
                              fontSize: "0.75rem",
                              background: "#667eea",
                              color: "white",
                              padding: "0.2rem 0.5rem",
                              borderRadius: "4px",
                            }}
                          >
                            YOU
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Rating */}
                    <div
                      style={{
                        fontSize: "1.1rem",
                        fontWeight: "bold",
                        color: "#667eea",
                      }}
                    >
                      {Math.round(player.rating)}
                    </div>

                    {/* Level */}
                    <div
                      style={{
                        fontSize: "0.95rem",
                        color: "#7f8c8d",
                        fontWeight: "500",
                      }}
                    >
                      Level {player.level}
                    </div>

                    {/* W/L/D Record */}
                    <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.85rem" }}>
                      <span
                        style={{
                          background: "#d4edda",
                          color: "#155724",
                          padding: "0.25rem 0.5rem",
                          borderRadius: "4px",
                          fontWeight: "600",
                        }}
                      >
                        W: {player.wins}
                      </span>
                      <span
                        style={{
                          background: "#f8d7da",
                          color: "#721c24",
                          padding: "0.25rem 0.5rem",
                          borderRadius: "4px",
                          fontWeight: "600",
                        }}
                      >
                        L: {player.losses}
                      </span>
                      <span
                        style={{
                          background: "#d1ecf1",
                          color: "#0c5460",
                          padding: "0.25rem 0.5rem",
                          borderRadius: "4px",
                          fontWeight: "600",
                        }}
                      >
                        D: {player.draws}
                      </span>
                    </div>

                    {/* Challenge Button */}
                    <div style={{ textAlign: "center" }}>
                      {!isCurrentUser && (
                        <button
                          onClick={() => onChallengePlayer?.(player)}
                          style={{
                            background: "#667eea",
                            color: "white",
                            border: "none",
                            padding: "0.5rem 1rem",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "0.85rem",
                            fontWeight: "600",
                            transition: "all 0.3s",
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.background = "#5568d3";
                            e.target.style.transform = "scale(1.05)";
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.background = "#667eea";
                            e.target.style.transform = "scale(1)";
                          }}
                        >
                          ⚔️ Challenge
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Stats Summary */}
        {!loading && players.length > 0 && (
          <div
            style={{
              marginTop: "2rem",
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "1rem",
            }}
          >
            <div
              style={{
                background: "white",
                padding: "1.5rem",
                borderRadius: "12px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2rem", fontWeight: "bold", color: "#667eea" }}>
                {players.length}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem", marginTop: "0.5rem" }}>
                Total Players
              </div>
            </div>
            <div
              style={{
                background: "white",
                padding: "1.5rem",
                borderRadius: "12px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2rem", fontWeight: "bold", color: "#10b981" }}>
                {Math.round(players[0]?.rating || 0)}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem", marginTop: "0.5rem" }}>
                Top Rating
              </div>
            </div>
            <div
              style={{
                background: "white",
                padding: "1.5rem",
                borderRadius: "12px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2rem", fontWeight: "bold", color: "#f59e0b" }}>
                {players.reduce((sum, p) => sum + p.totalGames, 0)}
              </div>
              <div style={{ color: "#7f8c8d", fontSize: "0.9rem", marginTop: "0.5rem" }}>
                Games Played
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
