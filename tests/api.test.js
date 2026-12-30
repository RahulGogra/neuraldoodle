import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../server/app.js";
import ModelObject from "../server/models/Model.js";
import User from "../server/models/User.js";
import { buildModel, vectors } from "./helpers.js";

const modelJson = buildModel({ cat: vectors(2, 0), dog: vectors(1, 1) });
let mongo;
let app;

beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret";
    mongo = await MongoMemoryServer.create({
        instance: { launchTimeout: 60_000 }, // The default 10 s is too short on slow disks.
    });
    await mongoose.connect(mongo.getUri());
    await Promise.all([User.init(), ModelObject.init()]); // Build the unique indexes.
    app = createApp({ authRateLimit: 1000 });
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
});

beforeEach(() => Promise.all([User.deleteMany(), ModelObject.deleteMany()]));

async function signup(name) {
    const res = await request(app)
        .post("/api/signup")
        .send({ name, email: `${name}@example.com`, password: "correct-horse" });
    expect(res.status).toBe(201);
    return { id: res.body.user.id, auth: { Authorization: `Bearer ${res.body.token}` } };
}

async function upload(user, body = {}) {
    const res = await request(app)
        .post("/api/model/upload")
        .set(user.auth)
        .send({ name: "pets", modelJson, ...body });
    expect(res.status).toBe(201);
    return res.body.id;
}

describe("accounts", () => {
    it("signs up, signs in and reads the profile", async () => {
        await signup("ada");
        const login = await request(app)
            .post("/api/login")
            .send({ email: "ADA@example.com", password: "correct-horse" });
        expect(login.status).toBe(200);
        expect(login.body.user).not.toHaveProperty("password");

        const profile = await request(app)
            .get("/api/profile")
            .set("Authorization", `Bearer ${login.body.token}`);
        expect(profile.body.user.name).toBe("ada");
    });

    it("rejects duplicate emails and weak passwords", async () => {
        await signup("ada");
        const body = { name: "Ada", email: "ada@example.com", password: "correct-horse" };
        expect((await request(app).post("/api/signup").send(body)).status).toBe(409);
        const weak = { ...body, email: "new@example.com", password: "short" };
        expect((await request(app).post("/api/signup").send(weak)).status).toBe(400);
    });

    it("gives the same answer for a wrong password and an unknown email", async () => {
        await signup("ada");
        const attempt = (email) =>
            request(app).post("/api/login").send({ email, password: "wrong-password" });
        const [wrong, unknown] = [
            await attempt("ada@example.com"),
            await attempt("nobody@example.com"),
        ];
        expect(wrong.status).toBe(401);
        expect(unknown.body).toEqual(wrong.body);
    });

    it("rejects NoSQL operators in place of an email", async () => {
        await signup("ada");
        const res = await request(app)
            .post("/api/login")
            .send({ email: { $gt: "" }, password: "correct-horse" });
        expect(res.status).toBe(400);
    });

    it("limits repeated sign-in attempts", async () => {
        const limited = createApp({ authRateLimit: 1 });
        const attempt = () =>
            request(limited).post("/api/login").send({ email: "a@example.com", password: "x" });
        expect((await attempt()).status).toBe(401);
        expect((await attempt()).status).toBe(429);
    });
});

describe("models", () => {
    it("requires sign-in to upload", async () => {
        const res = await request(app).post("/api/model/upload").send({ name: "pets", modelJson });
        expect(res.status).toBe(401);
    });

    it("takes the owner from the token, not the request body", async () => {
        const [ada, bob] = [await signup("ada"), await signup("bob")];
        const id = await upload(ada, { user: { id: bob.id }, createdBy: bob.id });
        expect(String((await ModelObject.findById(id)).createdBy)).toBe(ada.id);
    });

    it("rejects malformed models and duplicate names", async () => {
        const ada = await signup("ada");
        await upload(ada);
        const send = (body) =>
            request(app).post("/api/model/upload").set(ada.auth).send(body);
        expect((await send({ name: "bad", modelJson: { cat: [1] } })).status).toBe(400);
        expect((await send({ name: "pets", modelJson })).status).toBe(409);
    });

    it("lists summaries of public models only, without the embeddings", async () => {
        const ada = await signup("ada");
        await upload(ada, { name: "secret" });
        await upload(ada, { name: "shared", isPublic: true });
        const { body } = await request(app).get("/api/model/all");
        expect(body).toHaveLength(1);
        expect(body[0]).toMatchObject({
            name: "shared",
            createdBy: { name: "ada" },
            classes: [
                { label: "cat", samples: 2 },
                { label: "dog", samples: 1 },
            ],
        });
        expect(body[0]).not.toHaveProperty("modelJson");
        expect(body[0].createdBy).not.toHaveProperty("email");

        const mine = await request(app).get("/api/model/my").set(ada.auth);
        expect(mine.body).toHaveLength(2);
    });

    it("hides private models from everyone but the owner", async () => {
        const [ada, bob] = [await signup("ada"), await signup("bob")];
        const url = `/api/model/${await upload(ada)}`;
        expect((await request(app).get(url)).status).toBe(404);
        expect((await request(app).get(url).set(bob.auth)).status).toBe(404);
        expect((await request(app).get(url).set(ada.auth)).body.modelJson).toEqual(modelJson);
    });

    it("lets only the owner publish or delete a model", async () => {
        const [ada, bob] = [await signup("ada"), await signup("bob")];
        const url = `/api/model/${await upload(ada)}`;
        const publish = (user) =>
            request(app).patch(url).set(user.auth).send({ isPublic: true });
        expect((await publish(bob)).status).toBe(404);
        expect((await request(app).delete(url).set(bob.auth)).status).toBe(404);
        expect((await publish(ada)).status).toBe(200);
        expect((await request(app).get(url)).status).toBe(200);
        expect((await request(app).delete(url).set(ada.auth)).status).toBe(204);
        expect((await request(app).get(url)).status).toBe(404);
    });

    it("answers 404 for a malformed id", async () => {
        expect((await request(app).get("/api/model/not-an-id")).status).toBe(404);
    });
});
