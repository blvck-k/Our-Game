// Puzzle definitions — '#' marks a black/blocked square, any other
// character is the solution letter for that cell.
// Add more puzzles to this array; players can switch between them in-game.

const PUZZLES = [
  {
    title: "Cozy Mini",
    rows: [
      "##G#L##",
      "CARPETS",
      "##A#M##",
      "TOPMOST",
      "##E#N##",
    ],
    clues: {
      across: {
        3: "Floor coverings",
        4: "Highest in position",
      },
      down: {
        1: "Fruit that grows in clusters on a vine",
        2: "Sour yellow citrus fruit",
      },
    },
  },
  {
    title: "Garden Patch",
    rows: [
      "#P#R#",
      "ELFIN",
      "#A#V#",
      "ANGER",
      "#T#R#",
    ],
    clues: {
      across: {
        3: "Small and delicate, like a fairy",
        4: "Strong feeling of displeasure",
      },
      down: {
        1: "Living thing that grows in soil and needs sunlight",
        2: "Large flowing body of water",
      },
    },
  },
  {
    title: "Snack Break",
    rows: [
      "#S#C#",
      "STEAK",
      "#O#N#",
      "ANODE",
      "#E#Y#",
    ],
    clues: {
      across: {
        3: "Grilled slab of beef",
        4: "Electrode where oxidation occurs",
      },
      down: {
        1: "Small piece of rock",
        2: "Sweet treat for a sweet tooth",
      },
    },
  },
];

// ---- Build the crossword model: numbering, words, clue lookups ----
function buildModel(puzzle) {
  const solution = puzzle.rows;
  const rows = solution.length;
  const cols = solution[0].length;

  const isBlack = (r, c) => solution[r][c] === "#";

  const numbers = Array.from({ length: rows }, () => Array(cols).fill(null));
  const cellAcrossNum = Array.from({ length: rows }, () => Array(cols).fill(null));
  const cellDownNum = Array.from({ length: rows }, () => Array(cols).fill(null));
  const acrossWords = {};
  const downWords = {};

  let counter = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (isBlack(r, c)) continue;

      const startsAcross =
        (c === 0 || isBlack(r, c - 1)) && c + 1 < cols && !isBlack(r, c + 1);
      const startsDown =
        (r === 0 || isBlack(r - 1, c)) && r + 1 < rows && !isBlack(r + 1, c);

      if (startsAcross || startsDown) {
        counter++;
        numbers[r][c] = counter;

        if (startsAcross) {
          const cells = [];
          let cc = c;
          while (cc < cols && !isBlack(r, cc)) {
            cells.push([r, cc]);
            cc++;
          }
          acrossWords[counter] = {
            cells,
            answer: cells.map(([rr, cc2]) => solution[rr][cc2]).join(""),
            clue: puzzle.clues.across[counter] || "",
          };
          cells.forEach(([rr, cc2]) => (cellAcrossNum[rr][cc2] = counter));
        }

        if (startsDown) {
          const cells = [];
          let rr = r;
          while (rr < rows && !isBlack(rr, c)) {
            cells.push([rr, c]);
            rr++;
          }
          downWords[counter] = {
            cells,
            answer: cells.map(([rr2, cc2]) => solution[rr2][cc2]).join(""),
            clue: puzzle.clues.down[counter] || "",
          };
          cells.forEach(([rr2, cc2]) => (cellDownNum[rr2][cc2] = counter));
        }
      }
    }
  }

  return {
    rows,
    cols,
    solution,
    isBlack,
    numbers,
    cellAcrossNum,
    cellDownNum,
    acrossWords,
    downWords,
  };
}
