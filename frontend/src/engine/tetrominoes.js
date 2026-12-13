// As 7 peças clássicas no estado de rotação 0 (spawn), no padrão SRS.
// 1 = mino ocupado, 0 = vazio. Matrizes quadradas para a rotação funcionar.

export const PIECE_TYPES = Object.freeze(['I', 'O', 'T', 'S', 'Z', 'J', 'L']);

const SPAWN_SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

// Gira uma matriz quadrada 90° no sentido horário.
// Linha r da nova matriz = coluna r da antiga, lida de baixo para cima.
export function rotateClockwise(matrix) {
  const size = matrix.length;
  return matrix.map((_, r) => matrix.map((__, c) => matrix[size - 1 - c][r]));
}

// Pré-calcula os 4 estados de rotação (0, R, 2, L) de cada peça uma única vez.
function buildRotationStates(shape) {
  const states = [shape];
  for (let i = 1; i < 4; i++) states.push(rotateClockwise(states[i - 1]));
  return Object.freeze(states);
}

const ROTATION_STATES = Object.freeze(
  Object.fromEntries(PIECE_TYPES.map((type) => [type, buildRotationStates(SPAWN_SHAPES[type])])),
);

export function getShape(type, rotation) {
  const states = ROTATION_STATES[type];
  if (!states) throw new Error(`Tipo de peça desconhecido: ${type}`);
  return states[((rotation % 4) + 4) % 4];
}

// Converte a matriz da peça em coordenadas absolutas no tabuleiro.
export function getCells(piece) {
  const shape = getShape(piece.type, piece.rotation);
  const cells = [];
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) cells.push({ x: piece.x + c, y: piece.y + r });
    }
  }
  return cells;
}
