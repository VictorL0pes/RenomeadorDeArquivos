const MAX_WORKERS = 4;

let schedulerPromise = null;

function workerCount() {
  const cores = navigator.hardwareConcurrency || 2;
  return Math.min(Math.max(cores - 1, 1), MAX_WORKERS);
}

async function createScheduler() {
  const scheduler = window.Tesseract.createScheduler();
  const count = workerCount();

  await Promise.all(
    Array.from({ length: count }, async () => {
      const worker = await window.Tesseract.createWorker('por');
      scheduler.addWorker(worker);
    })
  );

  return scheduler;
}

function getScheduler(onFirstInit) {
  if (!schedulerPromise) {
    if (onFirstInit) onFirstInit();
    schedulerPromise = createScheduler();
  }
  return schedulerPromise;
}

export async function recognizeText(image, onFirstInit) {
  const scheduler = await getScheduler(onFirstInit);
  const { data } = await scheduler.addJob('recognize', image);
  return data.text;
}
