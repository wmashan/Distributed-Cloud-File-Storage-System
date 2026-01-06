import BackupJob from "../models/backupJob.model.js";
import { copyToBackup, markBackupStatus } from "./storage.service.js";
import {
  BACKUP_MAX_RETRIES,
  BACKUP_RETRY_INTERVAL_MS,
} from "../configs/env.config.js";

let workerActive = false;
let stopRequested = false;

/**
 * Add a backup job to the queue
 * @param {Object} fileData - { file_id, storage_path }
 */
export const enqueueBackup = async (fileData) => {
  try {
    await BackupJob.create({
      file_id: fileData.file_id,
      src_path: fileData.storage_path,
      status: "PENDING",
    });
    console.log(
      `[Queue-Service] Enqueued backup job for file: ${fileData.file_id}`
    );
  } catch (error) {
    console.error("[Queue-Service] Failed to enqueue job:", error);
    // In a real system, you might want to alert here.
    // The Primary file is safe, so we accept the risk of no backup for this specific failure.
  }
};

/**
 * Process a single job
 * @param {Object} job - The job document
 */
const processJob = async (job) => {
  try {
    // 1. Lock the job
    job.status = "PROCESSING";
    await job.save();

    console.log(
      `[Queue-Worker] Processing job ${job.job_id} (Attempt ${
        job.attempts + 1
      })`
    );

    // 2. Perform the actual backup copy
    await copyToBackup(job.src_path);

    // 3. Update File Metadata (both Primary and Backup DBs)
    await markBackupStatus(job.src_path, "completed");

    // 4. Mark Job as Completed
    job.status = "COMPLETED";
    await job.save();

    console.log(`[Queue-Worker] Job ${job.job_id} COMPLETED`);
  } catch (error) {
    console.error(`[Queue-Worker] Job ${job.job_id} FAILED:`, error.message);

    job.attempts += 1;
    job.last_error = error.message;

    if (job.attempts >= BACKUP_MAX_RETRIES) {
      job.status = "DEAD";
      await markBackupStatus(job.src_path, "failed");
      console.error(
        `[Queue-Worker] Job ${job.job_id} is DEAD after ${job.attempts} attempts`
      );
    } else {
      job.status = "FAILED"; // Will be picked up as PENDING/RETRY later
      // Exponential Backoff: base * 2^attempts
      const backoff = BACKUP_RETRY_INTERVAL_MS * Math.pow(2, job.attempts - 1);
      job.next_retry = new Date(Date.now() + backoff);
      console.log(
        `[Queue-Worker] Scheduling retry for ${job.job_id} in ${backoff}ms`
      );
    }

    await job.save();
  }
};

/**
 * Main Worker Loop
 */
export const startWorker = () => {
  if (workerActive) return;
  workerActive = true;
  console.log("[Queue-Worker] Backup Worker Started");

  const poll = async () => {
    if (stopRequested) return;

    try {
      // Find one pending job that is due for execution
      const job = await BackupJob.findOne({
        status: { $in: ["PENDING", "FAILED"] },
        next_retry: { $lte: new Date() },
      }).sort({ next_retry: 1 }); // Process oldest due first

      if (job) {
        await processJob(job);
        // If we found work, poll immediately for next job
        setImmediate(poll);
      } else {
        // No work, sleep for a bit (e.g., 2 seconds)
        setTimeout(poll, 2000);
      }
    } catch (error) {
      console.error("[Queue-Worker] Polling error:", error);
      setTimeout(poll, 5000); // Backoff on DB error
    }
  };

  poll();
};

export const stopWorker = () => {
  stopRequested = true;
};
