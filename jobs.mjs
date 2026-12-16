// One running request and at most one replacement per kind. A slow job
// can neither build an unbounded queue nor block the other worker.
function channel(url, name) {
  let worker, active, timer, disabled = typeof Worker === "undefined";
  const waiting = new Map();
  function fail() {
    disabled = true;
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    active?.resolve(null);
    active = null;
    for (const task of waiting.values()) task.resolve(null);
    waiting.clear();
  }
  function start() {
    if (disabled || active || !waiting.size) return;
    active = waiting.values().next().value;
    waiting.delete(active.kind);
    try {
      if (!worker) {
        worker = new Worker(url, { type: "module", name });
        worker.onerror = e => { e.preventDefault(); fail(); };
        worker.onmessageerror = fail;
        worker.onmessage = ({data}) => {
          clearTimeout(timer);
          active.resolve(data);
          active = null;
          start();
        };
      }
      const { message, transfer = [] } = active.prepare();
      worker.postMessage(message, transfer);
      timer = setTimeout(fail, 12000);
    } catch { fail(); }
  }
  return {
    get available() { return !disabled; },
    run(kind, prepare) {
      if (disabled) return Promise.resolve(null);
      return new Promise(resolve => {
        // undefined marks a request superseded before it was sent.
        waiting.get(kind)?.resolve(undefined);
        waiting.set(kind, { kind, prepare, resolve });
        start();
      });
    },
  };
}

export const landJobs = channel(new URL("./land-worker.mjs", import.meta.url), "Wayfarers landscape");
export const mapJobs = channel(new URL("./map-worker.mjs", import.meta.url), "Wayfarers guidance");
