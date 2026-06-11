// Puzzle definitions — '#' marks a black/blocked square, any other
// character is the solution letter for that cell.
// Add more puzzles to this array; players can switch between them in-game.

// Helpers for the "Sunday Special" grid: six independent crosses
// (1 across + 1 down each, sharing their middle letter), arranged
// in a 2x3 layout separated by black squares.
const cross5 = (a, b, c) => `##${a}#####${b}#####${c}##`;
const band5 = (a, b, c) => `${a}#${b}#${c}`;
const blackRow17 = "#".repeat(17);

const PUZZLES = [
  {
    title: "Crossword 1",
    rows: [
      "BACKS#PRONG",
      "A#E#L#O#A#A",
      "NUN#INSURER",
      "E#T#V#T###I",
      "#FREE##APES",
      "Q#A#ROE#L#H",
      "UGLY##LEAF#",
      "E###O#I#S#A",
      "ENDEMIC#TAG",
      "N#I#E#I#E#E",
      "STERN#TERMS",
    ],
    clues: {
      across: {
        1: "Defending players (5)",
        4: "Tine of a fork (5)",
        7: "Charge of an abbess (3)",
        8: "Underwriter (7)",
        9: "Gratis (4)",
        10: "Animals very like humans (4)",
        13: "Species of deer (3)",
        15: "Unpleasant-looking (4)",
        16: "Page of a book (4)",
        19: "Prevalent in a district (7)",
        21: "Tie-on label (3)",
        22: "Strict (5)",
        23: "Rules of a contract (5)",
      },
      down: {
        1: "Annoyance (4)",
        2: "Inner (7)",
        3: "Thin fragment (6)",
        4: "Military base (4)",
        5: "Boat's paddle (3)",
        6: "Too bright, gaudy (6)",
        11: "Sticky wound-dressing (7)",
        12: "District of New York (6)",
        14: "Draw out (6)",
        17: "Sign of things to come (4)",
        18: "Matures (4)",
        20: "Come to an end (3)",
      },
    },
  },
  {
    title: "Sunday Special",
    rows: [
      cross5("P", "T", "A"),
      cross5("A", "O", "R"),
      band5("APPLE", "HOUSE", "LEMON"),
      cross5("E", "C", "O"),
      cross5("R", "H", "R"),
      blackRow17,
      cross5("B", "P", "C"),
      cross5("E", "E", "L"),
      band5("TRAIN", "CHAIR", "STONE"),
      cross5("C", "C", "U"),
      cross5("H", "E", "D"),
    ],
    clues: {
      across: {
        4: "Crisp fruit that keeps the doctor away",
        5: "Place where you live",
        6: "Sour yellow citrus fruit",
        10: "Vehicle that runs on rails",
        11: "Furniture you sit on",
        12: "Small piece of rock",
      },
      down: {
        1: "Document made from pulp",
        2: "Sense used with your fingertips",
        3: "Protective metal covering for a knight",
        7: "Sandy shore by the sea",
        8: "Calm; absence of war",
        9: "Fluffy white shape in the sky",
      },
    },
  },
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
