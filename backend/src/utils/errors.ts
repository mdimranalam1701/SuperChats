import { Response, NextFunction } from "express";
import { ApiResponse } from "../types/index.js";

export class AppError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

export class NotFoundError extends AppError {
    constructor(resource = "Resource") {
        super(`${resource} not found`, 404);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = "Authentication required") {
        super(message, 401);
    }
}

export class ForbiddenError extends AppError {
    constructor(message = "Access denied") {
        super(message, 403);
    }
}

export class ConflictError extends AppError {
    constructor(message = "Resource already exists") {
        super(message, 409);
    }
}

export class ValidationError extends AppError {
    public readonly errors: Record<string, string>;

    constructor(errors: Record<string, string>) {
        super("Validation failed", 400);
        this.errors = errors;
    }
}

export function errorHandler(
    err: Error,
    _req: unknown,
    res: Response<ApiResponse>,
    _next: NextFunction
): void {
    if (err instanceof AppError) {
        const body: ApiResponse = {
            success: false,
            error: err.message,
        };
        if (err instanceof ValidationError) {
            body.data = err.errors;
        }
        res.status(err.statusCode).json(body);
        return;
    }

    // Unexpected errors — log and return 500
    console.error("[UNEXPECTED ERROR]", err);
    res.status(500).json({
        success: false,
        error:
            process.env.NODE_ENV === "production"
                ? "Internal server error"
                : err.message,
    });
}
