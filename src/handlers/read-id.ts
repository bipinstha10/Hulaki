import { z } from "zod";
import { VideoNotFoundError } from "../models/errors.js";

const paramsSchema = z.object({ id: z.uuid() });

export function readId(params: unknown) {
  const result = paramsSchema.safeParse(params);

  if (!result.success) {
    throw new VideoNotFoundError();
  }

  return result.data.id;
}
