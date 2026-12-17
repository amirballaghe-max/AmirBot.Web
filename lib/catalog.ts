import mini from "./mini.json";
export type Game = {
  id: string;
  name: string;
  genre: string;
  desc: string;
  sprite?: number;
};
export const games: Game[] = [
  {
    id: "skyline",
    name: "Skyline Sprint",
    genre: "Carreras",
    desc: "Surca los tejados en una aerotabla, salta barreras y recoge monedas a toda velocidad.",
  },
  {
    id: "snake",
    name: "Serpiente",
    genre: "Clásicos",
    desc: "Come las manzanas sin tocar los bordes ni tu propia cola. Usa las flechas o los controles de pantalla.",
  },
  {
    id: "orbit",
    name: "Orbit Rush",
    genre: "Carreras",
    desc: "Pilota tu nave por una autopista de neón. Recoge los aros y esquiva las barreras.",
  },
  {
    id: "mines",
    name: "Buscaminas",
    genre: "Clásicos",
    desc: "Descubre las casillas seguras. Las cifras indican cuántas minas hay alrededor. Usa la bandera para señalar las minas.",
  },
  {
    id: "chess",
    name: "Ajedrez",
    genre: "Clásicos",
    desc: "Dos jugadores en el mismo dispositivo. Toca una pieza para ver cómo moverla.",
  },
  {
    id: "neon",
    name: "Neon Breaker",
    genre: "Arcade",
    desc: "Rompe todos los bloques y domina los rebotes antes de perder tus tres vidas.",
  },
  {
    id: "sudoku",
    name: "Sudoku",
    genre: "Clásicos",
    desc: "Completa las filas, columnas y bloques con cifras del 1 al 9 sin repetirlas.",
  },
  ...mini.map((game, sprite) => ({ ...game, sprite })),
];
export const genres = [
  "Todos",
  "Clásicos",
  "Acción",
  "Carreras",
  "Puzles",
  "Plataformas",
  "Arcade",
];
export const art = (game: Game) =>
  "/art/" + (game.sprite === undefined ? game.id : "retro") + ".webp";
