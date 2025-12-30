import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';

interface ChessBoardProps {
  fen: string;
  onSquarePress: (square: string) => void;
  selectedSquares?: string[];
  legalMoveSquares?: string[];
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  onSquarePress,
  selectedSquares = [],
  legalMoveSquares = []
}) => {
  const squares = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  // Account for: container padding (16*2=32) + boardContainer padding (8*2=16) + board border (2*2=4)
  const windowWidth = Dimensions.get('window').width;
  const totalPadding = 32 + 16 + 4; // Total horizontal space used by padding and borders
  const boardSize = windowWidth - totalPadding;
  const squareSize = boardSize / 8;

  const getPieceFromFen = (file: string, rank: number) => {
    const board = fen.split(' ')[0].split('/');
    const row = board[8 - rank];
    let fileIndex = 0;
    for (const char of row) {
      if (/\d/.test(char)) {
        fileIndex += parseInt(char);
      } else {
        if (fileIndex === squares.indexOf(file)) {
          return char;
        }
        fileIndex++;
      }
    }
    return null;
  };

  const getPieceSymbol = (piece: string | null) => {
    const symbols: { [key: string]: string } = {
      'p': '♟', 'P': '♙',
      'n': '♞', 'N': '♘',
      'b': '♝', 'B': '♗',
      'r': '♜', 'R': '♖',
      'q': '♛', 'Q': '♕',
      'k': '♚', 'K': '♔'
    };
    return piece ? symbols[piece] : '';
  };

  return (
    <View style={[styles.board, { width: boardSize, height: boardSize }]}>
      {Array.from({ length: 64 }).map((_, index) => {
        const rank = 8 - Math.floor(index / 8);
        const file = squares[index % 8];
        const square = `${file}${rank}`;
        const isLight = (index + Math.floor(index / 8)) % 2 === 0;
        const piece = getPieceFromFen(file, rank);
        const isSelected = selectedSquares.includes(square);
        const isLegalMove = legalMoveSquares.includes(square);

        return (
          <TouchableOpacity
            key={square}
            onPress={() => onSquarePress(square)}
            style={[
              styles.square,
              {
                width: squareSize,
                height: squareSize,
                backgroundColor: isSelected
                  ? '#4CAF50'
                  : isLegalMove
                  ? '#81C784'
                  : isLight
                  ? '#F0D9B5'
                  : '#B58863'
              }
            ]}
          >
            <Text style={styles.piece}>{getPieceSymbol(piece)}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 2,
    borderColor: '#333',
    alignSelf: 'center'
  },
  square: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#999'
  },
  piece: {
    fontSize: 32,
    textAlign: 'center'
  }
});