import { Response } from "express";
import { ApiResponse } from "../types/index.js";

export function sendSuccess<T>(
    res: Response,
    data: T,
    statusCode = 200,
    message?: string
): void {
    const body: ApiResponse<T> = { success: true, data };
    if (message) body.message = message;
    res.status(statusCode).json(body);
}

export function sendPaginated<T>(
    res: Response,
    data: T[],
    total: number,
    page: number,
    limit: number
): void {
    res.status(200).json({
        success: true,
        data,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
}
