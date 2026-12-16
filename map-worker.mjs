import { estimate } from "./tactics.mjs";
import { advice } from "./journey.mjs";
import { setLang } from "./ui.mjs";

// These functions only see copies. Forecast seeds and route searches cannot
// mutate the live world, consume campaign randomness or issue player orders.
self.onmessage = ({data}) => {
  if (data.levels) {
    self.postMessage(data.levels.map(level => estimate(data.team, { level })));
  } else {
    setLang(data.language);
    self.postMessage(advice(data.world));
  }
};
