import AccessLog from "../models/accessLog.model.js";

/**
 * Get access logs (Admin only)
 */
export const getAccessLogs = async (req, res, next) => {
  try {
    const { file_id, days = 7, limit = 100 } = req.query;

    const query = {};
    if (file_id) {
      query.file_id = file_id;
    }

    // Filter by date range
    const daysAgo = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    query.timestamp = { $gte: daysAgo };

    const logs = await AccessLog.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      count: logs.length,
      filters: {
        days: parseInt(days),
        file_id: file_id || "all",
      },
      logs,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get access statistics (Admin only)
 */
export const getAccessStats = async (req, res, next) => {
  try {
    const { file_id, days = 7 } = req.query;

    const query = {};
    if (file_id) {
      query.file_id = file_id;
    }

    const daysAgo = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    query.timestamp = { $gte: daysAgo };

    const stats = await AccessLog.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$file_id",
          total_accesses: { $sum: 1 },
          unique_users: { $addToSet: "$accessed_by_uid" },
          access_types: { $push: "$access_type" },
        },
      },
      {
        $project: {
          _id: 1,
          total_accesses: 1,
          unique_users_count: { $size: "$unique_users" },
          access_types: 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      filters: {
        days: parseInt(days),
        file_id: file_id || "all",
      },
      stats,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete access logs (Admin only)
 */
export const deleteAccessLogs = async (req, res, next) => {
  try {
    const { file_id, days = 90 } = req.query;

    const query = {};
    if (file_id) {
      query.file_id = file_id;
    }

    const daysAgo = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    query.timestamp = { $lt: daysAgo };

    const result = await AccessLog.deleteMany(query);

    res.status(200).json({
      success: true,
      message: `Deleted ${result.deletedCount} access logs`,
      deleted_count: result.deletedCount,
    });
  } catch (error) {
    next(error);
  }
};
