// Dados do jogo — monstros 100% originais (nomes e designs próprios).
// Inspiração de clima: bichinhos de sombra e bonecos vazios de mundos de fantasia sombria.
// Nenhum personagem, nome ou arte de franquias existentes é usado aqui.

export const LINES = [
  {
    id: "brumim",
    kind: "imp",
    colors: { body: "#2b2350", belly: "#4a3d8f", accent: "#f5c451", eye: "#ffd75e" },
    stages: [
      { name: "Brumim", title: "Filhote de Bruma", desc: "Um impzinho de sombra que coleciona botões brilhantes e tem medo do escuro — ironia que ele nega." },
      { name: "Vesperro", title: "Cão do Crepúsculo", desc: "Cresceu, ganhou presas e um faro para tesouros escondidos em masmorras." },
      { name: "Noctivane", title: "Guardião da Meia-Noite", desc: "Asas de véu e olhos de lanterna. Dizem que ele guia viajantes perdidos — por um preço em petiscos." },
    ],
    base: { hp: 42, atk: 9, def: 6, spd: 10 },
    skill: "Mordida Crepuscular",
  },
  {
    id: "cinzarel",
    kind: "fox",
    colors: { body: "#e8e2d4", belly: "#ffffff", accent: "#3a3550", eye: "#2b2350" },
    stages: [
      { name: "Cinzarel", title: "Raposa de Cinza", desc: "Um boneco-raposa costurado com linha prateada. O zíper da barriga guarda segredos (e lanches)." },
      { name: "Fumbra", title: "Raposa do Véu", desc: "A costura virou padrão de lua. Move-se sem fazer som, exceto quando espirra poeira de estrela." },
      { name: "Eclipsia", title: "Raposa do Eclipse", desc: "Nove caudas de fumaça fina. Quando ela passa, as sombras dos outros apontam para o lado errado." },
    ],
    base: { hp: 38, atk: 11, def: 5, spd: 13 },
    skill: "Garra de Costura",
  },
  {
    id: "vazino",
    kind: "doll",
    colors: { body: "#cfc8e8", belly: "#efeafc", accent: "#8b6ff0", eye: "#17142c" },
    stages: [
      { name: "Vazino", title: "Boneco Oco", desc: "Um boneco pálido e oco que ecoa a última palavra de cada frase. Frase. Viu?" },
      { name: "Ecoante", title: "Eco Andante", desc: "O oco virou câmara de eco: ele devolve sons mais fortes do que recebeu." },
      { name: "Requiem", title: "Coro do Vazio", desc: "Um maestro sem orquestra, regendo silêncios. A música dele só monstros conseguem ouvir." },
    ],
    base: { hp: 48, atk: 8, def: 9, spd: 7 },
    skill: "Eco Profundo",
  },
];

export const ENEMIES = [
  { id: "sombriza", name: "Sombriza", kind: "blob", colors: { body: "#1c1836", belly: "#2e2760", accent: "#8b6ff0", eye: "#ffd75e" }, hp: 26, atk: 6, def: 3, spd: 6, xp: 14, coins: [6, 14] },
  { id: "olhudo", name: "Vigília de Lume", kind: "eye", colors: { body: "#241d45", belly: "#3a2f73", accent: "#3fd0c9", eye: "#3fd0c9" }, hp: 22, atk: 8, def: 2, spd: 9, xp: 16, coins: [8, 16] },
  { id: "costurinha", name: "Costurinha", kind: "doll", colors: { body: "#b9b0d9", belly: "#e6e0fa", accent: "#ff7a9c", eye: "#17142c" }, hp: 30, atk: 7, def: 5, spd: 5, xp: 18, coins: [10, 20] },
  { id: "gargulino", name: "Gargulino", kind: "imp", colors: { body: "#33265e", belly: "#4a357f", accent: "#5fd68a", eye: "#5fd68a" }, hp: 36, atk: 9, def: 6, spd: 7, xp: 24, coins: [14, 26] },
  { id: "raposombra", name: "Raposombra", kind: "fox", colors: { body: "#17142c", belly: "#2b2350", accent: "#f5c451", eye: "#ffd75e" }, hp: 34, atk: 11, def: 4, spd: 12, xp: 28, coins: [16, 30] },
];

export const ITEMS = {
  fruta:   { icon: "🍎", name: "Fruta da Penumbra", price: 15, desc: "Mata a fome (+45) e deixa feliz (+8).", use: "food" },
  bolo:    { icon: "🍰", name: "Bolo Estelar", price: 40, desc: "Fome cheia, felicidade +25. O favorito de todos.", use: "food" },
  pocao:   { icon: "🧪", name: "Poção de Lume", price: 30, desc: "Restaura 40 de vida, no lar ou na batalha.", use: "heal" },
  elixir:  { icon: "⚡", name: "Elixir de Vigor", price: 35, desc: "Energia cheia na hora.", use: "energy" },
  novelo:  { icon: "🧶", name: "Novelo Infinito", price: 50, desc: "Brinquedo permanente: brincar rende mais felicidade e vínculo.", use: "toy" },
  amuleto: { icon: "🧿", name: "Amuleto do Explorador", price: 120, desc: "Permanente: +25% de moedas nas masmorras.", use: "charm" },
  // Item-chave único da vitória sobre o Vigia do Santuário. Nome,
  // aparência e uso definitivos serão definidos pelo diretor; não é
  // vendável nem consumível e nunca aparece na loja.
  gema_santuario: { icon: "◆", name: "Gema especial do Santuário", price: 0, desc: "Item-chave único obtido ao derrotar o Vigia do Santuário. Nome, aparência e uso serão definidos depois.", use: "key", keyItem: true },
};

export const PREMIUM = [
  { icon: "🎩", iconKey: "icon_premium_hat", name: "Chapéu do Eclipse", desc: "Visual cosmético para o seu monstro. (Vitrine — sem venda neste protótipo.)" },
  { icon: "🏰", iconKey: "icon_premium_home", name: "Lar de Cristal", desc: "Tema premium para a tela do lar. (Vitrine — sem venda neste protótipo.)" },
  { icon: "🎟️", iconKey: "icon_premium_ticket", name: "Passe da Temporada", desc: "Missões e recompensas cosméticas futuras. (Vitrine — sem venda neste protótipo.)" },
];

export const EVOLVE_LEVELS = [5, 10]; // nível para virar estágio 2 e 3
export const SAVE_KEY = "umbra-pals-test-save-v1";
export const SLEEP_DURATION_MS = 10 * 60 * 1000; // sono do Descansar: 10 minutos reais
export const MAX_ELAPSED_MS = 12 * 60 * 60 * 1000; // teto do tempo com o jogo fechado
export const OFFLINE_RATE = 0; // 0 = necessidades congelam com o jogo fechado (sono ainda completa)
