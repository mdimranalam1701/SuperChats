import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";
import { ValidationError } from "../utils/errors.js";

interface ValidationSchemas {
    body?: ZodSchema;
    query?: ZodSchema;
    params?: ZodSchema;
}

/**
 * Generic Zod validation middleware.
 * Validates req.body, req.query, and/or req.params against provided schemas.
 */
export function validate(schemas: ValidationSchemas) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const errors: Record<string, string> = {};

        try {
            if (schemas.body) {
                req.body = schemas.body.parse(req.body);
            }
        } catch (err) {
            if (err instanceof ZodError) {
                err.errors.forEach((e) => {
                    errors[`body.${e.path.join(".")}`] = e.message;
                });
            }
        }

        try {
            if (schemas.query) {
                // @ts-expect-error — assigning parsed query back
                req.query = schemas.query.parse(req.query);
            }
        } catch (err) {
            if (err instanceof ZodError) {
                err.errors.forEach((e) => {
                    errors[`query.${e.path.join(".")}`] = e.message;
                });
            }
        }

        try {
            if (schemas.params) {
                req.params = schemas.params.parse(req.params);
            }
        } catch (err) {
            if (err instanceof ZodError) {
                err.errors.forEach((e) => {
                    errors[`params.${e.path.join(".")}`] = e.message;
                });
            }
        }

        if (Object.keys(errors).length > 0) {
            throw new ValidationError(errors);
        }

        next();
    };
}
