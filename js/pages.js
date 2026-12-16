import { mountSnow } from "./snow.js";
const canvas = document.getElementById("snow");
const button = document.getElementById("snow-toggle");
if (canvas && button) {
  const snow = mountSnow(canvas);
  const paint = () => {
    button.textContent = `Snow · ${snow.getLevel()}`;
    button.setAttribute("aria-label", `Snowfall level: ${snow.getLevel()}. Change level`);
    button.classList.toggle("on", snow.getLevel() !== "off");
  };
  window.addEventListener("snowchange", paint);
  button.addEventListener("click", snow.cycle);
  paint();
}
