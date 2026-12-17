export const platforms = [
  {
    id: "xbox",
    name: "Xbox Cloud Gaming",
    short: "Xbox Cloud",
    url: "https://www.xbox.com/play",
  },
  {
    id: "nvidia",
    name: "GeForce NOW",
    short: "GeForce NOW",
    url: "https://play.geforcenow.com/",
  },
  { id: "poki", name: "Poki", short: "Poki", url: "https://poki.com/es" },
  {
    id: "crazy",
    name: "CrazyGames",
    short: "CrazyGames",
    url: "https://www.crazygames.com/",
  },
  {
    id: "roblox",
    name: "Roblox",
    short: "Roblox",
    url: "https://www.roblox.com/",
  },
  { id: "html", name: "HTML5", short: "HTML5", url: "/" },
] as const;
export type Platform = (typeof platforms)[number]["id"];
export const platformFor = (id: Platform) =>
  platforms.find((p) => p.id === id)!;
export type Game = {
  id: string;
  name: string;
  platform: Platform;
  genre: string;
  desc: string;
  url: string;
};
const xbox = "https://www.xbox.com/play/games/";
export const games: Game[] = [
  {
    id: "fortnite",
    name: "Fortnite",
    platform: "xbox",
    genre: "Acción",
    desc: "Salta del autobús, reúne a tu escuadrón y compite por la victoria magistral. Juega gratis con una cuenta de Microsoft.",
    url: xbox + "fortnite/BT5P2X999VH2",
  },
  {
    id: "halo",
    name: "Halo Infinite",
    platform: "xbox",
    genre: "Acción",
    desc: "Ponte la armadura del Jefe Maestro y explora los misterios de Zeta Halo.",
    url: xbox + "halo-infinite/9PP5G1F0C2B6",
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk 2077",
    platform: "nvidia",
    genre: "RPG",
    desc: "Recorre las calles de Night City como un mercenario en busca de un implante único.",
    url: "https://play.geforcenow.com/games?game-id=101606111",
  },
  {
    id: "orbit",
    name: "Orbit Rush",
    platform: "html",
    genre: "Carreras",
    desc: "Pilota tu nave por una autopista de neón. Recoge los aros y esquiva las barreras.",
    url: "#orbit",
  },
  {
    id: "forza",
    name: "Forza Horizon 5",
    platform: "xbox",
    genre: "Carreras",
    desc: "Explora los vibrantes paisajes de México al volante de los mejores coches del mundo.",
    url: xbox + "forza-horizon-5/9NNX1VVR3KNQ",
  },
  {
    id: "hollow",
    name: "Hollow Knight",
    platform: "xbox",
    genre: "Aventura",
    desc: "Desciende a las cavernas de Hallownest y descubre los secretos de un reino olvidado.",
    url: xbox + "hollow-knight-voidheart-edition/9MW9469V91LM",
  },
  {
    id: "subway",
    name: "Subway Surfers",
    platform: "poki",
    genre: "Arcade",
    desc: "Esquiva trenes y recoge monedas en una carrera sin fin.",
    url: "https://poki.com/es/g/subway-surfers",
  },
  {
    id: "drift",
    name: "Drift Hunters",
    platform: "crazy",
    genre: "Carreras",
    desc: "Ajusta tu coche y encadena derrapes en diez circuitos.",
    url: "https://www.crazygames.com/game/drift-hunters",
  },
  {
    id: "roblox",
    name: "Brookhaven RP",
    platform: "roblox",
    genre: "Simulación",
    desc: "Elige una casa y crea tu propia historia en Brookhaven.",
    url: "https://www.roblox.com/games/4924922222/Brookhaven-RP",
  },
  {
    id: "neon",
    name: "Neon Breaker",
    platform: "html",
    genre: "Arcade",
    desc: "Domina los rebotes y rompe todos los bloques con teclado, ratón, pantalla táctil o mando.",
    url: "#neon",
  },
  {
    id: "sea",
    name: "Sea of Thieves",
    platform: "xbox",
    genre: "Aventura",
    desc: "Surca los mares, busca tesoros y escribe tu propia leyenda pirata.",
    url: xbox + "sea-of-thieves/9P2N57MC619K",
  },
  {
    id: "ori",
    name: "Ori and the Will of the Wisps",
    platform: "xbox",
    genre: "Aventura",
    desc: "Acompaña a Ori en un viaje por los bosques de Niwen.",
    url: xbox + "ori-and-the-will-of-the-wisps/9N8CD0XZKLP4",
  },
  {
    id: "doom",
    name: "DOOM Eternal",
    platform: "xbox",
    genre: "Acción",
    desc: "Enfréntate a las hordas demoníacas en una campaña de acción frenética.",
    url: xbox + "doom-eternal-standard-edition/9P5S26314HWQ",
  },
  {
    id: "starfield",
    name: "Starfield",
    platform: "xbox",
    genre: "RPG",
    desc: "Únete a Constelación y explora los Sistemas Colonizados.",
    url: xbox + "starfield/9NCJSXWZTP88",
  },
];
export const art = (game: Game) => "/art/" + game.id + ".webp";
