import { PatientModel } from "../../models/Patient";
import { AuthenticatedRequest } from "../../middleware/types";
import { HydratedDocument } from 'mongoose';

import express, { Response } from 'express';
import mongoose from 'mongoose';
import {
    sendResponse,
    getPatients,
} from '../../utils/response';
import errorWrap from "../../utils/errorWrap";
import { Field, Patient, PatientStatus } from "@3dp4me/types";
import pick from 'lodash/pick';
import { getReadableSteps } from "../../utils/stepUtils";
import { getStepBaseSchemaKeys } from "../../utils/initDb";

export const router = express.Router();

/**
 * Returns basic information for all patients that are active in
 * the specified step.
 *
 *
 */
router.get(
    '/:stepKey',
    errorWrap(async (req: AuthenticatedRequest, res: Response) => {
        const { stepKey } = req.params;

        const readableSteps = await getReadableSteps(req);
        const step = readableSteps.find((s) => s.key === stepKey);
        if (!step) return sendResponse(res, 404, 'Step not found');

        const readableFields = step.fields
            .map((f: Field) => f.key)
            .concat(getStepBaseSchemaKeys());

        // Get model
        let model: HydratedDocument<any>;
        try {
            model = mongoose.model(stepKey);
        } catch (error) {
            return sendResponse(res, 404, `Step "${stepKey}" not found`);
        }

        const getPatientDataResponse = await getPatients(req, { status: PatientStatus.ACTIVE });

        const patients = getPatientDataResponse.data;
        const countTotalPatients = getPatientDataResponse.count;

        // Create array of promises to speed this up a bit
        const lookups = patients.map(async (p: HydratedDocument<Patient>) => {
            const stepInfo = await model.findOne({
                patientId: p._id.toString(),
            });

            return {
                ...p.toObject(),
                [stepKey]: stepInfo && pick(stepInfo.toObject(), readableFields),
            };
        });

        const patientData = await Promise.all(lookups);
        return sendResponse(res, 200, '', {
            data: patientData,
            count: countTotalPatients,
        });
    }),
);

module.exports = router;
