import { z } from "zod";
import { ConfidenceTierSchema, HttpsUrlSchema, IsoDateSchema, MissingReasonSchema } from "../provenance/index.js";

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const COUNTRY_CODE_RE = /^[A-Z]{2}$/;

export const SlugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(SLUG_RE, "Must be lowercase kebab-case slug (e.g. 'synology-ds925-plus')");

export const CountryCodeSchema = z
  .string()
  .regex(COUNTRY_CODE_RE, "Must be an uppercase ISO 3166-1 alpha-2 country code (e.g. 'TW', 'CN', 'US', 'JP')");

export { ConfidenceTierSchema, HttpsUrlSchema, IsoDateSchema, MissingReasonSchema };
