// chess-frontend/app/screens/LeaderboardScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, ScrollView } from 'react-native';
import { Text, Card, Button, Searchbar, ActivityIndicator, Chip } from 'react-native-paper';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import axios from 'axios';

interface Player {
  id: string;
  username: string;
  rating: number;
  level: string;
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
}

interface ProgressData {
  gameNumber: number;
  suggestionsPerGame: number;
  adoptionRate: number;
  wins: number;
}

const LeaderboardScreen: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState<'leaderboard' | 'progress'>('leaderboard');
  const [progressData, setProgressData] = useState<ProgressData[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  useEffect(() => {
    loadLeaderboard();
    loadCurrentUser();
  }, []);

  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/users/leaderboard?limit=50&offset=0');
      setPlayers(response.data);
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentUser = async () => {
    try {
      const response = await axios.get('/api/auth/me');
      setCurrentUserId(response.data.id);
      loadProgressData(response.data.id);
    } catch (error) {
      console.error('Failed to load current user:', error);
    }
  };

  const loadProgressData = async (userId: string) => {
    try {
      const response = await axios.get(`/api/users/${userId}/progress-graph`);
      setProgressData(response.data);
    } catch (error) {
      console.error('Failed to load progress data:', error);
    }
  };

  const filteredPlayers = players.filter(p =>
    p.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleChallenge = async (playerId: string) => {
    try {
      await axios.post('/api/challenges', {
        challengedId: playerId,
        colorAssignment: 'RANDOM'
      });
      alert('Challenge sent!');
    } catch (error) {
      alert('Failed to send challenge');
    }
  };

  const renderPlayerRow = ({ item, index }: { item: Player; index: number }) => {
    const isCurrentUser = item.id === currentUserId;

    return (
      <Card style={[styles.playerCard, isCurrentUser && styles.currentUserCard]}>
        <Card.Content>
          <View style={styles.playerRow}>
            <View style={styles.playerInfo}>
              <Text variant="titleSmall" style={styles.rank}>
                #{index + 1}
              </Text>
              <View style={styles.playerDetails}>
                <Text variant="bodyLarge" style={styles.playerName}>
                  {item.username}
                </Text>
                <View style={styles.levelChip}>
                  <Chip>{item.level}</Chip>
                </View>
              </View>
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.stat}>
                <Text variant="labelSmall">Rating</Text>
                <Text variant="titleSmall" style={styles.rating}>
                  {Math.round(item.rating)}
                </Text>
              </View>

              <View style={styles.stat}>
                <Text variant="labelSmall">W/L/D</Text>
                <Text variant="bodySmall">
                  {item.wins}/{item.losses}/{item.draws}
                </Text>
              </View>

              <View style={styles.stat}>
                <Text variant="labelSmall">Win%</Text>
                <Text variant="bodySmall">
                  {item.totalGames > 0
                    ? ((item.wins / item.totalGames) * 100).toFixed(0)
                    : 0}
                  %
                </Text>
              </View>
            </View>

            {!isCurrentUser && (
              <Button
                mode="outlined"
                size="small"
                onPress={() => handleChallenge(item.id)}
                style={styles.challengeBtn}
              >
                Challenge
              </Button>
            )}
          </View>
        </Card.Content>
      </Card>
    );
  };

  const chartData = {
    labels: progressData.slice(0, 10).map(d => `G${d.gameNumber}`),
    datasets: [
      {
        data: progressData.slice(0, 10).map(d => d.adoptionRate * 100),
        color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`
      }
    ]
  };

  return (
    <ScrollView style={styles.container}>
      {/* Tab Selection */}
      <View style={styles.tabContainer}>
        <Button
          mode={selectedTab === 'leaderboard' ? 'contained' : 'outlined'}
          onPress={() => setSelectedTab('leaderboard')}
          style={styles.tab}
        >
          Leaderboard
        </Button>
        <Button
          mode={selectedTab === 'progress' ? 'contained' : 'outlined'}
          onPress={() => setSelectedTab('progress')}
          style={styles.tab}
        >
          My Progress
        </Button>
      </View>

      {selectedTab === 'leaderboard' ? (
        <>
          {/* Search Bar */}
          <Searchbar
            placeholder="Search players..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
          />

          {/* Leaderboard List */}
          {loading ? (
            <ActivityIndicator size="large" style={styles.loader} />
          ) : (
            <FlatList
              data={filteredPlayers}
              renderItem={renderPlayerRow}
              keyExtractor={item => item.id}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          )}
        </>
      ) : (
        <>
          {/* Progress Graph */}
          <Card style={styles.progressCard}>
            <Card.Title title="Adoption Rate Over Time" />
            <Card.Content>
              {progressData.length > 0 ? (
                <LineChart
                  data={chartData}
                  width={Dimensions.get('window').width - 40}
                  height={220}
                  yAxisLabel=""
                  yAxisSuffix="%"
                  chartConfig={{
                    backgroundColor: '#ffffff',
                    backgroundGradientFrom: '#ffffff',
                    backgroundGradientTo: '#ffffff',
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                    style: { borderRadius: 16 }
                  }}
                  bezier
                />
              ) : (
                <Text>No progress data yet. Play some games!</Text>
              )}
            </Card.Content>
          </Card>

          {/* Stats Summary */}
          <Card style={styles.statsCard}>
            <Card.Title title="Your Statistics" />
            <Card.Content style={styles.statsSummary}>
              <View style={styles.statBox}>
                <Text variant="labelSmall">Games Played</Text>
                <Text variant="headlineSmall">
                  {progressData.length}
                </Text>
              </View>

              <View style={styles.statBox}>
                <Text variant="labelSmall">Avg Suggestions/Game</Text>
                <Text variant="headlineSmall">
                  {progressData.length > 0
                    ? (progressData.reduce((sum, d) => sum + d.suggestionsPerGame, 0) / progressData.length).toFixed(1)
                    : 0}
                </Text>
              </View>

              <View style={styles.statBox}>
                <Text variant="labelSmall">Avg Adoption Rate</Text>
                <Text variant="headlineSmall">
                  {progressData.length > 0
                    ? (progressData.reduce((sum, d) => sum + d.adoptionRate, 0) / progressData.length * 100).toFixed(0)
                    : 0}
                  %
                </Text>
              </View>
            </Card.Content>
          </Card>

          {/* Trend Analysis */}
          {progressData.length >= 2 && (
            <Card style={styles.trendCard}>
              <Card.Title title="Your Improvement" />
              <Card.Content>
                {progressData[0].suggestionsPerGame > progressData[progressData.length - 1].suggestionsPerGame ? (
                  <>
                    <Text style={styles.positiveText}>
                      ✓ You're improving! Fewer suggestions needed per game.
                    </Text>
                    <Text variant="bodySmall">
                      From {progressData[0].suggestionsPerGame.toFixed(1)} suggestions per game
                      to {progressData[progressData.length - 1].suggestionsPerGame.toFixed(1)}
                    </Text>
                  </>
                ) : (
                  <Text>Keep playing to see your improvement trend!</Text>
                )}
              </Card.Content>
            </Card>
          )}
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 12
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8
  },
  tab: {
    flex: 1
  },
  searchBar: {
    marginBottom: 16
  },
  playerCard: {
    marginBottom: 8
  },
  currentUserCard: {
    backgroundColor: '#e3f2fd'
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  playerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  rank: {
    fontWeight: 'bold',
    minWidth: 40,
    fontSize: 18
  },
  playerDetails: {
    marginLeft: 12,
    flex: 1
  },
  playerName: {
    fontWeight: '600'
  },
  levelChip: {
    marginTop: 4
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center'
  },
  stat: {
    alignItems: 'center',
    minWidth: 50
  },
  rating: {
    color: '#f57c00',
    fontWeight: 'bold'
  },
  challengeBtn: {
    marginLeft: 8
  },
  separator: {
    height: 4
  },
  loader: {
    marginTop: 40
  },
  progressCard: {
    marginBottom: 16
  },
  statsCard: {
    marginBottom: 16
  },
  statsSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around'
  },
  statBox: {
    alignItems: 'center'
  },
  trendCard: {
    marginBottom: 16,
    backgroundColor: '#f1f8e9'
  },
  positiveText: {
    color: '#2e7d32',
    fontWeight: '600',
    marginBottom: 8
  }
});

export default LeaderboardScreen;
