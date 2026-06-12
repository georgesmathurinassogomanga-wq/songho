const RULES = {
  players: ["north", "south"],
  pitsPerPlayer: 7,
  initialSeedsPerPit: 5,
  totalSeeds: 70,
  victoryScore: 40,
  lowBoardLimit: 10,
  captureValues: [2, 3, 4],
  maxNormalSowSeeds: 13
};

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = { RULES };
}
