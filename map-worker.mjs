import { estimate } from "./tactics.mjs";

// These functions only see copies. Forecast seeds cannot mutate the live world,
// consume campaign randomness or issue player orders.
self.onmessage = ({ data }) => {
  if (data.enemies) {
    self.postMessage(data.enemies.map((enemy) => estimate(data.team, enemy)));
  }
};
