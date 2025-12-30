import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Chess } from "chess.js";
import io from "socket.io-client";

const PIECES = {
  p: "♟",
  P: "♙",
  n: "♞",
  N: "♘",
  b: "♝",
  B: "♗",
  r: "♜",
  R: "♖",
  q: "♛",
  Q: "♕",
  k: "♚",
  K: "♔",
};

const ChessBoard = ({
  fen,
  onSquarePress,
  selectedSquare,
  legalMoves,
  highlightedSquare,
}) => {
  const squares = ["a", "b", "c", "d", "e", "f", "g", "h"];

  const getPieceAt = (file, rank) => {
    const board = fen.split(" ")[0].split("/");
    const row = board[8 - rank];
    let fileIndex = 0;
    for (const char of row) {
      if (/\d/.test(char)) {
        fileIndex += parseInt(char);
      } else {
        if (fileIndex === squares.indexOf(file)) {
          return PIECES[char] || "";
        }
        fileIndex++;
      }
    }
    return "";
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(8, 70px)",
        gridTemplateRows: "repeat(8, 70px)",
        gap: 0,
        background: "#333",
        padding: 0,
        margin: "20px auto",
        border: "4px solid #333",
        boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        width: "560px",
        height: "560px",
      }}
    >
      {Array.from({ length: 64 }).map((_, i) => {
        const rank = 8 - Math.floor(i / 8);
        const file = squares[i % 8];
        const square = `${file}${rank}`;
        const isLight = (i + Math.floor(i / 8)) % 2 === 0;
        const piece = getPieceAt(file, rank);
        const isSelected = selectedSquare === square;
        const isLegal = legalMoves.includes(square);
        const isHighlighted = highlightedSquare === square;

        return (
          <div
            key={square}
            onClick={() => onSquarePress(square)}
            style={{
              width: "70px",
              height: "70px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isSelected
                ? "#baca44"
                : isHighlighted
                ? "#f59e0b"
                : isLight
                ? "#f0d9b5"
                : "#b58863",
              cursor: "pointer",
              position: "relative",
              fontSize: "45px",
              transition: "all 0.2s",
              userSelect: "none",
            }}
          >
            <span
              style={{
                textShadow: "1px 1px 2px rgba(0,0,0,0.2)",
                filter: isHighlighted ? "brightness(1.1)" : "brightness(1)",
              }}
            >
              {piece}
            </span>
            {isLegal && (
              <div
                style={{
                  width: "16px",
                  height: "16px",
                  background: "rgba(0, 0, 0, 0.4)",
                  borderRadius: "50%",
                  position: "absolute",
                  boxShadow: "inset 0 0 3px rgba(0,0,0,0.6)",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default function GamePage({ token, user }) {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const chessRef = useRef(new Chess()); // Use ref instead of useState
  const [fen, setFen] = useState(chessRef.current.fen());
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [highlightedSquare, setHighlightedSquare] = useState(null);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [suggestions, setSuggestions] = useState([]);
  const [moveHistory, setMoveHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [gameStatus, setGameStatus] = useState("IN_PROGRESS");
  const [lastMove, setLastMove] = useState(null);
  const [opponentName, setOpponentName] = useState("Opponent");
  const [playerRating, setPlayerRating] = useState(user?.rating || 1200);
  const [opponentRating, setOpponentRating] = useState(1200);
  const [isPlayerWhite, setIsPlayerWhite] = useState(true);
  const [animatingMove, setAnimatingMove] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    console.log("Game ID from URL:", gameId);

    socketRef.current = io("http://localhost:3000", {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      query: {
        userId: user?.id,
      },
    });

    socketRef.current.on("connect", () => {
      console.log("Socket connected");
      socketRef.current.emit("game:join", gameId);
    });

    // Receive initial game state when joining
    socketRef.current.on("game:state", (data) => {
      console.log("Received game state:", data);
      const chess = chessRef.current;
      chess.load(data.fen);
      setFen(data.fen);
      console.log(`Game synced with ${data.moveCount} moves`);
    });

    // Handle resync when board state is out of sync
    socketRef.current.on("game:resync", (data) => {
      console.warn("Board resyncing:", data.message);
      const chess = chessRef.current;
      chess.load(data.fen);
      setFen(data.fen);
      setSelectedSquare(null);
      setLegalMoves([]);
      setLoading(false);
      alert(data.message);
    });

    socketRef.current.on("game:move", (data) => {
      // Ignore if this is our own move
      if (data.playerId === user?.id) {
        console.log("Ignoring own move echo");
        setLoading(false);
        return;
      }

      console.log("Received move:", data);
      try {
        const chess = chessRef.current;

        // Use FEN from backend as source of truth if available
        if (data.fen) {
          chess.load(data.fen);
          setFen(data.fen);
        } else {
          // Fallback to applying move locally
          const move = chess.move(data.moveUCI);
          if (move) {
            setFen(chess.fen());
          }
        }

        // Update UI
        setMoveHistory((prev) => [
          ...prev,
          { san: data.moveSAN, player: data.playerId === 'AI' ? 'AI' : 'opponent' },
        ]);
        setSelectedSquare(null);
        setLegalMoves([]);
        setLoading(false);

        const moveFrom = data.moveUCI.substring(0, 2);
        const moveTo = data.moveUCI.substring(2, 4);
        setLastMove({ from: moveFrom, to: moveTo });
        animateMove(moveFrom, moveTo);

        speakMove(`${data.playerId === 'AI' ? 'AI' : 'Opponent'} played ${data.moveSAN}`);
      } catch (error) {
        console.error("Error processing move:", error);
        // Request resync
        socketRef.current.emit("game:join", gameId);
      }
    });

    socketRef.current.on("game:suggestions", (data) => {
      console.log("Received suggestions:", data);
      setSuggestions(data.suggestions);
    });

    socketRef.current.on("game:move-analysis", (data) => {
      console.log("Received move analysis:", data);

      // Show the player's move with feedback
      const analysisData = {
        suggestions: [
          {
            rank: 0,
            moveSAN: data.playerMove.uci,
            moveUCI: data.playerMove.uci,
            evaluation: data.playerMove.evaluation,
            explanation: `Your move: ${data.playerMove.explanation}`,
            isYourMove: true,
          },
          ...data.betterMoves,
        ],
      };

      setSuggestions(analysisData.suggestions);
    });

    socketRef.current.on("game:ended", (data) => {
      console.log("Game ended:", data);
      setGameStatus("COMPLETED");
      speakMove(
        data.result === "WHITE_WIN"
          ? "White wins!"
          : data.result === "BLACK_WIN"
          ? "Black wins!"
          : "Draw!"
      );
    });

    socketRef.current.on("error", (data) => {
      console.error("Socket error:", data);
    });

    socketRef.current.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    return () => {
      socketRef.current?.emit("game:leave", gameId);
      socketRef.current?.disconnect();
    };
  }, [gameId, user]);

  const animateMove = (from, to) => {
    setAnimatingMove({ from, to });
    setTimeout(() => setAnimatingMove(null), 500);
  };

  const speakMove = (text) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const showSuggestionAnimation = (suggestion) => {
    if (suggestion.isYourMove) return;

    // Extract from and to squares from UCI (e.g., "e2e4" -> "e2" and "e4")
    const fromSquare = suggestion.moveUCI.substring(0, 2);
    const toSquare = suggestion.moveUCI.substring(2, 4);

    console.log(`Highlighting move: ${fromSquare} -> ${toSquare}`);

    // Show animation from -> to
    setHighlightedSquare(fromSquare);
    setTimeout(() => setHighlightedSquare(toSquare), 500);
    setTimeout(() => setHighlightedSquare(null), 2000);

    speakMove(
      `${suggestion.moveSAN}: move from ${fromSquare} to ${toSquare}. ${suggestion.explanation}`
    );
  };

  const handleSquarePress = (square) => {
    if (gameStatus !== "IN_PROGRESS") return;

    const chess = chessRef.current;

    if (selectedSquare) {
      // Allow unselecting by clicking the same square again
      if (selectedSquare === square) {
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      try {
        const move = chess.move({
          from: selectedSquare,
          to: square,
          promotion: "q",
        });

        if (move) {
          // Construct UCI with promotion if applicable
          const moveUCI = `${move.from}${move.to}${move.promotion || ''}`;

          animateMove(selectedSquare, square);
          setFen(chess.fen());
          setSelectedSquare(null);
          setLegalMoves([]);
          setSuggestions([]);
          setMoveHistory((prev) => [...prev, { san: move.san, player: "you" }]);
          setLastMove({ from: selectedSquare, to: square });
          setLoading(true);

          console.log("Sending move with gameId:", gameId, "moveUCI:", moveUCI);

          socketRef.current?.emit("game:move", {
            gameId: gameId,
            moveUCI: moveUCI,
            playerColor: isPlayerWhite ? "WHITE" : "BLACK",
            playerId: user?.id,
          });

          if (chess.isCheckmate()) {
            setGameStatus("COMPLETED");
            const winner = isPlayerWhite ? "White wins!" : "Black wins!";
            speakMove(winner);
          } else if (chess.isDraw()) {
            setGameStatus("COMPLETED");
            speakMove("Draw!");
          } else {
            speakMove(`You played ${move.san}`);
          }
        } else {
          // Invalid move - try selecting the new square instead
          try {
            const moves = chess.moves({ square, verbose: true });
            if (moves.length > 0) {
              setSelectedSquare(square);
              setLegalMoves(moves.map((m) => m.to));
            }
          } catch (error) {
            console.error("Error getting moves:", error);
          }
        }
      } catch (error) {
        console.error("Invalid move:", error);
      }
    } else {
      try {
        const moves = chess.moves({ square, verbose: true });
        if (moves.length > 0) {
          setSelectedSquare(square);
          setLegalMoves(moves.map((m) => m.to));
        }
      } catch (error) {
        console.error("Error getting moves:", error);
      }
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
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <h1 style={{ margin: 0, fontSize: "1.5rem" }}>♟️ Chess Game</h1>
          <div style={{ display: "flex", gap: "2rem", marginLeft: "2rem" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "0.9rem", opacity: 0.8 }}>You</div>
              <div style={{ fontSize: "1.2rem", fontWeight: "bold" }}>
                {playerRating}
              </div>
            </div>
            <div style={{ fontSize: "1rem", opacity: 0.6 }}>vs</div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "0.9rem", opacity: 0.8 }}>
                {opponentName}
              </div>
              <div style={{ fontSize: "1.2rem", fontWeight: "bold" }}>
                {opponentRating}
              </div>
            </div>
          </div>
        </div>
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
            e.target.style.transform = "translateY(-2px)";
          }}
          onMouseLeave={(e) => {
            e.target.style.background = "rgba(255,255,255,0.2)";
            e.target.style.transform = "translateY(0)";
          }}
        >
          ← Back
        </button>
      </nav>

      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "2rem" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 350px",
            gap: "2rem",
          }}
        >
          {/* Left side - Board */}
          <div
            style={{
              background: "white",
              padding: "1.5rem",
              borderRadius: "12px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <ChessBoard
              fen={fen}
              onSquarePress={handleSquarePress}
              selectedSquare={selectedSquare}
              legalMoves={legalMoves}
              highlightedSquare={highlightedSquare}
            />

            {/* Controls */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "1.5rem",
                paddingTop: "1rem",
                borderTop: "1px solid #eee",
                width: "100%",
                maxWidth: "568px",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  cursor: "pointer",
                  color: "#2c3e50",
                  fontWeight: "500",
                }}
              >
                <input
                  type="checkbox"
                  checked={aiEnabled}
                  onChange={(e) => setAiEnabled(e.target.checked)}
                  style={{ cursor: "pointer", width: "18px", height: "18px" }}
                />
                AI Suggestions
              </label>

              <div
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  color: "#667eea",
                  fontSize: "0.9rem",
                }}
              >
                {gameStatus === "IN_PROGRESS" ? (
                  <>
                    <span>●</span>
                    <span>Game in progress</span>
                  </>
                ) : (
                  <>
                    <span>✓</span>
                    <span>Game finished</span>
                  </>
                )}
              </div>
            </div>

            {loading && (
              <div
                style={{
                  textAlign: "center",
                  color: "#667eea",
                  marginTop: "1rem",
                  fontSize: "0.95rem",
                  animation: "pulse 1.5s infinite",
                  width: "100%",
                  maxWidth: "568px",
                }}
              >
                ⏳ Waiting for opponent's move...
              </div>
            )}
          </div>

          {/* Right side - Info Panel */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
          >
            {/* AI Suggestions */}
            <div
              style={{
                background: "white",
                padding: "1.5rem",
                borderRadius: "12px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                maxHeight: "400px",
                overflowY: "auto",
              }}
            >
              <h3
                style={{
                  margin: "0 0 1rem 0",
                  color: "#2c3e50",
                  fontSize: "1.1rem",
                  borderBottom: "2px solid #667eea",
                  paddingBottom: "0.75rem",
                }}
              >
                🤖 AI Suggestions
              </h3>
              {suggestions.length > 0 ? (
                suggestions.map((s, i) => (
                  <div
                    key={i}
                    style={{
                      background: s.isYourMove ? "#fff3cd" : "#f8f9ff",
                      padding: "1rem",
                      borderLeft: `4px solid ${
                        s.isYourMove ? "#ff9800" : "#667eea"
                      }`,
                      marginBottom: "0.75rem",
                      borderRadius: "6px",
                      cursor: s.isYourMove ? "default" : "pointer",
                      transition: "all 0.3s",
                      border: `1px solid ${
                        s.isYourMove ? "#ffe0b2" : "#e0e7ff"
                      }`,
                    }}
                    onClick={() => showSuggestionAnimation(s)}
                    onMouseEnter={(e) =>
                      !s.isYourMove &&
                      (e.currentTarget.style.background = "#f0f4ff")
                    }
                    onMouseLeave={(e) =>
                      !s.isYourMove &&
                      (e.currentTarget.style.background = "#f8f9ff")
                    }
                  >
                    <div
                      style={{
                        color: s.isYourMove ? "#ff9800" : "#667eea",
                        fontWeight: "bold",
                        marginBottom: "0.5rem",
                        fontSize: "1rem",
                      }}
                    >
                      {s.isYourMove
                        ? "✓ Your move"
                        : `#${s.rank}: ${s.moveSAN}`}
                    </div>

                    {!s.isYourMove && (
                      <div
                        style={{
                          background: "rgba(102, 126, 234, 0.1)",
                          padding: "0.5rem",
                          borderRadius: "4px",
                          marginBottom: "0.5rem",
                          fontSize: "0.9rem",
                          fontWeight: "bold",
                          color: "#667eea",
                        }}
                      >
                        {s.moveUCI.substring(0, 2).toUpperCase()} →{" "}
                        {s.moveUCI.substring(2, 4).toUpperCase()}
                      </div>
                    )}

                    <div
                      style={{
                        color: "#666",
                        fontSize: "0.85rem",
                        lineHeight: "1.4",
                      }}
                    >
                      {s.explanation}
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ color: "#999", margin: 0, fontSize: "0.9rem" }}>
                  💡 Make a move to get feedback
                </p>
              )}
            </div>

            {/* Move History */}
            <div
              style={{
                background: "white",
                padding: "1.5rem",
                borderRadius: "12px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                maxHeight: "300px",
                overflowY: "auto",
              }}
            >
              <h3
                style={{
                  margin: "0 0 1rem 0",
                  color: "#2c3e50",
                  fontSize: "1.1rem",
                  borderBottom: "2px solid #667eea",
                  paddingBottom: "0.75rem",
                }}
              >
                📋 Moves
              </h3>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                {moveHistory.length > 0 ? (
                  moveHistory.map((move, i) => (
                    <span
                      key={i}
                      style={{
                        background:
                          move.player === "you" ? "#e8eef7" : "#f0f9ff",
                        color: move.player === "you" ? "#667eea" : "#3b82f6",
                        padding: "0.4rem 0.8rem",
                        borderRadius: "8px",
                        fontSize: "0.85rem",
                        fontWeight: "500",
                        border: `1px solid ${
                          move.player === "you" ? "#d0d9ff" : "#bfdbfe"
                        }`,
                      }}
                    >
                      {Math.ceil((i + 1) / 2)}. {move.san}
                    </span>
                  ))
                ) : (
                  <p style={{ color: "#999", margin: 0, fontSize: "0.9rem" }}>
                    No moves yet
                  </p>
                )}
              </div>
            </div>

            {/* Game Status */}
            <div
              style={{
                background: gameStatus === "COMPLETED" ? "#c8e6c9" : "#e3f2fd",
                color: gameStatus === "COMPLETED" ? "#2e7d32" : "#1565c0",
                padding: "1.5rem",
                borderRadius: "12px",
                textAlign: "center",
                fontWeight: "bold",
                fontSize: "1rem",
                border: `2px solid ${
                  gameStatus === "COMPLETED" ? "#81c784" : "#90caf9"
                }`,
              }}
            >
              {gameStatus === "COMPLETED"
                ? "✓ Game Finished"
                : "● Game in Progress"}
            </div>
          </div>
        </div>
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
