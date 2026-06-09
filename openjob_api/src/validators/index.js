const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().min(3).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  role: Joi.string().required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

const companySchema = Joi.object({
  name: Joi.string().min(2).max(150).required(),
  description: Joi.string().allow('', null).optional(),
  location: Joi.string().required(),
  logo_url: Joi.string().allow('', null).optional(),
  website: Joi.string().allow('', null).optional(),
});

const categorySchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
});

// POST /jobs → company_id & category_id REQUIRED
const jobCreateSchema = Joi.object({
  company_id: Joi.string().required(),
  category_id: Joi.string().required(),
  title: Joi.string().min(3).max(150).required(),
  description: Joi.string().allow('', null).optional(),
  location: Joi.string().allow('', null).optional(),
  salary_min: Joi.number().integer().min(0).allow(null).optional(),
  salary_max: Joi.number().integer().min(0).allow(null).optional(),
  job_type: Joi.string().allow('', null).optional(),
}).unknown(true);

// PUT /jobs/:id → semua field optional (partial update)
const jobUpdateSchema = Joi.object({
  company_id: Joi.string().optional(),
  category_id: Joi.string().optional(),
  title: Joi.string().min(3).max(150).optional(),
  description: Joi.string().allow('', null).optional(),
  location: Joi.string().allow('', null).optional(),
  salary_min: Joi.number().integer().min(0).allow(null).optional(),
  salary_max: Joi.number().integer().min(0).allow(null).optional(),
  job_type: Joi.string().allow('', null).optional(),
}).unknown(true);

// Keep jobSchema as alias for jobCreateSchema (backward compat)
const jobSchema = jobCreateSchema;

const applicationSchema = Joi.object({
  job_id: Joi.string().required(),
  cover_letter: Joi.string().allow('', null).optional(),
}).unknown(true);

const documentSchema = Joi.object({
  title: Joi.string().min(2).max(150).required(),
  file_url: Joi.string().uri().required(),
  form_data: Joi.object().allow(null).optional(),
});

const userUpdateSchema = Joi.object({
  name: Joi.string().min(3).max(100).required(),
  password: Joi.string().min(8).required(),
});

const validate = (schema, data) => {
  const { error, value } = schema.validate(data, { abortEarly: true });
  if (error) {
    const err = new Error(error.details[0].message);
    err.statusCode = 400;
    throw err;
  }
  return value;
};

module.exports = {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  companySchema,
  categorySchema,
  jobSchema,
  jobCreateSchema,
  jobUpdateSchema,
  applicationSchema,
  documentSchema,
  userUpdateSchema,
  validate,
};
