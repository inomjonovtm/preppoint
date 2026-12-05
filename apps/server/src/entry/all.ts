import { runMain, startApi, startWorker } from '../boot';

/** Dev: API va worker bitta jarayonda (REDIS_URL=memory bilan ishlaydi). */
runMain([startApi, startWorker]);
