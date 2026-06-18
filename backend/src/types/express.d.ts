import "mongoose";

declare global {
    namespace Express {
        interface Request {
            userId?: string;
        }
    }
}

/* Augment IUser with instance methods */
declare module "mongoose" {
    interface Document {
        comparePassword(candidatePassword: string): Promise<boolean>;
    }
}

export { };
