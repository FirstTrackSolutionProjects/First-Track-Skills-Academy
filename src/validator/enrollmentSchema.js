import { z } from "zod";
import { validateIdSchema } from "./genericSchema";

export const enrollCohortCourseSchema = z.object({
  course_id: validateIdSchema,
  partner_code: z.string().trim().min(3, { message: "Partner code is required" }),
  batch_timing: z.string().trim().min(2, "Please enter your preferred batch timing").max(100, "Preferred batch timing cannot exceed 100 characters"),
  payment_mode: z.enum(["OFFLINE", "ONLINE"]).optional(),
});

