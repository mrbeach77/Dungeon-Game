import { startGame } from "./game/index.js";

// the HTML provides a canvas.webgl element; pass it to the game starter
const canvas =
  document.querySelector(".webgl") || document.createElement("canvas");
startGame(canvas);
