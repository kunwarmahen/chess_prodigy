import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Text, Button, Card, ActivityIndicator, Switch } from 'react-native-paper';
import { Chess, Move } from 'chess.js';
import io, { Socket } from 'socket.io-client';
import { ChessBoard } from '../components/ChessBoard';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';

interface GameScreenProps {
  gameId: string;
  userId: string;
  playerColor: 'WHITE' | 'BLACK';
  opponentName: string;
}

interface Suggestion {
  rank: number;
  moveSAN: string;
  moveUCI: string;
  evaluation: number;
  explanation: string;
}

export default function GameScreen(): React.ReactElement {
  const [chess] = useState(new Chess());
  const [fen, setFen] = useState(chess.fen());
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [gameStatus, setGameStatus] = useState<'IN_PROGRESS' | 'COMPLETED'>('IN_PROGRESS');
  const [moveHistory, setMoveHistory] = useState<Array<{ san: string; time: Date }>>([]);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    socketRef.current = io(process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000', {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    socketRef.current.on('game:move', (data: {
      moveUCI: string;
      moveSAN: string;
      fen: string;
    }) => {
      handleOpponentMove(data);
    });

    socketRef.current.on('game:suggestions', (data: {
      moveId: string;
      suggestions: Suggestion[];
    }) => {
      if (aiEnabled) {
        setSuggestions(data.suggestions);
        playNotificationSound();
      }
    });

    socketRef.current.on('game:ended', (data: {
      result: string;
      whiteRating: number;
      blackRating: number;
    }) => {
      setGameStatus('COMPLETED');
      handleGameEnd(data);
    });

    socketRef.current.on('error', (data: { message: string }) => {
      console.error('Socket error:', data.message);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [aiEnabled]);

  const handleSquarePress = (square: string) => {
    if (selectedSquare) {
      // Allow unselecting by clicking the same square again
      if (selectedSquare === square) {
        setSelectedSquare(null);
        setLegalMoves([]);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        return;
      }

      // Try to make a move
      const move = chess.move({
        from: selectedSquare,
        to: square,
        promotion: 'q'
      });

      if (move) {
        // Valid move was made
        setFen(chess.fen());
        setSelectedSquare(null);
        setLegalMoves([]);
        setSuggestions([]);
        setMoveHistory([...moveHistory, { san: move.san, time: new Date() }]);

        setLoading(true);
        socketRef.current?.emit('game:move', {
          gameId: 'test-game',
          moveUCI: move.uci,
          playerColor: 'WHITE'
        });

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } else {
        // Invalid move, try to select the clicked square instead (if it has a piece)
        const piece = chess.get(square as any);
        if (piece) {
          const moves = chess.moves({ square: square as any, verbose: true });
          if (moves.length > 0) {
            setSelectedSquare(square);
            setLegalMoves(moves);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        }
      }
    } else {
      // No piece selected yet, try to select this square
      const piece = chess.get(square as any);
      if (piece) {
        const moves = chess.moves({ square: square as any, verbose: true });
        if (moves.length > 0) {
          setSelectedSquare(square);
          setLegalMoves(moves);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      }
    }
  };

  const handleOpponentMove = (data: {
    moveUCI: string;
    moveSAN: string;
    fen: string;
  }) => {
    setFen(data.fen);
    setLoading(false);
    setMoveHistory([...moveHistory, { san: data.moveSAN, time: new Date() }]);

    if (aiEnabled) {
      Speech.speak(`Opponent played ${data.moveSAN}`, {
        language: 'en'
      });
    }
  };

  const handleGameEnd = (data: { result: string; whiteRating: number; blackRating: number }) => {
    const result = data.result;
    let message = '';

    if (result === 'WHITE_WIN') {
      message = 'You won!';
    } else if (result === 'BLACK_WIN') {
      message = 'You lost!';
    } else {
      message = 'Draw!';
    }

    Speech.speak(message);
  };

  const playNotificationSound = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const isPlayerTurn = () => {
    const turn = chess.turn();
    return true; // Simplified for now
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall">
          You vs Opponent
        </Text>
        <Text variant="bodySmall">
          {isPlayerTurn() ? 'Your turn' : "Opponent's turn"}
        </Text>
      </View>

      <Card style={styles.settingsCard}>
        <Card.Content style={styles.switchContainer}>
          <Text>AI Suggestions</Text>
          <Switch
            value={aiEnabled}
            onValueChange={setAiEnabled}
          />
        </Card.Content>
      </Card>

      <View style={styles.boardContainer}>
        <ChessBoard
          fen={fen}
          onSquarePress={handleSquarePress}
          selectedSquares={selectedSquare ? [selectedSquare] : []}
          legalMoveSquares={legalMoves.map(m => m.to)}
        />
      </View>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <Text>Waiting for opponent...</Text>
        </View>
      )}

      {suggestions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          <Text variant="titleMedium" style={styles.suggestionsTitle}>
            Better Moves Available
          </Text>
          {suggestions.map((suggestion, index) => (
            <Card key={index} style={styles.suggestionCard}>
              <Card.Content>
                <View style={styles.suggestionHeader}>
                  <Text variant="bodyLarge" style={styles.boldText}>
                    #{suggestion.rank}: {suggestion.moveSAN}
                  </Text>
                  <Text variant="bodySmall">
                    +{(suggestion.evaluation / 100).toFixed(1)}
                  </Text>
                </View>
                <Text variant="bodySmall" style={styles.explanation}>
                  {suggestion.explanation}
                </Text>
                <Button
                  mode="text"
                  onPress={() => playNotificationSound()}
                  icon="play-circle"
                >
                  Play Animation & Explain
                </Button>
              </Card.Content>
            </Card>
          ))}
        </View>
      )}

      <Card style={styles.historyCard}>
        <Card.Content>
          <Text variant="titleSmall">Move History</Text>
          <ScrollView horizontal style={styles.moveHistoryScroll}>
            {moveHistory.map((move, index) => (
              <View key={index} style={styles.moveTag}>
                <Text>{Math.floor(index / 2) + 1}. {move.san}</Text>
              </View>
            ))}
          </ScrollView>
        </Card.Content>
      </Card>

      {gameStatus === 'COMPLETED' && (
        <Card style={styles.statusCard}>
          <Card.Content>
            <Text variant="titleMedium">Game Finished</Text>
            <Button mode="contained" style={styles.marginTop}>
              View Replay
            </Button>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16
  },
  header: {
    marginBottom: 16
  },
  settingsCard: {
    marginBottom: 16
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  boardContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    backgroundColor: '#fff',
    padding: 8,
    borderRadius: 8,
    alignSelf: 'stretch'
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20
  },
  suggestionsContainer: {
    marginVertical: 16
  },
  suggestionsTitle: {
    marginBottom: 12,
    fontWeight: 'bold'
  },
  suggestionCard: {
    marginBottom: 8
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  boldText: {
    fontWeight: 'bold'
  },
  explanation: {
    marginVertical: 8,
    lineHeight: 20
  },
  historyCard: {
    marginVertical: 16
  },
  moveHistoryScroll: {
    marginTop: 8
  },
  moveTag: {
    backgroundColor: '#e0e0e0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderRadius: 16,
    marginTop: 8
  },
  statusCard: {
    marginVertical: 16,
    backgroundColor: '#c8e6c9'
  },
  marginTop: {
    marginTop: 12
  }
});