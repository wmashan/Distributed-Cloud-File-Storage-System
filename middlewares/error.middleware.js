const errorMiddleware = (err, req, res, next) => {
    // Preserve original status/message because they are non-enumerable on Error
    const error = {
        statusCode: err.statusCode,
        message: err.message,
        ...err,
    };

    console.error(err);
    
    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        error.message = `Resource not found with id of ${err.value}`;
        error.statusCode = 404;
    }
    // Mongoose duplicate key
    else if (err.code === 11000) {
        error.message = 'Duplicate field value entered';
        error.statusCode = 400;
    }
    // Mongoose validation error
    else if (err.name === 'ValidationError') {
        error.message = Object.values(err.errors).map(val => val.message).join(', ');
        error.statusCode = 400;
    }

    res.status(error.statusCode || 500).json({
        success: false,
        error: error.message || 'Server Error'
    });
};

export default errorMiddleware;