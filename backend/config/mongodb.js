import mongoose from "mongoose";

const redactMongoUri = (text = "") =>
    String(text).replace(/mongodb(\+srv)?:\/\/[^\s'"]+/gi, "mongodb$1://[REDACTED]");

let listenersAttached = false;

const connectDB = async () => {
    const uri = process.env.MONGODB_URI?.trim();

    if (!uri) {
        const err = new Error("MONGODB_URI is not configured");
        err.code = "MONGO_URI_MISSING";
        throw err;
    }

    if (!/^mongodb(\+srv)?:\/\//i.test(uri)) {
        const err = new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://");
        err.code = "MONGO_URI_INVALID";
        throw err;
    }

    if (!listenersAttached) {
        mongoose.connection.on("connected", () => console.log("Database Connected"));
        mongoose.connection.on("error", (err) => {
            console.error("MongoDB connection error:", redactMongoUri(err?.message || err));
        });
        mongoose.connection.on("disconnected", () => {
            console.warn("MongoDB disconnected");
        });
        listenersAttached = true;
    }

    await mongoose.connect(uri, {
        dbName: "App",
        serverSelectionTimeoutMS: 10000,
    });
};

export { redactMongoUri };
export default connectDB;
