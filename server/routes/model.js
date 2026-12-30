import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import ModelObject from "../models/Model.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { parseModel } from "../../shared/modelFormat.js";

const router = express.Router();

const uploadSchema = z.object({
    name: z
        .string("Model name is required.")
        .trim()
        .min(1, "Model name is required.")
        .max(80, "Model name is too long."),
    isPublic: z.boolean("isPublic must be true or false.").default(false),
    modelJson: z.unknown(),
});
const visibilitySchema = z.object({ isPublic: z.boolean("isPublic must be true or false.") });

const notFound = () => new HttpError(404, "Model not found.");

router.param("id", (req, res, next, id) =>
    next(mongoose.isValidObjectId(id) ? undefined : notFound())
);

/** Lists leave out the embeddings, which can be megabytes per model. */
const listModels = (filter) =>
    ModelObject.find(filter)
        .select("-modelJson")
        .sort({ createdAt: -1 })
        .limit(100)
        .populate("createdBy", "name")
        .lean();

router.post(
    "/upload",
    requireAuth,
    asyncHandler(async (req, res) => {
        const { name, isPublic, modelJson } = uploadSchema.parse(req.body);
        const model = parseModel(modelJson);
        try {
            const saved = await ModelObject.create({
                name,
                isPublic,
                modelJson: model,
                classes: model.classes.map(({ label, samples }) => ({ label, samples })),
                // The owner comes from the verified token, never from the body.
                createdBy: req.user.id,
            });
            res.status(201).json({ id: saved._id, name: saved.name });
        } catch (err) {
            if (err.code === 11000) {
                throw new HttpError(409, "That model name is taken. Choose another one.");
            }
            throw err;
        }
    })
);

router.get(
    "/all",
    asyncHandler(async (req, res) => res.json(await listModels({ isPublic: true })))
);

router.get(
    "/my",
    requireAuth,
    asyncHandler(async (req, res) => res.json(await listModels({ createdBy: req.user.id })))
);

router.get(
    "/:id",
    optionalAuth,
    asyncHandler(async (req, res) => {
        const model = await ModelObject.findById(req.params.id).lean();
        const isOwner = model && String(model.createdBy) === req.user?.id;
        // 404 rather than 403, so private models are not revealed.
        if (!model || (!model.isPublic && !isOwner)) throw notFound();
        res.json({ _id: model._id, name: model.name, modelJson: model.modelJson });
    })
);

router.patch(
    "/:id",
    requireAuth,
    asyncHandler(async (req, res) => {
        const { isPublic } = visibilitySchema.parse(req.body);
        const { matchedCount } = await ModelObject.updateOne(
            { _id: req.params.id, createdBy: req.user.id },
            { isPublic }
        );
        if (!matchedCount) throw notFound();
        res.json({ isPublic });
    })
);

router.delete(
    "/:id",
    requireAuth,
    asyncHandler(async (req, res) => {
        const { deletedCount } = await ModelObject.deleteOne({
            _id: req.params.id,
            createdBy: req.user.id,
        });
        if (!deletedCount) throw notFound();
        res.status(204).end();
    })
);

export default router;
